package com.indusind.transaction;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.indusind.transaction.client.DnnFraudClient;
import com.indusind.transaction.dto.*;
import com.indusind.transaction.model.TransactionType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class TransactionControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private DnnFraudClient dnnFraudClient;

    private String jwtToken;

    @BeforeEach
    void setUp() throws Exception {
        // Default DNN prediction for routine test transactions: LOW RISK
        when(dnnFraudClient.predictFraud(any())).thenReturn(
                DnnPredictionResponse.builder()
                        .fraudProbability(0.12)
                        .isFraudPredicted(false)
                        .riskLevel("LOW RISK")
                        .build()
        );

        // Authenticate with default customer credentials seeded by DataInitializer
        AuthRequest loginRequest = AuthRequest.builder()
                .username("customer1")
                .password("Password@123")
                .build();

        String authJson = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        AuthResponse authResponse = objectMapper.readValue(authJson, AuthResponse.class);
        this.jwtToken = authResponse.getToken();
    }

    @Test
    void testRootEndpoint() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("IndusInd Bank - Transaction Service"));
    }

    @Test
    void testUnauthenticatedAccessToTransactionsFails() throws Exception {
        mockMvc.perform(get("/api/transactions"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testCustomerRegistrationAndLogin() throws Exception {
        String uniqueUser = "testuser_" + System.currentTimeMillis();
        RegisterRequest registerRequest = RegisterRequest.builder()
                .name("Test Customer")
                .email(uniqueUser + "@example.com")
                .mobileNumber("98200" + String.format("%05d", (System.currentTimeMillis() % 100000)))
                .username(uniqueUser)
                .password("Secret@123")
                .address("456 Finance Avenue, Pune")
                .build();

        // 1. Register customer
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.username").value(uniqueUser));

        // 2. Login with registered customer credentials
        AuthRequest loginRequest = AuthRequest.builder()
                .username(uniqueUser)
                .password("Secret@123")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.username").value(uniqueUser));
    }

    @Test
    void testLoginWithInvalidCredentialsFails() throws Exception {
        AuthRequest invalidLogin = AuthRequest.builder()
                .username("customer1")
                .password("WrongPassword")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidLogin)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testCreateAndGetTransactionWithJwt() throws Exception {
        TransactionRequest request = TransactionRequest.builder()
                .accountNumber("INDUS123456789")
                .amount(new BigDecimal("2500.50"))
                .transactionType(TransactionType.CREDIT)
                .description("Salary Deposit")
                .build();

        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accountNumber").value("INDUS123456789"))
                .andExpect(jsonPath("$.amount").value(2500.50))
                .andExpect(jsonPath("$.transactionType").value("CREDIT"))
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.transactionReference").exists())
                .andExpect(jsonPath("$.customerUsername").value("customer1"));

        // Verify retrieval via account endpoint
        mockMvc.perform(get("/api/transactions/account/INDUS123456789")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].accountNumber").value("INDUS123456789"));

        // Verify retrieval via my-transactions endpoint
        mockMvc.perform(get("/api/transactions/my-transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void testCreateTransactionValidationFailure() throws Exception {
        TransactionRequest invalidRequest = TransactionRequest.builder()
                .accountNumber("")
                .amount(new BigDecimal("-10.00"))
                .transactionType(null)
                .build();

        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"));
    }

    @Test
    void testGetTransactionByIdAndReference() throws Exception {
        TransactionRequest request = TransactionRequest.builder()
                .accountNumber("INDUS987654321")
                .amount(new BigDecimal("1200.00"))
                .transactionType(TransactionType.DEBIT)
                .description("Online Purchase")
                .build();

        String responseContent = mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        TransactionResponse created = objectMapper.readValue(responseContent, TransactionResponse.class);

        // Get by ID
        mockMvc.perform(get("/api/transactions/" + created.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(created.getId()))
                .andExpect(jsonPath("$.accountNumber").value("INDUS987654321"))
                .andExpect(jsonPath("$.amount").value(1200.00))
                .andExpect(jsonPath("$.customerUsername").value("customer1"));

        // Get by Reference
        mockMvc.perform(get("/api/transactions/ref/" + created.getTransactionReference())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactionReference").value(created.getTransactionReference()))
                .andExpect(jsonPath("$.accountNumber").value("INDUS987654321"));

        // Get All
        mockMvc.perform(get("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void testTransactionNotFound() throws Exception {
        mockMvc.perform(get("/api/transactions/999999")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Not Found"));

        mockMvc.perform(get("/api/transactions/ref/NON_EXISTENT_REF")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Not Found"));
    }

    // =======================================================
    // TESTS FOR THE UPDATED RISK-BASED TRANSACTION FLOW RULES
    // =======================================================

    @Test
    void testLowRiskAutomaticProgression() throws Exception {
        // When model predicts LOW RISK:
        when(dnnFraudClient.predictFraud(any())).thenReturn(
                DnnPredictionResponse.builder()
                        .fraudProbability(0.08)
                        .isFraudPredicted(false)
                        .riskLevel("LOW RISK")
                        .build()
        );

        TransactionRequest req = TransactionRequest.builder()
                .accountNumber("INDUS_LOW_001")
                .amount(new BigDecimal("350.00"))
                .transactionType(TransactionType.DEBIT)
                .description("Routine Coffee Payment")
                .receiverName("Coffee Shop")
                .build();

        // 1. Pre-check returns LOW RISK without requiring confirmation or consent
        mockMvc.perform(post("/api/transactions/pre-check")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.riskClassification").value("LOW RISK"))
                .andExpect(jsonPath("$.requiresConfirmation").value(false))
                .andExpect(jsonPath("$.verificationRequired").value(false))
                .andExpect(jsonPath("$.alertDispatched").value(false));

        // 2. Automatic progression through existing payment flow -> SUCCESS
        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.amount").value(350.00));
    }

    @Test
    void testMediumRiskRequiresCustomerConfirmationAndOtp() throws Exception {
        when(dnnFraudClient.predictFraud(any())).thenReturn(
                DnnPredictionResponse.builder()
                        .fraudProbability(0.55)
                        .isFraudPredicted(false)
                        .riskLevel("MEDIUM RISK")
                        .build()
        );

        TransactionRequest req = TransactionRequest.builder()
                .accountNumber("INDUS_MED_001")
                .amount(new BigDecimal("4500.00"))
                .transactionType(TransactionType.DEBIT)
                .description("Electronic Gadget")
                .receiverName("Gadget Store")
                .build();

        // 1. Pre-check flags MEDIUM RISK and requires customer confirmation
        String preCheckJson = mockMvc.perform(post("/api/transactions/pre-check")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.riskClassification").value("MEDIUM RISK"))
                .andExpect(jsonPath("$.requiresConfirmation").value(true))
                .andExpect(jsonPath("$.verificationRequired").value(true))
                .andReturn().getResponse().getContentAsString();

        PreCheckResult preCheck = objectMapper.readValue(preCheckJson, PreCheckResult.class);

        // 2. Attempting to transfer without customer confirmation is rejected
        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());

        // 3. Customer confirms ("Yes, it was me") and provides valid OTP -> SUCCESS
        req.setVerificationToken(preCheck.getVerificationToken());
        req.setCustomerInitiatedConfirmed(true);
        req.setOtp("123456"); // Valid demo OTP

        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.amount").value(4500.00));
    }

    @Test
    void testCustomerDeniesTransactionBlocksTransfer() throws Exception {
        TransactionRequest req = TransactionRequest.builder()
                .accountNumber("INDUS_DENIED_001")
                .amount(new BigDecimal("6000.00"))
                .transactionType(TransactionType.DEBIT)
                .description("Suspicious Online Purchase")
                .receiverName("Unknown Merchant")
                .customerDenied(true)
                .denialReason("Customer reported: Did not initiate this")
                .build();

        // Calling /api/transactions/deny immediately marks transfer as DECLINED
        mockMvc.perform(post("/api/transactions/deny")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DECLINED"))
                .andExpect(jsonPath("$.fraudReason").exists());
    }

    @Test
    void testHighRiskHeldPendingSecurityReviewEvenIfCustomerConfirms() throws Exception {
        // High risk prediction:
        when(dnnFraudClient.predictFraud(any())).thenReturn(
                DnnPredictionResponse.builder()
                        .fraudProbability(0.95)
                        .isFraudPredicted(true)
                        .riskLevel("HIGH RISK")
                        .build()
        );

        TransactionRequest req = TransactionRequest.builder()
                .accountNumber("INDUS_HIGH_001")
                .amount(new BigDecimal("85000.00"))
                .transactionType(TransactionType.DEBIT)
                .description("Midnight Crypto Transfer")
                .receiverName("Crypto Broker")
                .customerInitiatedConfirmed(true) // Customer said "Yes, it was me"
                .build();

        // RULE: Customer confirmation ALONE MUST NOT BYPASS high-risk security controls!
        // Money is NOT transferred automatically, status is PENDING review!
        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.isFraud").value(1))
                .andExpect(jsonPath("$.fraudReason").value(org.hamcrest.Matchers.containsString("BLOCKED PENDING SECURITY REVIEW")));
    }

    @Test
    void testTamperingAmountOrBeneficiaryAfterVerificationFails() throws Exception {
        // 1. Pre-check for 500.00
        TransactionRequest req = TransactionRequest.builder()
                .accountNumber("INDUS_TAMPER_001")
                .amount(new BigDecimal("500.00"))
                .transactionType(TransactionType.DEBIT)
                .description("Groceries")
                .build();

        String preCheckJson = mockMvc.perform(post("/api/transactions/pre-check")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        PreCheckResult preCheck = objectMapper.readValue(preCheckJson, PreCheckResult.class);

        // 2. Attacker modifies amount to 50000.00 while reusing token
        req.setVerificationToken(preCheck.getVerificationToken());
        req.setAmount(new BigDecimal("50000.00")); // TAMPERED!

        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("modified after verification")));
    }
}
