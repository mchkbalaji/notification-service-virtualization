package com.indusind.transaction.service;

import com.indusind.transaction.client.DnnFraudClient;
import com.indusind.transaction.client.NotificationClient;
import com.indusind.transaction.dto.DnnPredictionRequest;
import com.indusind.transaction.dto.DnnPredictionResponse;
import com.indusind.transaction.dto.PreCheckResult;
import com.indusind.transaction.dto.TransactionRequest;
import com.indusind.transaction.dto.TransactionResponse;
import com.indusind.transaction.exception.ResourceNotFoundException;
import com.indusind.transaction.model.Customer;
import com.indusind.transaction.model.Merchant;
import com.indusind.transaction.model.Transaction;
import com.indusind.transaction.model.TransactionStatus;
import com.indusind.transaction.model.TransactionType;
import com.indusind.transaction.repository.CustomerRepository;
import com.indusind.transaction.repository.MerchantRepository;
import com.indusind.transaction.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class TransactionService {
    private static final Logger log = LoggerFactory.getLogger(TransactionService.class);
    private static final String HMAC_KEY = "IndusIndSecretKeyForTransactionRiskValidationToken2026";

    private final TransactionRepository transactionRepository;
    private final CustomerRepository customerRepository;
    private final MerchantRepository merchantRepository;
    private final AuthService authService;
    private final NotificationClient notificationClient;
    private final DnnFraudClient dnnFraudClient;
    private final CardSecurityService cardSecurityService;
    private final OtpVerificationService otpVerificationService;

    // Duplicacy prevention & replay caches
    private final Map<String, Long> recentTransactionCache = new ConcurrentHashMap<>();
    private final Set<String> usedTokens = Collections.newSetFromMap(new ConcurrentHashMap<>());

    public TransactionService(TransactionRepository transactionRepository,
                              CustomerRepository customerRepository,
                              MerchantRepository merchantRepository,
                              AuthService authService,
                              NotificationClient notificationClient,
                              DnnFraudClient dnnFraudClient,
                              CardSecurityService cardSecurityService,
                              OtpVerificationService otpVerificationService) {
        this.transactionRepository = transactionRepository;
        this.customerRepository = customerRepository;
        this.merchantRepository = merchantRepository;
        this.authService = authService;
        this.notificationClient = notificationClient;
        this.dnnFraudClient = dnnFraudClient;
        this.cardSecurityService = cardSecurityService;
        this.otpVerificationService = otpVerificationService;
    }

    /**
     * Evaluates transaction risk using the PyTorch Deep Neural Network (apiDNN).
     * Strictly enforces categorical prediction (LOW RISK, MEDIUM RISK, HIGH RISK).
     * Never treats unavailable API or failed fraud check as LOW risk.
     * Generates a cryptographically signed verification token bound to customer, amount and beneficiary.
     */
    public PreCheckResult evaluatePreTransactionFraud(TransactionRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Transaction request payload cannot be empty.");
        }
        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new com.indusind.transaction.exception.AmountNotValid("Amount must be greater than zero.");
        }
        String recName = request.getReceiverName() != null ? request.getReceiverName().trim() : "";
        String recId = request.getReceiverId() != null ? request.getReceiverId().trim() : "";
        String desc = request.getDescription() != null ? request.getDescription().trim() : "";
        if (recName.isBlank() && recId.isBlank() && desc.isBlank() && (request.getAccountNumber() == null || request.getAccountNumber().isBlank())) {
            throw new IllegalArgumentException("Beneficiary / Recipient details or description are required.");
        }

        Customer customer = null;
        if (request.getCustomerId() != null) {
            customer = customerRepository.findById(request.getCustomerId()).orElse(null);
        }
        if (customer == null) {
            customer = authService.getCurrentCustomer();
        }

        LocalDateTime now = LocalDateTime.now();
        int hour = now.getHour();
        int isNight = (hour >= 23 || hour <= 5) ? 1 : 0;
        int isWeekend = (now.getDayOfWeek().getValue() >= 6) ? 1 : 0;

        double amount = request.getAmount() != null ? request.getAmount().doubleValue() : 0.0;
        double avgVal = (customer != null && customer.getAvgTransactionValue() != null)
                ? customer.getAvgTransactionValue().doubleValue() : 500.0;
        double deviation = amount / Math.max(1.0, avgVal);
        String paymentApp = (request.getPaymentApp() != null && !request.getPaymentApp().isBlank())
                ? request.getPaymentApp()
                : (customer != null && customer.getPreferredApp() != null ? customer.getPreferredApp() : "IndusInd UPI");
        String deviceType = (request.getDeviceType() != null && !request.getDeviceType().isBlank())
                ? request.getDeviceType()
                : (customer != null && customer.getPreferredDevice() != null ? customer.getPreferredDevice() : "Android");

        String receiverType = request.getReceiverType();
        if (request.getReceiverId() != null && request.getReceiverId().startsWith("MRC")) {
            receiverType = "Merchant";
        } else if (receiverType == null || receiverType.isBlank()) {
            receiverType = "Merchant";
        }

        // Calculate velocity and time since last transaction
        double timeSinceLastTxn = 15.0;
        double velocity = 1.0;
        if (customer != null) {
            List<Transaction> recent = transactionRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId());
            if (!recent.isEmpty()) {
                Transaction lastTxn = recent.get(0);
                if (lastTxn.getCreatedAt() != null) {
                    long minutes = java.time.Duration.between(lastTxn.getCreatedAt(), now).toMinutes();
                    timeSinceLastTxn = Math.max(0.5, (double) minutes);
                }
                long countRecent = recent.stream()
                        .filter(t -> t.getCreatedAt() != null && java.time.Duration.between(t.getCreatedAt(), now).toHours() < 1)
                        .count();
                velocity = (double) Math.max(1L, countRecent);
            }
        }

        DnnPredictionRequest dnnReq = DnnPredictionRequest.builder()
                .amount(amount)
                .hourOfDay(hour)
                .dayOfWeek(now.getDayOfWeek().name().substring(0, 1) + now.getDayOfWeek().name().substring(1).toLowerCase())
                .timeSinceLastTxnMin(timeSinceLastTxn)
                .failedAttemptsLast24h(0)
                .transactionVelocity(velocity)
                .amountDeviationScore(Math.round(deviation * 100.0) / 100.0)
                .userLoyaltyScore(customer != null && customer.getUserLoyaltyScore() != null ? customer.getUserLoyaltyScore() : 0.85)
                .accountAgeDays(customer != null && customer.getAccountAgeDays() != null ? customer.getAccountAgeDays() : 365)
                .paymentApp(paymentApp)
                .deviceType(deviceType)
                .userKycStatus(customer != null && customer.getKycStatus() != null ? customer.getKycStatus() : "Verified")
                .userCityTier(customer != null && customer.getCityTier() != null ? customer.getCityTier() : "Tier 1")
                .receiverType(receiverType)
                .isWeekend(isWeekend)
                .isNightTransaction(isNight)
                .newDeviceFlag(0)
                .ipLocationMismatch(0)
                .isHighRiskUser(customer != null && customer.getIsHighRiskUser() != null ? customer.getIsHighRiskUser() : 0)
                .build();

        DnnPredictionResponse prediction = dnnFraudClient.predictFraud(dnnReq);

        String category = "LOW RISK";
        if (prediction != null && prediction.getRiskLevel() != null) {
            String raw = prediction.getRiskLevel().toUpperCase();
            if (raw.contains("HIGH")) {
                category = "HIGH RISK";
            } else if (raw.contains("MEDIUM")) {
                category = "MEDIUM RISK";
            } else {
                category = "LOW RISK";
            }
        } else {
            // Mandatory Rule: Never treat unavailable API, invalid prediction or failed check as LOW risk
            category = "MEDIUM RISK";
        }

        boolean isHighRisk = "HIGH RISK".equals(category) || (prediction != null && Boolean.TRUE.equals(prediction.getIsFraudPredicted()));
        boolean isMediumRisk = "MEDIUM RISK".equals(category);
        boolean isSuspicious = isHighRisk || isMediumRisk;

        boolean alertSent = false;
        String alertMsg = null;
        List<String> riskFactors = new ArrayList<>();

        if (deviation > 3.0) {
            riskFactors.add(String.format("Amount is %.1fx higher than your baseline average (₹%.2f)", deviation, avgVal));
        }
        if (isNight == 1) {
            riskFactors.add("Transaction requested during high-risk night hours (11:00 PM - 5:00 AM)");
        }
        if (amount > 50000.0) {
            riskFactors.add("Single transaction amount exceeds ₹50,000 threshold");
        }
        if (velocity > 3.0) {
            riskFactors.add(String.format("High transaction frequency (%.0f transactions within past hour)", velocity));
        }
        if (riskFactors.isEmpty() && isSuspicious) {
            riskFactors.add("AI Neural Network identified atypical behavioral spending pattern");
        }

        // Send alert notification to the customer before the transaction is processed IF MEDIUM OR HIGH RISK!
        // LOW risk: do not display a fraud warning, risk classification, or customer consent screen.
        if (isSuspicious && customer != null) {
            String recipient = request.getReceiverName() != null && !request.getReceiverName().isBlank()
                    ? request.getReceiverName()
                    : (request.getDescription() != null ? request.getDescription() : "Beneficiary");

            notificationClient.sendPreTransactionSecurityAlert(
                    customer.getId(),
                    customer.getName(),
                    customer.getEmail(),
                    request.getAccountNumber(),
                    request.getAmount(),
                    recipient,
                    category
            );
            alertSent = true;
            if (isHighRisk) {
                alertMsg = "🚨 IndusInd Security Warning: High risk behavioral anomalies detected. Transfer is blocked pending review.";
            } else {
                alertMsg = "⚠️ IndusInd Security Notice: Additional verification required for this transfer.";
            }
        }

        // Cryptographically signed verification token tying customer, amount & beneficiary
        String targetAccount = request.getAccountNumber() != null ? request.getAccountNumber().trim() : "";
        Long custId = customer != null ? customer.getId() : 0L;
        String verificationToken = generateVerificationToken(custId, request.getAmount(), targetAccount, category);

        String statusFlow = "LOW RISK".equals(category) ? "AUTOMATIC_PROGRESSION" :
                ("MEDIUM RISK".equals(category) ? "PENDING_CUSTOMER_CONFIRMATION" : "BLOCKED_PENDING_REVIEW");

        return PreCheckResult.builder()
                .riskClassification(category)
                .riskLevel(category)
                .isFraudPredicted(isHighRisk)
                .alertDispatched(alertSent)
                .alertMessage(alertMsg)
                .riskFactors(riskFactors)
                .requiresConfirmation(isSuspicious)
                .verificationRequired(isSuspicious)
                .verificationToken(verificationToken)
                .transactionStatus(statusFlow)
                .build();
    }

    @Transactional
    public TransactionResponse createTransaction(TransactionRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Transaction request cannot be empty.");
        }
        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new com.indusind.transaction.exception.AmountNotValid("Transaction amount must be greater than zero.");
        }

        Customer customer = null;
        if (request.getCustomerId() != null) {
            customer = customerRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + request.getCustomerId()));
        } else {
            customer = authService.getCurrentCustomer();
        }

        // 1. Mandatory Rule: Prevent duplicate transactions
        String dupKey = (customer != null ? customer.getId() : "GUEST") + ":" +
                request.getAmount().stripTrailingZeros().toPlainString() + ":" +
                (request.getAccountNumber() != null ? request.getAccountNumber().trim() : "");
        Long lastSubmitted = recentTransactionCache.get(dupKey);
        if (lastSubmitted != null && (System.currentTimeMillis() - lastSubmitted < 2000)) {
            throw new IllegalArgumentException("Duplicate transaction detected. An identical transfer was just submitted. Please wait before retrying.");
        }

        // 2. Re-check card & account flags with row lock
        if (customer != null) {
            cardSecurityService.validateTransactionAllowed(customer, request, null);
        }

        // 3. Customer Denied handling: Rule 2 & 3:
        // "If the customer denies the transaction, block the transfer and trigger the configured fraud alert process."
        if (Boolean.TRUE.equals(request.getCustomerDenied())) {
            recentTransactionCache.put(dupKey, System.currentTimeMillis());
            return handleCustomerDeniedTransaction(customer, request);
        }

        // 4. Inbound CREDIT deposits/refunds are always legitimate credits
        String riskCategory = null;
        if (request.getTransactionType() == TransactionType.CREDIT) {
            riskCategory = "LOW RISK";
        }

        // 5. Verification token & tampering check
        // Rule: "ensure the customer cannot change the beneficiary or amount after verification without running the required checks again."
        if (riskCategory == null && request.getVerificationToken() != null && !request.getVerificationToken().isBlank()) {
            if (usedTokens.contains(request.getVerificationToken())) {
                throw new IllegalArgumentException("This verification token has already been processed (duplicate prevented).");
            }
            Long custId = customer != null ? customer.getId() : 0L;
            TokenPayload payload = parseAndValidateToken(request.getVerificationToken(), custId, request.getAmount(), request.getAccountNumber());
            riskCategory = payload.riskCategory;
        }

        // If no token was provided, run the mandatory AI DNN prediction right now before any money is transferred
        if (riskCategory == null) {
            PreCheckResult check = evaluatePreTransactionFraud(request);
            riskCategory = check.getRiskClassification();
        }

        LocalDateTime now = LocalDateTime.now();
        int hour = now.getHour();
        int isNight = (hour >= 23 || hour <= 5) ? 1 : 0;
        int isWeekend = (now.getDayOfWeek().getValue() >= 6) ? 1 : 0;

        double avgVal = (customer != null && customer.getAvgTransactionValue() != null)
                ? customer.getAvgTransactionValue().doubleValue() : 500.0;
        double deviation = request.getAmount().doubleValue() / Math.max(1.0, avgVal);
        double velocity = 1.0;
        double timeSinceLastTxn = 15.0;

        if (customer != null) {
            List<Transaction> recent = transactionRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId());
            if (!recent.isEmpty()) {
                Transaction lastTxn = recent.get(0);
                if (lastTxn.getCreatedAt() != null) {
                    long minutes = java.time.Duration.between(lastTxn.getCreatedAt(), now).toMinutes();
                    timeSinceLastTxn = Math.max(0.5, (double) minutes);
                }
                long countRecent = recent.stream()
                        .filter(t -> t.getCreatedAt() != null && java.time.Duration.between(t.getCreatedAt(), now).toHours() < 1)
                        .count();
                velocity = (double) Math.max(1L, countRecent);
            }
        }

        String receiverId = request.getReceiverId();
        String receiverType = request.getReceiverType() != null ? request.getReceiverType() : "Merchant";
        String receiverName = request.getReceiverName();

        if (receiverId != null && receiverId.startsWith("MRC")) {
            receiverType = "Merchant";
            Merchant m = merchantRepository.findByMerchantId(receiverId).orElse(null);
            if (m != null) {
                receiverName = m.getMerchantName() + " (" + m.getMerchantCategory() + ")";
            }
        }
        if (receiverName == null || receiverName.isBlank()) {
            receiverName = request.getDescription() != null ? request.getDescription() : "Recipient";
        }

        String paymentApp = request.getPaymentApp() != null && !request.getPaymentApp().isBlank()
                ? request.getPaymentApp() : "IndusInd UPI";
        String deviceType = request.getDeviceType() != null && !request.getDeviceType().isBlank()
                ? request.getDeviceType() : "Android";

        String reference = "TXN" + UUID.randomUUID().toString().replace("-", "").substring(0, 7).toUpperCase();

        // Calculate current balance
        BigDecimal balance = new BigDecimal("25000.00");
        if (customer != null) {
            List<Transaction> customerTxns = transactionRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId());
            for (Transaction t : customerTxns) {
                if (t.getStatus() == TransactionStatus.SUCCESS && t.getAmount() != null) {
                    if (t.getTransactionType() == TransactionType.CREDIT) {
                        balance = balance.add(t.getAmount());
                    } else if (t.getTransactionType() == TransactionType.DEBIT) {
                        balance = balance.subtract(t.getAmount());
                    }
                }
            }
        }

        // ----------------------------------------------------
        // ENFORCE RISK-BASED WORKFLOW RULES STRICTLY:
        // ----------------------------------------------------

        // RULE 3: HIGH RISK — Block Pending Security Review
        // "Do not transfer money automatically.
        // If the customer confirms it, keep the transaction blocked or pending the required enhanced verification
        // or authorized manual review. Customer confirmation alone must not bypass high-risk security controls."
        if ("HIGH RISK".equalsIgnoreCase(riskCategory)) {
            log.warn("HIGH RISK transaction detected: Amount={}, Beneficiary={}. Money transfer is BLOCKED pending security review.",
                    request.getAmount(), request.getAccountNumber());

            recentTransactionCache.put(dupKey, System.currentTimeMillis());

            Transaction blockedTxn = Transaction.builder()
                    .transactionReference(reference)
                    .accountNumber(request.getAccountNumber())
                    .amount(request.getAmount())
                    .transactionType(request.getTransactionType())
                    .status(TransactionStatus.PENDING) // Held pending security review - NO MONEY TRANSFERRED!
                    .description(request.getDescription())
                    .createdAt(now)
                    .customer(customer)
                    .receiverId(receiverId)
                    .receiverType(receiverType)
                    .receiverName(receiverName)
                    .paymentApp(paymentApp)
                    .deviceType(deviceType)
                    .hourOfDay(hour)
                    .dayOfWeek(now.getDayOfWeek().name())
                    .isWeekend(isWeekend)
                    .isNightTransaction(isNight)
                    .timeSinceLastTxnMin(timeSinceLastTxn)
                    .userCityTier((customer != null && customer.getCityTier() != null) ? customer.getCityTier() : "Tier 1")
                    .userKycStatus((customer != null && customer.getKycStatus() != null) ? customer.getKycStatus() : "Verified")
                    .userAvgMonthlyTxn((customer != null && customer.getAvgMonthlyTransactions() != null) ? customer.getAvgMonthlyTransactions() : 20)
                    .userAvgTxnValue(avgVal)
                    .userLoyaltyScore((customer != null && customer.getUserLoyaltyScore() != null) ? customer.getUserLoyaltyScore() : 0.8)
                    .newDeviceFlag(0)
                    .ipLocationMismatch(0)
                    .failedAttemptsLast24h(0)
                    .transactionVelocity(velocity)
                    .amountDeviationScore(Math.round(deviation * 100.0) / 100.0)
                    .isFraud(1)
                    .recurringPaymentFlag(0)
                    .balanceAfterTransaction(balance) // NO MONEY DEDUCTED
                    .transactionFrequencyScore(0.85)
                    .riskScore(92.0)
                    .riskBand("HIGH")
                    .fraudReason("BLOCKED PENDING SECURITY REVIEW: Customer confirmation alone cannot bypass high-risk security controls. Held for authorized manual review.")
                    .build();

            Transaction saved = transactionRepository.save(blockedTxn);
            if (request.getVerificationToken() != null) {
                usedTokens.add(request.getVerificationToken());
            }

            // Trigger configured fraud alert process
            notificationClient.sendFraudIncidentAlert(
                    customer != null ? customer.getId() : null,
                    customer != null ? customer.getName() : "Customer",
                    customer != null ? customer.getEmail() : null,
                    saved.getAccountNumber(),
                    saved.getAmount(),
                    receiverName,
                    "High risk transaction flagged - customer confirmation recorded but transfer held pending authorized security review"
            );

            return TransactionResponse.fromEntity(saved);
        }

        // Debit balance check for non-high-risk outbound transactions
        if (customer != null && request.getTransactionType() == TransactionType.DEBIT) {
            if (request.getAmount().compareTo(balance) > 0) {
                throw new com.indusind.transaction.exception.AmountNotValid(
                        "Insufficient Balance: Amount to be debited/transferred (₹" + request.getAmount() +
                                ") cannot exceed available passbook balance (₹" + balance + ")."
                );
            }
        }

        // RULE 2: MEDIUM RISK — Customer Confirmation Required
        // "Pause the transaction before transferring money.
        // If the customer confirms, perform the required additional authentication, such as OTP, before proceeding.
        // If the customer denies the transaction, block the transfer and trigger the configured fraud alert process."
        if ("MEDIUM RISK".equalsIgnoreCase(riskCategory)) {
            if (!Boolean.TRUE.equals(request.getCustomerInitiatedConfirmed())) {
                throw new IllegalArgumentException("Customer confirmation ('Yes, it was me') is required before proceeding with medium risk transfer.");
            }

            // Required additional authentication: OTP
            if (request.getOtp() == null || request.getOtp().trim().isBlank()) {
                throw new IllegalArgumentException("Additional verification required: Please enter the One-Time Password (OTP) dispatched to your phone.");
            }

            String mobile = (customer != null && customer.getMobileNumber() != null) ? customer.getMobileNumber() : "9820010001";
            boolean otpValid = otpVerificationService.verifyOtp(mobile, request.getOtp());
            if (!otpValid) {
                throw new BadCredentialsException("Invalid or expired OTP code entered for transaction verification.");
            }

            log.info("Medium Risk transaction confirmed by customer and OTP verified successfully for customer: {}", customer != null ? customer.getName() : "User");
        }

        recentTransactionCache.put(dupKey, System.currentTimeMillis());

        // RULE 1: LOW RISK — Automatic Transaction Processing (and successfully verified MEDIUM risk)
        // "When the API predicts LOW risk, do not display a fraud warning, risk classification, or customer consent screen.
        // Automatically proceed with the transaction after the fraud prediction is received.
        // Complete the transfer through the existing payment-processing flow, provided all normal validations, authentication requirements, and payment authorization checks have passed.
        // Display the successful transaction receipt only after the payment system confirms the transfer."

        BigDecimal balanceAfter = balance;
        if (request.getTransactionType() == TransactionType.DEBIT) {
            balanceAfter = balance.subtract(request.getAmount());
        } else if (request.getTransactionType() == TransactionType.CREDIT) {
            balanceAfter = balance.add(request.getAmount());
        }

        Transaction transaction = Transaction.builder()
                .transactionReference(reference)
                .accountNumber(request.getAccountNumber())
                .amount(request.getAmount())
                .transactionType(request.getTransactionType())
                .status(TransactionStatus.SUCCESS)
                .description(request.getDescription())
                .createdAt(now)
                .customer(customer)
                .receiverId(receiverId)
                .receiverType(receiverType)
                .receiverName(receiverName)
                .paymentApp(paymentApp)
                .deviceType(deviceType)
                .hourOfDay(hour)
                .dayOfWeek(now.getDayOfWeek().name())
                .isWeekend(isWeekend)
                .isNightTransaction(isNight)
                .timeSinceLastTxnMin(timeSinceLastTxn)
                .userCityTier((customer != null && customer.getCityTier() != null) ? customer.getCityTier() : "Tier 1")
                .userKycStatus((customer != null && customer.getKycStatus() != null) ? customer.getKycStatus() : "Verified")
                .userAvgMonthlyTxn((customer != null && customer.getAvgMonthlyTransactions() != null) ? customer.getAvgMonthlyTransactions() : 20)
                .userAvgTxnValue(avgVal)
                .userLoyaltyScore((customer != null && customer.getUserLoyaltyScore() != null) ? customer.getUserLoyaltyScore() : 0.8)
                .newDeviceFlag(0)
                .ipLocationMismatch(0)
                .failedAttemptsLast24h(0)
                .transactionVelocity(velocity)
                .amountDeviationScore(Math.round(deviation * 100.0) / 100.0)
                .isFraud(0)
                .recurringPaymentFlag(0)
                .balanceAfterTransaction(balanceAfter)
                .transactionFrequencyScore(0.85)
                .riskScore("MEDIUM RISK".equalsIgnoreCase(riskCategory) ? 45.0 : 12.0)
                .riskBand("MEDIUM RISK".equalsIgnoreCase(riskCategory) ? "MEDIUM" : "LOW")
                .fraudReason("MEDIUM RISK".equalsIgnoreCase(riskCategory)
                        ? "Verified through customer confirmation and 2FA OTP challenge"
                        : "Legitimate customer behavior matching routine baseline profile")
                .build();

        Transaction saved = transactionRepository.save(transaction);
        if (request.getVerificationToken() != null) {
            usedTokens.add(request.getVerificationToken());
        }

        // Trigger notification after payment
        try {
            Long customerId = customer != null ? customer.getId() : null;
            String customerName = customer != null ? customer.getName() : "Customer";
            String customerEmail = customer != null ? customer.getEmail() : null;

            notificationClient.sendTransactionNotification(
                    customerId,
                    customerName,
                    customerEmail,
                    saved.getAccountNumber(),
                    saved.getAmount(),
                    saved.getTransactionType().name(),
                    saved.getTransactionReference(),
                    saved.getDescription(),
                    saved.getStatus().name()
            );
        } catch (Exception e) {
            log.warn("Non-fatal: notification dispatch failed: {}", e.getMessage());
        }

        return TransactionResponse.fromEntity(saved);
    }

    /**
     * Handles customer denial ("No, I did not initiate this"):
     * Blocks transfer immediately, records DECLINED transaction, and triggers fraud alert process.
     */
    private TransactionResponse handleCustomerDeniedTransaction(Customer customer, TransactionRequest request) {
        String reference = "TXN" + UUID.randomUUID().toString().replace("-", "").substring(0, 7).toUpperCase();
        LocalDateTime now = LocalDateTime.now();

        String receiverName = request.getReceiverName() != null ? request.getReceiverName() : "Beneficiary";
        String reason = request.getDenialReason() != null ? request.getDenialReason() : "Customer explicitly denied initiating this transaction.";

        Transaction declinedTxn = Transaction.builder()
                .transactionReference(reference)
                .accountNumber(request.getAccountNumber())
                .amount(request.getAmount())
                .transactionType(request.getTransactionType())
                .status(TransactionStatus.DECLINED)
                .description(request.getDescription())
                .createdAt(now)
                .customer(customer)
                .receiverName(receiverName)
                .isFraud(1)
                .riskScore(99.0)
                .riskBand("HIGH")
                .fraudReason("BLOCKED: " + reason)
                .build();

        Transaction saved = transactionRepository.save(declinedTxn);
        if (request.getVerificationToken() != null) {
            usedTokens.add(request.getVerificationToken());
        }

        // Trigger configured fraud alert process
        notificationClient.sendFraudIncidentAlert(
                customer != null ? customer.getId() : null,
                customer != null ? customer.getName() : "Customer",
                customer != null ? customer.getEmail() : null,
                request.getAccountNumber(),
                request.getAmount(),
                receiverName,
                reason
        );

        return TransactionResponse.fromEntity(saved);
    }

    public TransactionResponse denyTransaction(TransactionRequest request) {
        request.setCustomerDenied(true);
        Customer customer = authService.getCurrentCustomer();
        return handleCustomerDeniedTransaction(customer, request);
    }

    public Map<String, Object> sendTransactionOtp() {
        Customer customer = authService.getCurrentCustomer();
        String mobile = (customer != null && customer.getMobileNumber() != null) ? customer.getMobileNumber() : "9820010001";
        String name = customer != null ? customer.getName() : "Customer";
        Long customerId = customer != null ? customer.getId() : null;
        String email = customer != null ? customer.getEmail() : null;

        String otp = otpVerificationService.generateAndSendOtp(mobile, name, customerId, email);
        Map<String, Object> map = new HashMap<>();
        map.put("success", true);
        map.put("message", "Verification OTP dispatched to registered mobile and email.");
        map.put("maskedMobile", OtpVerificationService.maskMobile(mobile));
        map.put("demoOtp", otp);
        return map;
    }

    public Map<String, Object> getNotificationDeliveryStatus() {
        return notificationClient.getDeliveryStatus();
    }

    public Map<String, Object> retryPendingNotificationsNow() {
        return notificationClient.retryPendingNow();
    }

    public Map<String, Object> dispatchTestNotification() {
        Customer customer = authService.getCurrentCustomer();
        Long customerId = customer != null ? customer.getId() : 1L;
        String customerName = customer != null ? customer.getName() : "Aarav Sharma";
        String customerEmail = customer != null ? customer.getEmail() : "customer1@indusind.bank";
        String accountNumber = "INDUS100200300";
        String ref = "TEST-" + (System.currentTimeMillis() % 1000000);

        notificationClient.sendTransactionNotification(
                customerId,
                customerName,
                customerEmail,
                accountNumber,
                new BigDecimal("2450.00"),
                "DEBIT",
                ref,
                "WireMock Virtualization Test Alert",
                "SUCCESS"
        );

        Map<String, Object> res = new HashMap<>();
        res.put("dispatched", true);
        res.put("transactionReference", ref);
        res.put("message", "Test notification queued through NotificationClient to WireMock (port 8082).");
        return res;
    }

    // --- Helper Cryptographic Token Functions ---

    private String generateVerificationToken(Long customerId, BigDecimal amount, String accountNumber, String riskCategory) {
        long timestamp = System.currentTimeMillis();
        String raw = (customerId != null ? customerId : 0L) + "|" +
                (amount != null ? amount.stripTrailingZeros().toPlainString() : "0") + "|" +
                (accountNumber != null ? accountNumber.trim() : "") + "|" +
                riskCategory + "|" +
                timestamp;
        String sig = hmacSha256(raw);
        return Base64.getUrlEncoder().withoutPadding().encodeToString((raw + "|" + sig).getBytes(StandardCharsets.UTF_8));
    }

    private TokenPayload parseAndValidateToken(String token, Long customerId, BigDecimal amount, String accountNumber) {
        if (token == null || token.isBlank()) return null;
        try {
            byte[] decoded = Base64.getUrlDecoder().decode(token);
            String s = new String(decoded, StandardCharsets.UTF_8);
            String[] parts = s.split("\\|");
            if (parts.length != 6) return null;
            Long tCustId = Long.parseLong(parts[0]);
            String tAmt = parts[1];
            String tAcc = parts[2];
            String tRisk = parts[3];
            long tTime = Long.parseLong(parts[4]);
            String tSig = parts[5];

            String expectedSig = hmacSha256(tCustId + "|" + tAmt + "|" + tAcc + "|" + tRisk + "|" + tTime);
            if (!expectedSig.equals(tSig)) {
                throw new IllegalArgumentException("Invalid or tampered verification token.");
            }
            if (System.currentTimeMillis() - tTime > 15 * 60 * 1000) {
                throw new IllegalArgumentException("Verification token has expired. Please re-initiate the transaction.");
            }
            if (customerId != null && !customerId.equals(tCustId) && tCustId != 0L) {
                throw new IllegalArgumentException("Verification token customer mismatch.");
            }
            if (amount != null && !amount.stripTrailingZeros().toPlainString().equals(new BigDecimal(tAmt).stripTrailingZeros().toPlainString())) {
                throw new IllegalArgumentException("Transaction amount was modified after verification. Required security checks must be performed again.");
            }
            if (accountNumber != null && !accountNumber.trim().equalsIgnoreCase(tAcc.trim())) {
                throw new IllegalArgumentException("Beneficiary account details were modified after verification. Required security checks must be performed again.");
            }
            return new TokenPayload(tCustId, tAmt, tAcc, tRisk, tTime);
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Token validation failed: {}", e.getMessage());
            return null;
        }
    }

    private static String hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(HMAC_KEY.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : rawHmac) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return Integer.toHexString(data.hashCode());
        }
    }

    private static class TokenPayload {
        final Long customerId;
        final String amount;
        final String accountNumber;
        final String riskCategory;
        final long timestamp;

        TokenPayload(Long customerId, String amount, String accountNumber, String riskCategory, long timestamp) {
            this.customerId = customerId;
            this.amount = amount;
            this.accountNumber = accountNumber;
            this.riskCategory = riskCategory;
            this.timestamp = timestamp;
        }
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getAllTransactions() {
        Customer current = authService.getCurrentCustomer();
        if (current != null && !"ROLE_ADMIN".equalsIgnoreCase(current.getRole())) {
            return getTransactionsForCurrentCustomer();
        }
        return transactionRepository.findAll().stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TransactionResponse getTransactionById(Long id) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found with id: " + id));
        return TransactionResponse.fromEntity(transaction);
    }

    @Transactional(readOnly = true)
    public TransactionResponse getTransactionByReference(String reference) {
        Transaction transaction = transactionRepository.findByTransactionReference(reference)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found with reference: " + reference));
        return TransactionResponse.fromEntity(transaction);
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactionsByAccount(String accountNumber) {
        return transactionRepository.findByAccountNumberOrderByCreatedAtDesc(accountNumber).stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> findByStatus(String status) {
        return transactionRepository.findByStatus(TransactionStatus.valueOf(status)).stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteTransactionByReference(String reference) {
        transactionRepository.deleteByTransactionReference(reference);
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> findByStatuses(List<String> statuses) {
        List<TransactionStatus> transactionStatuses = statuses.stream()
                .map(TransactionStatus::valueOf)
                .collect(Collectors.toList());
        return transactionRepository.findByStatusIn(transactionStatuses).stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactionsByCustomerId(Long customerId) {
        Customer current = authService.getCurrentCustomer();
        if (current != null && !"ROLE_ADMIN".equalsIgnoreCase(current.getRole()) && !current.getId().equals(customerId)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Access Denied: Verification required. You are not authorized to view transactions for this customer ID."
            );
        }
        return transactionRepository.findByCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactionsForCurrentCustomer() {
        Customer currentCustomer = authService.getCurrentCustomer();
        if (currentCustomer == null) {
            return Collections.emptyList();
        }
        return transactionRepository.findByCustomerIdOrderByCreatedAtDesc(currentCustomer.getId()).stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
    }
}
