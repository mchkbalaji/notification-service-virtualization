package com.indusind.transaction.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "transactions")
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String transactionReference;

    @Column(nullable = false, length = 32)
    private String accountNumber;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TransactionType transactionType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TransactionStatus status = TransactionStatus.SUCCESS;

    @Column(length = 255)
    private String description;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    // Rich fields from transactions.csv & fraud_labels.csv
    @Column(name = "receiver_id", length = 50)
    private String receiverId;

    @Column(name = "receiver_type", length = 30)
    private String receiverType;

    @Column(name = "receiver_name", length = 100)
    private String receiverName;

    @Column(name = "payment_app", length = 50)
    private String paymentApp;

    @Column(name = "device_type", length = 30)
    private String deviceType;

    @Column(name = "hour_of_day")
    private Integer hourOfDay;

    @Column(name = "day_of_week", length = 20)
    private String dayOfWeek;

    @Column(name = "is_weekend")
    private Integer isWeekend;

    @Column(name = "is_night_transaction")
    private Integer isNightTransaction;

    @Column(name = "time_since_last_txn_min")
    private Double timeSinceLastTxnMin;

    @Column(name = "user_city_tier", length = 30)
    private String userCityTier;

    @Column(name = "user_kyc_status", length = 30)
    private String userKycStatus;

    @Column(name = "user_avg_monthly_txn")
    private Integer userAvgMonthlyTxn;

    @Column(name = "user_avg_txn_value")
    private Double userAvgTxnValue;

    @Column(name = "user_loyalty_score")
    private Double userLoyaltyScore;

    @Column(name = "new_device_flag")
    @Builder.Default
    private Integer newDeviceFlag = 0;

    @Column(name = "ip_location_mismatch")
    @Builder.Default
    private Integer ipLocationMismatch = 0;

    @Column(name = "failed_attempts_last_24h")
    @Builder.Default
    private Integer failedAttemptsLast24h = 0;

    @Column(name = "transaction_velocity")
    @Builder.Default
    private Double transactionVelocity = 0.0;

    @Column(name = "amount_deviation_score")
    @Builder.Default
    private Double amountDeviationScore = 0.0;

    @Column(name = "is_fraud")
    @Builder.Default
    private Integer isFraud = 0;

    @Column(name = "recurring_payment_flag")
    @Builder.Default
    private Integer recurringPaymentFlag = 0;

    @Column(name = "balance_after_transaction", precision = 15, scale = 2)
    private BigDecimal balanceAfterTransaction;

    @Column(name = "transaction_frequency_score")
    private Double transactionFrequencyScore;

    @Column(name = "risk_score")
    private Double riskScore; // 0.0 to 100.0

    @Column(name = "risk_band", length = 30)
    private String riskBand; // LOW, MEDIUM, HIGH, CRITICAL

    @Column(name = "fraud_reason", length = 500)
    private String fraudReason;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = TransactionStatus.SUCCESS;
        }
        if (this.hourOfDay == null && this.createdAt != null) {
            this.hourOfDay = this.createdAt.getHour();
        }
        if (this.dayOfWeek == null && this.createdAt != null) {
            this.dayOfWeek = this.createdAt.getDayOfWeek().name();
        }
    }
}
