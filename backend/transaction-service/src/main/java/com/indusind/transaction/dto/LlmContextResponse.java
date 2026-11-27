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
public class LlmContextResponse {
    private String transactionId;
    private String systemPrompt;
    private String userPrompt;
    private Map<String, Object> transactionTelemetry;
    private Map<String, Object> userProfile;
    private Map<String, Object> merchantProfile;
    private List<String> identifiedSignals;
    private Double calculatedRiskScore;
    private String initialRiskBand;
    private String formattedJsonContext;
}
