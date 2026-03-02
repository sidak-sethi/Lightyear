package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/Iamspeed03/engine/internal/models"
	"github.com/Iamspeed03/engine/internal/services"
)

// HandleExecuteSwap receives the chosen quote and returns a signable Solana transaction
func HandleExecuteSwap(w http.ResponseWriter, r *http.Request) {
	var req models.SwapRequest

	// 1. Parse the JSON body sent by the Next.js frontend
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid swap request payload", http.StatusBadRequest)
		return
	}

	// 2. Validate that we have a wallet address to send the funds to
	if req.UserPublicKey == "" {
		http.Error(w, "User wallet address is required", http.StatusBadRequest)
		return
	}

	// 3. Call the Jupiter Service to build the actual transaction
	swapResp, err := services.GetSwapTransaction(req.UserPublicKey, &req.QuoteResponse)
	if err != nil {
		http.Error(w, "Failed to build swap transaction: "+err.Error(), http.StatusInternalServerError)
		return
	}

	// 4. Send the base64 encoded transaction back to the frontend to be signed
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(swapResp)
}
