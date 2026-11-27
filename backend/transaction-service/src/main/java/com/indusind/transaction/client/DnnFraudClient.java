package com.indusind.transaction.client;

import com.indusind.transaction.dto.DnnPredictionRequest;
import com.indusind.transaction.dto.DnnPredictionResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

@Component
public class DnnFraudClient {

    private static final Logger log = LoggerFactory.getLogger(DnnFraudClient.class);

    private final RestTemplate restTemplate;
    private final String dnnServiceUrl;

    public DnnFraudClient(RestTemplateBuilder restTemplateBuilder,
                          @Value("${services.dnn.url:http://localhost:8000}") String dnnServiceUrl) {
        this.restTemplate = restTemplateBuilder
                .connectTimeout(Duration.ofMillis(3000))
                .readTimeout(Duration.ofMillis(3000))
                .build();
        this.dnnServiceUrl = dnnServiceUrl;
    }

    public DnnPredictionResponse predictFraud(DnnPredictionRequest request) {
        String url = dnnServiceUrl + "/predict";
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<DnnPredictionRequest> entity = new HttpEntity<>(request, headers);

            log.info("Sending AI Fraud Prediction request to DNN Service at {} for amount: {}", url, request.getAmount());
            DnnPredictionResponse response = restTemplate.postForObject(url, entity, DnnPredictionResponse.class);
            if (response != null && response.getRiskLevel() != null && !response.getRiskLevel().isBlank()) {
                Double prob = response.getFraudProbability();
                if (prob != null && (prob.isNaN() || prob.isInfinite() || prob < 0.0 || prob > 1.0)) {
                    log.warn("Invalid prediction probability received from DNN: {}. Must not treat as LOW risk.", prob);
                    return computeFallbackPrediction(request);
                }
                log.info("DNN Prediction received: FraudProb={}, IsFraud={}, RiskLevel={}",
                        response.getFraudProbability(), response.getIsFraudPredicted(), response.getRiskLevel());
                return response;
            } else {
                log.warn("DNN AI Fraud Detection Service returned empty or invalid riskLevel. Falling back to secure non-LOW risk.");
            }
        } catch (Exception e) {
            log.warn("DNN AI Fraud Detection Service unreachable at {}. Reason: {}. Using fallback heuristics (never LOW risk).", url, e.getMessage());
        }

        // Fallback heuristic if DNN service is temporarily unavailable or invalid
        // MANDATORY RULE: Never treat an unavailable API, invalid prediction, or failed fraud check as LOW risk.
        return computeFallbackPrediction(request);
    }

    private DnnPredictionResponse computeFallbackPrediction(DnnPredictionRequest req) {
        double dev = req != null && req.getAmountDeviationScore() != null ? req.getAmountDeviationScore() : 1.0;
        int night = req != null && req.getIsNightTransaction() != null ? req.getIsNightTransaction() : 0;
        int failed = req != null && req.getFailedAttemptsLast24h() != null ? req.getFailedAttemptsLast24h() : 0;
        double amount = req != null && req.getAmount() != null ? req.getAmount() : 0.0;

        // Base risk when API fails or is unreachable: minimum 0.50 (Never LOW risk!)
        double prob = 0.50;
        if (dev > 3.0) prob += 0.25;
        if (night == 1) prob += 0.15;
        if (failed >= 3) prob += 0.15;
        if (amount > 50000.0) prob += 0.15;

        prob = Math.min(0.98, prob);
        boolean isFraud = prob >= 0.50;

        // MANDATORY: Never treat unavailable API or failed fraud check as LOW risk
        String risk = prob > 0.70 ? "HIGH RISK" : "MEDIUM RISK";

        log.warn("API Unavailable / Failed Check Risk Level enforced: {} (Prob: {})", risk, prob);

        return DnnPredictionResponse.builder()
                .fraudProbability(Math.round(prob * 10000.0) / 10000.0)
                .isFraudPredicted(isFraud)
                .riskLevel(risk)
                .build();
    }
}
