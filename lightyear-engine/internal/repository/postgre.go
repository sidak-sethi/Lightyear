package repository

import (
	"context"
	"fmt"
	"os"

	// Using your actual GitHub module path
	"github.com/Iamspeed03/engine/internal/models"

	"github.com/jackc/pgx/v5/pgxpool"
)

// DB is a global variable holding the connection pool
var DB *pgxpool.Pool

// InitDB initializes the database connection pool
func InitDB() error {
	// Fetch the connection string from the .env file
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		return fmt.Errorf("DATABASE_URL environment variable is not set")
	}

	ctx := context.Background()

	// Connect to the database and establish the pool
	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		return fmt.Errorf("unable to connect to database: %v", err)
	}

	// Ping the database to verify the connection is actually alive
	if err := pool.Ping(ctx); err != nil {
		return fmt.Errorf("database is not responding: %v", err)
	}

	fmt.Println("Successfully connected to the PostgreSQL database! 🐘")

	// Assign the active pool to our global DB variable
	DB = pool
	return nil
}

// CloseDB gracefully shuts down the connection pool
func CloseDB() {
	if DB != nil {
		DB.Close()
		fmt.Println("Database connection closed.")
	}
}

// CreateUser inserts a new user when they first log in via Privy
func CreateUser(ctx context.Context, user *models.User) error {
	query := `
		INSERT INTO users (privy_id, solana_wallet, kyc_verified)
		VALUES ($1, $2, $3)
		ON CONFLICT (privy_id) DO NOTHING 
		RETURNING id, created_at
	`

	// QueryRow executes the SQL and scans the generated ID and timestamp back into our struct
	err := DB.QueryRow(ctx, query, user.PrivyID, user.SolanaWallet, user.KYCVerified).Scan(&user.ID, &user.CreatedAt)

	// If the user already exists (because of ON CONFLICT DO NOTHING), no rows are returned
	if err != nil && err.Error() != "no rows in result set" {
		return fmt.Errorf("failed to insert user: %v", err)
	}

	return nil
}

// UpdateUserKYC is called when the Sandbox API successfully verifies a user's PAN
func UpdateUserKYC(ctx context.Context, privyID string, panNumber string) error {
	query := `
		UPDATE users
		SET pan_number = $1, kyc_verified = true
		WHERE privy_id = $2
	`

	// Exec is used when we don't need to read data back, just run an update
	commandTag, err := DB.Exec(ctx, query, panNumber, privyID)
	if err != nil {
		return fmt.Errorf("failed to update KYC status: %v", err)
	}

	if commandTag.RowsAffected() == 0 {
		return fmt.Errorf("no user found with privy_id: %s", privyID)
	}

	return nil
}
