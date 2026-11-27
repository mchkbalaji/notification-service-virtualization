package com.indusind.transaction;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.indusind.transaction.dto.MobileLoginRequest;
import com.indusind.transaction.dto.TransactionRequest;
import com.indusind.transaction.dto.VerifyOtpRequest;
import com.indusind.transaction.repository.CustomerRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class UserPersistenceIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CustomerRepository customerRepository;

    @Test
    @DisplayName("Scenario 1 & 2: Step 1 OTP Verification Required & Step 2 Account Persistence/Resume")
    public void testUserCreationAndResume() throws Exception {
        String mobile = "98" + (System.currentTimeMillis() % 100000000L);
        MobileLoginRequest step1Req = MobileLoginRequest.builder()
                .name("Arjun Mehra")
                .mobileNumber(mobile)
                .build();

        // 1. Step 1: Security verification required before exposing personal or transaction data
        mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(step1Req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.verificationRequired").value(true))
                .andExpect(jsonPath("$.token").doesNotExist())
                .andExpect(jsonPath("$.id").doesNotExist())
                .andExpect(jsonPath("$.maskedMobileNumber").exists());

        // 2. Step 2: Verify OTP -> Unlocks personal data and persists account in DB
        VerifyOtpRequest verifyReq = VerifyOtpRequest.builder()
                .name("Arjun Mehra")
                .mobileNumber(mobile)
                .otp("123456")
                .build();

        mockMvc.perform(post("/api/users/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.isNewUser").value(true))
                .andExpect(jsonPath("$.name").value("Arjun Mehra"))
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.verificationRequired").value(false));

        // 3. Returning user logs in with valid OTP -> restores existing record
        mockMvc.perform(post("/api/users/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isNewUser").value(false))
                .andExpect(jsonPath("$.name").value("Arjun Mehra"))
                .andExpect(jsonPath("$.id").exists());
    }

    @Test
    @DisplayName("Scenario 4: Matching mobile with mismatched name is rejected")
    public void testMismatchedNameRejection() throws Exception {
        String mobile = "98" + (System.currentTimeMillis() % 100000000L);
        MobileLoginRequest req1 = MobileLoginRequest.builder()
                .name("Karan Malhotra")
                .mobileNumber(mobile)
                .skipOtp(true)
                .build();

        mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists());

        // Mismatched name on same mobile
        MobileLoginRequest req2 = MobileLoginRequest.builder()
                .name("Different Person")
                .mobileNumber(mobile)
                .build();

        mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req2)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Identity Verification Mismatch"));
    }

    @Test
    @DisplayName("Scenario 5 & 6: Strict form validation rejects missing or invalid inputs")
    public void testValidationFailures() throws Exception {
        // Missing name
        MobileLoginRequest badName = MobileLoginRequest.builder()
                .name("")
                .mobileNumber("9820010001")
                .build();

        mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badName)))
                .andExpect(status().isBadRequest());

        // Invalid mobile
        MobileLoginRequest badMobile = MobileLoginRequest.builder()
                .name("Rohan")
                .mobileNumber("12345")
                .build();

        mockMvc.perform(post("/api/users/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badMobile)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @org.springframework.security.test.context.support.WithMockUser(username = "customer1", roles = "USER")
    @DisplayName("Scenario 7 & 8: Categorical prediction returns ONLY LOW, MEDIUM, or HIGH (no %)")
    public void testCategoricalPredictionWithoutPercentage() throws Exception {
        TransactionRequest req = TransactionRequest.builder()
                .amount(new BigDecimal("1200.00"))
                .accountNumber("INDUS100200001")
                .receiverName("Reliance Digital")
                .receiverType("Merchant")
                .description("Electronics Purchase")
                .build();

        mockMvc.perform(post("/api/transactions/pre-check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.riskClassification", anyOf(is("LOW RISK"), is("MEDIUM RISK"), is("HIGH RISK"))))
                .andExpect(jsonPath("$.fraudProbability").doesNotExist());
    }
}
