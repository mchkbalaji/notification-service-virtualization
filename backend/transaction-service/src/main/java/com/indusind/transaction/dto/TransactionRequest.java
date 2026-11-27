package com.indusind.transaction.dto;

import com.indusind.transaction.model.TransactionType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TransactionRequest {
    @NotBlank(message = "Account number is required")
    private String accountNumber;

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
    private BigDecimal amount;

    @NotNull(message = "Transaction type is required (CREDIT, DEBIT, TRANSFER)")
    private TransactionType transactionType;

    private String description;

    // Optional customer ID to explicitly link transaction with a customer
    private Long customerId;

    // Rich fields from CSV support
    private String receiverId;
    private String receiverType;
    private String receiverName;
    private String paymentApp;
    private String deviceType;

    // Card channel and security controls
    private Boolean isOnline;
    private Boolean isInternational;
    private String paymentChannel; // "CARD", "UPI", "IMPS", "POS", "ATM", "ONLINE", "NEFT"

    // Risk-based workflow verification controls
    private String verificationToken;
    private String otp;
    private Boolean customerInitiatedConfirmed; // true when customer answered "Yes, it was me"
    private Boolean customerDenied;             // true when customer answered "No, I did not initiate this"
    private String denialReason;
}
