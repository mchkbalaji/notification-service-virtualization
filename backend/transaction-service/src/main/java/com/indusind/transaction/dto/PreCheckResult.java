package com.indusind.transaction.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PreCheckResult {
    /**
     * Categorical Risk Prediction: ONLY "LOW RISK", "MEDIUM RISK", or "HIGH RISK".
     * Strictly no numerical risk percentage, probability, or confidence score is exposed to customers.
     */
    private String riskClassification;
    private String riskLevel;               // Synchronized with riskClassification: "LOW RISK", "MEDIUM RISK", "HIGH RISK"
    private Boolean isFraudPredicted;
    private Boolean alertDispatched;
    private String alertMessage;            // Categorical message free of percentages
    private List<String> riskFactors;
    private Boolean requiresConfirmation;
    private Boolean verificationRequired;
    private String verificationToken;       // Cryptographically bound token tying customer, amount & beneficiary
    private String transactionStatus;       // E.g., "AUTOMATIC_PROGRESSION", "PENDING_CUSTOMER_CONFIRMATION", "BLOCKED_PENDING_REVIEW"
}
