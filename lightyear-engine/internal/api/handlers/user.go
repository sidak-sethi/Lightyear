package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/Iamspeed03/engine/internal/models"
	"github.com/Iamspeed03/engine/internal/repository"
)

// HandleCreateUser catches the POST request from Next.js when a user logs in
func HandleCreateUser(w http.ResponseWriter, r *http.Request) {
	var user models.User

	// 1. Parse the JSON sent by your frontend
	if err := json.NewDecoder(r.Body).Decode(&user); err != nil {
		http.Error(w, "Invalid request payload", http.StatusBadRequest)
		return
	}

	// 2. Validate that the required Privy ID is present
	if user.PrivyID == "" {
		http.Error(w, "Privy ID is required", http.StatusBadRequest)
		return
	}

	// 3. Save the user to PostgreSQL using the repository function
	if err := repository.CreateUser(r.Context(), &user); err != nil {
		http.Error(w, "Failed to create user in database", http.StatusInternalServerError)
		return
	}

	// 4. Send a success response back to the frontend
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "success",
		"message": "User authenticated and saved",
		"user_id": user.ID,
	})
}
