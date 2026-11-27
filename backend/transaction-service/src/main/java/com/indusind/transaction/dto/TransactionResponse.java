package com.indusind.transaction.dto;

import com.indusind.transaction.model.Transaction;
import com.indusind.transaction.model.TransactionStatus;
import com.indusind.transaction.model.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TransactionResponse {
    private Long id;
    private String transactionReference;
    private String accountNumber;
    private BigDecimal amount;
    private TransactionType transactionType;
    private TransactionStatus status;
    private String description;
    private LocalDateTime createdAt;

    // Customer details
    private Long customerId;
    private String customerUserId;
    private String customerUsername;
    private String customerName;
    private String customerEmail;
    private String customerMobileNumber;

    // Telemetry & CSV Fields
    private String receiverId;
    private String receiverType;
    private String receiverName;
    private String paymentApp;
    private String deviceType;
    private Integer hourOfDay;
    private String dayOfWeek;
    private Integer isWeekend;
    private Integer isNightTransaction;
    private Double timeSinceLastTxnMin;
    private String userCityTier;
    private String userKycStatus;
    private Integer userAvgMonthlyTxn;
    private Double userAvgTxnValue;
    private Double userLoyaltyScore;
    private Integer newDeviceFlag;
    private Integer ipLocationMismatch;
    private Integer failedAttemptsLast24h;
    private Double transactionVelocity;
    private Double amountDeviationScore;
    private Integer isFraud;
    private Integer recurringPaymentFlag;
    private BigDecimal balanceAfterTransaction;
    private Double transactionFrequencyScore;
    private Double riskScore;
    private String riskBand;
    private String fraudReason;

    public static TransactionResponse fromEntity(Transaction entity) {
        if (entity == null) return null;
        TransactionResponseBuilder builder = TransactionResponse.builder()
                .id(entity.getId())
                .transactionReference(entity.getTransactionReference())
                .accountNumber(entity.getAccountNumber())
                .amount(entity.getAmount())
                .transactionType(entity.getTransactionType())
                .status(entity.getStatus())
                .description(entity.getDescription())
                .createdAt(entity.getCreatedAt())
                .receiverId(entity.getReceiverId())
                .receiverType(entity.getReceiverType())
                .receiverName(entity.getReceiverName())
                .paymentApp(entity.getPaymentApp())
                .deviceType(entity.getDeviceType())
                .hourOfDay(entity.getHourOfDay())
                .dayOfWeek(entity.getDayOfWeek())
                .isWeekend(entity.getIsWeekend())
                .isNightTransaction(entity.getIsNightTransaction())
                .timeSinceLastTxnMin(entity.getTimeSinceLastTxnMin())
                .userCityTier(entity.getUserCityTier())
                .userKycStatus(entity.getUserKycStatus())
                .userAvgMonthlyTxn(entity.getUserAvgMonthlyTxn())
                .userAvgTxnValue(entity.getUserAvgTxnValue())
                .userLoyaltyScore(entity.getUserLoyaltyScore())
                .newDeviceFlag(entity.getNewDeviceFlag())
                .ipLocationMismatch(entity.getIpLocationMismatch())
                .failedAttemptsLast24h(entity.getFailedAttemptsLast24h())
                .transactionVelocity(entity.getTransactionVelocity())
                .amountDeviationScore(entity.getAmountDeviationScore())
                .isFraud(entity.getIsFraud())
                .recurringPaymentFlag(entity.getRecurringPaymentFlag())
                .balanceAfterTransaction(entity.getBalanceAfterTransaction())
                .transactionFrequencyScore(entity.getTransactionFrequencyScore())
                .riskScore(entity.getRiskScore())
                .riskBand(entity.getRiskBand())
                .fraudReason(entity.getFraudReason());

        if (entity.getCustomer() != null) {
            builder.customerId(entity.getCustomer().getId())
                    .customerUserId(entity.getCustomer().getUserId())
                    .customerUsername(entity.getCustomer().getUsername())
                    .customerName(entity.getCustomer().getName())
                    .customerEmail(entity.getCustomer().getEmail())
                    .customerMobileNumber(entity.getCustomer().getMobileNumber());
        }

        return builder.build();
    }
}
