package com.indusind.transaction.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DnnPredictionRequest {
    private Double amount;

    @JsonProperty("hour_of_day")
    private Integer hourOfDay;

    @JsonProperty("day_of_week")
    private String dayOfWeek;

    @JsonProperty("time_since_last_txn_min")
    private Double timeSinceLastTxnMin;

    @JsonProperty("failed_attempts_last_24h")
    private Integer failedAttemptsLast24h;

    @JsonProperty("transaction_velocity")
    private Double transactionVelocity;

    @JsonProperty("amount_deviation_score")
    private Double amountDeviationScore;

    @JsonProperty("user_loyalty_score")
    private Double userLoyaltyScore;

    @JsonProperty("account_age_days")
    private Integer accountAgeDays;

    @JsonProperty("payment_app")
    private String paymentApp;

    @JsonProperty("device_type")
    private String deviceType;

    @JsonProperty("user_kyc_status")
    private String userKycStatus;

    @JsonProperty("user_city_tier")
    private String userCityTier;

    @JsonProperty("receiver_type")
    private String receiverType;

    @JsonProperty("is_weekend")
    private Integer isWeekend;

    @JsonProperty("is_night_transaction")
    private Integer isNightTransaction;

    @JsonProperty("new_device_flag")
    private Integer newDeviceFlag;

    @JsonProperty("ip_location_mismatch")
    private Integer ipLocationMismatch;

    @JsonProperty("is_high_risk_user")
    private Integer isHighRiskUser;
}
