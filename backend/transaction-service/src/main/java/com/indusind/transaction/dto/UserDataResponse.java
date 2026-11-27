package com.indusind.transaction.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDataResponse {
    private Long id;
    private String userId;
    private String name;
    private String email;
    private String mobileNumber;
    private String username;
    private String accountNumber;
    private BigDecimal currentBalance;
    private Integer totalTransactions;
    private List<TransactionResponse> transactions;
    private String latestRiskClassification; // Categorical: LOW RISK, MEDIUM RISK, or HIGH RISK
    private LocalDateTime lastUpdated;
    private Boolean isExistingUser;
}
