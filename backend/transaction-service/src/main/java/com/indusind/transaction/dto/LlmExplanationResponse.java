package com.indusind.transaction.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LlmExplanationResponse {
    private String transactionReference;
    private String modelName;
    private String verdict; // APPROVED_SAFE, SUSPICIOUS_MONITOR, FRAUD_FLAGGED, CRITICAL_BLOCKED
    private Double confidenceScore;
    private Double riskScore;
    private String riskLevel; // LOW, MEDIUM, HIGH, CRITICAL
    private String executiveSummary;
    private List<String> reasoningPoints;
    private List<String> telemetryHighlights;
    private String recommendedAction;
    private String rbiComplianceAdvice;
    private Map<String, Object> debugTelemetry;
}
