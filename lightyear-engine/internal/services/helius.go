package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
)

func GetSignatureStatus(ctx context.Context, signature string) (bool, error) {
	heliusURL := fmt.Sprintf(
		"https://mainnet.helius-rpc.com/?api-key=%s",
		os.Getenv("HELIUS_API_KEY"),
	)

	payload := map[string]interface{}{
		"jsonrpc": "2.0",
		"id":      1,
		"method":  "getSignatureStatuses",
		"params":  []interface{}{[]string{signature}},
	}

	jsonData, _ := json.Marshal(payload)
	resp, err := http.Post(heliusURL, "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		return false, err
	}
	defer resp.Body.Close()

	var result struct {
		Result struct {
			Value []struct {
				ConfirmationStatus string      `json:"confirmationStatus"`
				Err                interface{} `json:"err"`
			} `json:"value"`
		} `json:"result"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return false, err
	}

	values := result.Result.Value
	if len(values) == 0 || values[0].ConfirmationStatus == "" {
		return false, nil
	}
	if values[0].Err != nil {
		return false, fmt.Errorf("transaction failed on chain")
	}

	status := values[0].ConfirmationStatus
	return status == "confirmed" || status == "finalized", nil
}
