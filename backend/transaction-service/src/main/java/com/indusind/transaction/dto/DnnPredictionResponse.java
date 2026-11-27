package com.indusind.transaction.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class DnnPredictionResponse {
    @JsonProperty("fraud_probability")
    private Double fraudProbability;

    @JsonProperty("is_fraud_predicted")
    private Boolean isFraudPredicted;

    @JsonProperty("risk_level")
    private String riskLevel;

    @JsonProperty("prediction")
    private void unpackNestedPrediction(Map<String, Object> prediction) {
        if (prediction != null) {
            if (this.fraudProbability == null && prediction.get("fraud_probability") != null) {
                try {
                    this.fraudProbability = Double.valueOf(prediction.get("fraud_probability").toString());
                } catch (Exception ignored) {}
            }
            if (this.isFraudPredicted == null && prediction.get("is_fraud_predicted") != null) {
                try {
                    this.isFraudPredicted = Boolean.valueOf(prediction.get("is_fraud_predicted").toString());
                } catch (Exception ignored) {}
            }
            if (this.riskLevel == null && prediction.get("risk_level") != null) {
                this.riskLevel = prediction.get("risk_level").toString();
            }
        }
    }
}
