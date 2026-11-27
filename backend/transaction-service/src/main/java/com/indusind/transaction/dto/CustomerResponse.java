package com.indusind.transaction.dto;

import com.indusind.transaction.model.Customer;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerResponse {
    private Long id;
    private String userId;
    private String name;
    private String email;
    private String mobileNumber;
    private String username;
    private String role;
    private String address;

    // CSV Profile Attributes
    private String ageGroup;
    private String city;
    private String cityTier;
    private String kycStatus;
    private Integer accountAgeDays;
    private Integer linkedBankCount;
    private Integer avgMonthlyTransactions;
    private BigDecimal avgTransactionValue;
    private String preferredApp;
    private String preferredDevice;
    private Double userLoyaltyScore;
    private Integer isHighRiskUser;

    private List<TransactionResponse> transactions;

    public static CustomerResponse fromEntity(Customer customer) {
        if (customer == null) return null;
        return CustomerResponse.builder()
                .id(customer.getId())
                .userId(customer.getUserId())
                .name(customer.getName())
                .email(customer.getEmail())
                .mobileNumber(customer.getMobileNumber())
                .username(customer.getUsername())
                .role(customer.getRole())
                .address(customer.getAddress())
                .ageGroup(customer.getAgeGroup())
                .city(customer.getCity())
                .cityTier(customer.getCityTier())
                .kycStatus(customer.getKycStatus() != null ? customer.getKycStatus() : "Verified")
                .accountAgeDays(customer.getAccountAgeDays())
                .linkedBankCount(customer.getLinkedBankCount())
                .avgMonthlyTransactions(customer.getAvgMonthlyTransactions())
                .avgTransactionValue(customer.getAvgTransactionValue())
                .preferredApp(customer.getPreferredApp())
                .preferredDevice(customer.getPreferredDevice())
                .userLoyaltyScore(customer.getUserLoyaltyScore())
                .isHighRiskUser(customer.getIsHighRiskUser() != null ? customer.getIsHighRiskUser() : 0)
                .build();
    }
}
