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

func GetUserByWallet(ctx context.Context, walletAddress string) (*models.User, error) {
	query := `SELECT id, privy_id, solana_wallet, kyc_verified FROM users WHERE solana_wallet = $1`
	user := &models.User{}
	err := DB.QueryRow(ctx, query, walletAddress).Scan(
		&user.ID, &user.PrivyID, &user.SolanaWallet, &user.KYCVerified,
	)
	if err != nil {
		return nil, fmt.Errorf("user not found for wallet %s: %v", walletAddress, err)
	}
	return user, nil
}

func GetUserByPrivyID(ctx context.Context, privyID string) (*models.User, error) {
	query := `SELECT id, privy_id, solana_wallet, pan_number, kyc_verified FROM users WHERE privy_id = $1`
	user := &models.User{}
	err := DB.QueryRow(ctx, query, privyID).Scan(
		&user.ID, &user.PrivyID, &user.SolanaWallet, &user.PanNumber, &user.KYCVerified,
	)
	if err != nil {
		return nil, fmt.Errorf("user not found for privy_id %s: %v", privyID, err)
	}
	return user, nil
}

func SubmitKYC(ctx context.Context, privyID string, panNumber string) error {
	query := `UPDATE users SET pan_number = $1 WHERE privy_id = $2`
	_, err := DB.Exec(ctx, query, panNumber, privyID)
	return err
}

func CreateTransaction(ctx context.Context, tx *models.Transaction) error {
	query := `
		INSERT INTO transactions
			(user_id, tx_signature, input_token, output_token, amount, tds_deducted, status)
		VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
		RETURNING id, created_at
	`
	return DB.QueryRow(ctx, query,
		tx.UserID, tx.TxSignature, tx.InputToken,
		tx.OutputToken, tx.Amount, tx.TDSDeducted,
	).Scan(&tx.ID, &tx.CreatedAt)
}

func UpdateTransactionStatus(ctx context.Context, txSig string, status string) error {
	query := `UPDATE transactions SET status = $1 WHERE tx_signature = $2`
	_, err := DB.Exec(ctx, query, status, txSig)
	return err
}

func GetTransactionsByUserID(ctx context.Context, userID int) ([]models.Transaction, error) {
	query := `
		SELECT id, tx_signature, input_token, output_token, amount, tds_deducted, status, created_at
		FROM transactions
		WHERE user_id = $1
		ORDER BY created_at DESC
		LIMIT 50
	`
	rows, err := DB.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var txs []models.Transaction
	for rows.Next() {
		var tx models.Transaction
		rows.Scan(&tx.ID, &tx.TxSignature, &tx.InputToken, &tx.OutputToken,
			&tx.Amount, &tx.TDSDeducted, &tx.Status, &tx.CreatedAt)
		txs = append(txs, tx)
	}
	return txs, nil
}

func GetTransactionByID(ctx context.Context, id string, walletAddress string) (*models.Transaction, error) {
	query := `
		SELECT t.id, t.tx_signature, t.input_token, t.output_token, t.amount, t.tds_deducted, t.status, t.created_at
		FROM transactions t
		JOIN users u ON t.user_id = u.id
		WHERE t.id = $1 AND u.solana_wallet = $2
	`
	tx := &models.Transaction{}
	err := DB.QueryRow(ctx, query, id, walletAddress).Scan(
		&tx.ID, &tx.TxSignature, &tx.InputToken, &tx.OutputToken,
		&tx.Amount, &tx.TDSDeducted, &tx.Status, &tx.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("transaction not found: %v", err)
	}
	return tx, nil
}
