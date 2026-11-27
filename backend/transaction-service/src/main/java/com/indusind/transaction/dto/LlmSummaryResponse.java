package com.indusind.transaction.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LlmSummaryResponse {
    private long totalTransactions;
    private long totalFraudCases;
    private double fraudRatePercentage;
    private long newDeviceAnomalies;
    private long ipLocationMismatches;
    private long highVelocityAnomalies;
    private Map<String, Long> fraudByPaymentApp;
    private Map<String, Long> fraudByReceiverType;
    private Map<String, Long> transactionsByCityTier;
    private String recommendedSystemPrompt;
}
