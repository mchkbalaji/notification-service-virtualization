package com.indusind.transaction.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private String token;
    @Builder.Default
    private String type = "Bearer";
    private Long id;
    private String userId;
    private String username;
    private String name;
    private String email;
    private String mobileNumber;
    private String role;
    private Boolean isNewUser;
    private String message;
    private String accountNumber;
    private Boolean verificationRequired;
    private String maskedMobileNumber;
    private String maskedEmail;
    private String demoOtp;
    private EmailPreview emailPreview;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EmailPreview {
        private String from;
        private String to;
        private String subject;
        private String otp;
        private String body;
        private String sentAt;
    }
}
