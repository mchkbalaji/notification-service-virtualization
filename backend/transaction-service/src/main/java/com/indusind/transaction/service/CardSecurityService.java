package com.indusind.transaction.service;

import com.indusind.transaction.client.NotificationClient;
import com.indusind.transaction.dto.CardSettingUpdateRequest;
import com.indusind.transaction.dto.CardSettingsResponse;
import com.indusind.transaction.dto.TransactionRequest;
import com.indusind.transaction.exception.CardTransactionBlockedException;
import com.indusind.transaction.model.Card;
import com.indusind.transaction.model.CardAuditLog;
import com.indusind.transaction.model.Customer;
import com.indusind.transaction.model.TransactionType;
import com.indusind.transaction.repository.CardAuditLogRepository;
import com.indusind.transaction.repository.CardRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class CardSecurityService {

    private static final Logger log = LoggerFactory.getLogger(CardSecurityService.class);

    private final CardRepository cardRepository;
    private final CardAuditLogRepository cardAuditLogRepository;
    private final OtpVerificationService otpVerificationService;
    private final NotificationClient notificationClient;

    @Value("${bank.security.freeze-blocks-account-payments:true}")
    private boolean freezeBlocksAccountPayments;

    // Rate limiting tracking: minimum 200ms between setting updates per customer
    private final Map<Long, LocalDateTime> lastUpdateMap = new ConcurrentHashMap<>();

    public CardSecurityService(CardRepository cardRepository,
                               CardAuditLogRepository cardAuditLogRepository,
                               OtpVerificationService otpVerificationService,
                               NotificationClient notificationClient) {
        this.cardRepository = cardRepository;
        this.cardAuditLogRepository = cardAuditLogRepository;
        this.otpVerificationService = otpVerificationService;
        this.notificationClient = notificationClient;
    }

    /**
     * Retrieves or creates a default Card record for the specified customer.
     */
    @Transactional
    public Card getOrCreateCard(Customer customer) {
        if (customer == null) {
            throw new IllegalArgumentException("Customer cannot be null");
        }
        return cardRepository.findByCustomerId(customer.getId())
                .orElseGet(() -> {
                    String account = customer.getUserId() != null ? customer.getUserId() : "0300";
                    String digits = account.replaceAll("\\D", "");
                    String last4 = digits.length() >= 4 ? digits.substring(digits.length() - 4) : "0300";

                    Card defaultCard = Card.builder()
                            .customer(customer)
                            .cardNumber("409284109920" + last4)
                            .cardLast4(last4)
                            .expiryDate("09/30")
                            .cardVariant("Pioneer RuPay Platinum")
                            .cvv("842")
                            .isFrozen(false)
                            .onlineEnabled(true)
                            .internationalEnabled(false)
                            .build();

                    Card saved = cardRepository.save(defaultCard);

                    // Record initial card creation audit
                    recordAuditLog(
                            customer.getId(),
                            customer.getUsername(),
                            "cardProvisioning",
                            null,
                            "ACTIVE",
                            "PROVISIONING",
                            "Default Pioneer RuPay Platinum provisioned",
                            "127.0.0.1",
                            "System"
                    );

                    return saved;
                });
    }

    /**
     * Returns the current card settings for the authenticated customer.
     */
    @Transactional(readOnly = true)
    public CardSettingsResponse getCardSettings(Customer customer) {
        Card card = getOrCreateCard(customer);
        return CardSettingsResponse.fromEntity(card);
    }

    /**
     * Atomically updates a single card setting with validation, OTP check (for unfreezing),
     * and writes an immutable audit record.
     */
    @Transactional
    public CardSettingsResponse updateCardSetting(Customer customer,
                                                  CardSettingUpdateRequest request,
                                                  HttpServletRequest httpRequest) {
        if (customer == null) {
            throw new IllegalArgumentException("Authentication required to update card settings.");
        }

        // Rate limiting check
        LocalDateTime lastTime = lastUpdateMap.get(customer.getId());
        if (lastTime != null && lastTime.plusNanos(200_000_000).isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Please wait a moment before changing another setting.");
        }
        lastUpdateMap.put(customer.getId(), LocalDateTime.now());

        String setting = request.getSetting();
        if (setting == null || (!setting.equals("isFrozen") && !setting.equals("onlineEnabled") && !setting.equals("internationalEnabled"))) {
            throw new IllegalArgumentException("Invalid setting name. Allowed: 'isFrozen', 'onlineEnabled', 'internationalEnabled'.");
        }

        if (request.getValue() == null) {
            throw new IllegalArgumentException("Setting value cannot be null.");
        }

        String ipAddress = httpRequest != null ? httpRequest.getRemoteAddr() : "127.0.0.1";
        String deviceInfo = httpRequest != null ? httpRequest.getHeader("User-Agent") : "Web";
        if (deviceInfo != null && deviceInfo.length() > 250) {
            deviceInfo = deviceInfo.substring(0, 250);
        }

        // Fetch card with lock
        Card card = cardRepository.findByCustomerIdWithLock(customer.getId())
                .orElseGet(() -> getOrCreateCard(customer));

        boolean requestedVal = request.getValue();

        switch (setting) {
            case "isFrozen": {
                boolean oldVal = Boolean.TRUE.equals(card.getIsFrozen());
                if (oldVal == requestedVal) {
                    return CardSettingsResponse.fromEntity(card);
                }

                if (!requestedVal) {
                    // Unfreezing is a sensitive security action requiring OTP re-authentication
                    String clean10 = cleanMobile(customer.getMobileNumber());
                    String submittedOtp = request.getOtp();
                    if (submittedOtp == null || submittedOtp.isBlank()) {
                        throw new IllegalArgumentException("Verification OTP is required to unfreeze your card.");
                    }
                    boolean verified = otpVerificationService.verifyOtp(clean10, submittedOtp.trim());
                    if (!verified) {
                        recordAuditLog(
                                customer.getId(),
                                customer.getUsername(),
                                "isFrozen",
                                String.valueOf(oldVal),
                                String.valueOf(requestedVal),
                                "UNFREEZE_OTP_FAILED",
                                "Invalid or expired OTP entered during card unfreeze attempt",
                                ipAddress,
                                deviceInfo
                        );
                        throw new IllegalArgumentException("Invalid or expired OTP. Please enter the correct 6-digit verification code.");
                    }

                    recordAuditLog(
                            customer.getId(),
                            customer.getUsername(),
                            "isFrozen",
                            String.valueOf(oldVal),
                            String.valueOf(requestedVal),
                            "UNFREEZE_OTP_VERIFIED",
                            "Security OTP successfully verified for card unfreeze",
                            ipAddress,
                            deviceInfo
                    );
                }

                card.setIsFrozen(requestedVal);
                recordAuditLog(
                        customer.getId(),
                        customer.getUsername(),
                        "isFrozen",
                        String.valueOf(oldVal),
                        String.valueOf(requestedVal),
                        "SETTING_CHANGE",
                        requestedVal ? "Card temporarily frozen by customer" : "Card unfrozen by customer after OTP verification",
                        ipAddress,
                        deviceInfo
                );
                break;
            }

            case "onlineEnabled": {
                if (Boolean.TRUE.equals(card.getIsFrozen())) {
                    throw new IllegalArgumentException("Cannot modify Online Transactions while your card is frozen. Unfreeze your card first.");
                }
                boolean oldVal = Boolean.TRUE.equals(card.getOnlineEnabled());
                card.setOnlineEnabled(requestedVal);
                recordAuditLog(
                        customer.getId(),
                        customer.getUsername(),
                        "onlineEnabled",
                        String.valueOf(oldVal),
                        String.valueOf(requestedVal),
                        "SETTING_CHANGE",
                        "Online transactions " + (requestedVal ? "enabled" : "disabled") + " by customer",
                        ipAddress,
                        deviceInfo
                );
                break;
            }

            case "internationalEnabled": {
                if (Boolean.TRUE.equals(card.getIsFrozen())) {
                    throw new IllegalArgumentException("Cannot modify International Usage while your card is frozen. Unfreeze your card first.");
                }
                boolean oldVal = Boolean.TRUE.equals(card.getInternationalEnabled());
                card.setInternationalEnabled(requestedVal);
                recordAuditLog(
                        customer.getId(),
                        customer.getUsername(),
                        "internationalEnabled",
                        String.valueOf(oldVal),
                        String.valueOf(requestedVal),
                        "SETTING_CHANGE",
                        "International transactions " + (requestedVal ? "enabled" : "disabled") + " by customer",
                        ipAddress,
                        deviceInfo
                );
                break;
            }
        }

        Card saved = cardRepository.save(card);
        return CardSettingsResponse.fromEntity(saved);
    }

    /**
     * Dispatches an unfreeze OTP to the customer's registered mobile & email.
     */
    public Map<String, Object> sendUnfreezeOtp(Customer customer, HttpServletRequest httpRequest) {
        if (customer == null) {
            throw new IllegalArgumentException("Authentication required to request unfreeze OTP.");
        }

        String clean10 = cleanMobile(customer.getMobileNumber());
        String otp = otpVerificationService.generateAndSendOtp(
                clean10,
                customer.getName(),
                customer.getId(),
                customer.getEmail()
        );

        String ipAddress = httpRequest != null ? httpRequest.getRemoteAddr() : "127.0.0.1";
        String deviceInfo = httpRequest != null ? httpRequest.getHeader("User-Agent") : "Web";

        recordAuditLog(
                customer.getId(),
                customer.getUsername(),
                "isFrozen",
                "true",
                "false",
                "UNFREEZE_OTP_REQUEST",
                "Unfreeze OTP requested by customer",
                ipAddress,
                deviceInfo
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("message", "Verification code dispatched to your registered mobile and email.");
        res.put("maskedMobile", OtpVerificationService.maskMobile(clean10));
        res.put("maskedEmail", OtpVerificationService.maskEmail(customer.getEmail()));
        res.put("demoOtp", "123456");
        return res;
    }

    /**
     * Reusable, row-locked security check evaluated on all money-moving transactions.
     * Prevents debits when card is frozen, online disabled, or international disabled.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void validateTransactionAllowed(Customer customer, TransactionRequest request, HttpServletRequest httpRequest) {
        if (customer == null) {
            return; // Anonymous or unlinked transaction
        }

        // Incoming credits are always allowed
        if (request.getTransactionType() == TransactionType.CREDIT) {
            return;
        }

        // Fetch card with pessimistic write lock inside transaction
        Card card = cardRepository.findByCustomerIdWithLock(customer.getId())
                .orElseGet(() -> getOrCreateCard(customer));

        String ipAddress = httpRequest != null ? httpRequest.getRemoteAddr() : "127.0.0.1";
        String deviceInfo = httpRequest != null ? httpRequest.getHeader("User-Agent") : "Web";

        // CHECK 1: Card Freeze
        if (Boolean.TRUE.equals(card.getIsFrozen())) {
            boolean isCardChannel = "CARD".equalsIgnoreCase(request.getPaymentChannel())
                    || "POS".equalsIgnoreCase(request.getPaymentChannel())
                    || "ATM".equalsIgnoreCase(request.getPaymentChannel())
                    || "ONLINE".equalsIgnoreCase(request.getPaymentChannel());

            // If card is frozen, decline all card transactions, and also account debits if config enabled
            if (isCardChannel || freezeBlocksAccountPayments) {
                recordAuditLog(
                        customer.getId(),
                        customer.getUsername(),
                        "isFrozen",
                        "true",
                        "DECLINED",
                        "BLOCKED_ATTEMPT",
                        "Transaction of ₹" + request.getAmount() + " declined: Card & account debits are currently frozen",
                        ipAddress,
                        deviceInfo
                );

                // Notify customer of blocked attempt
                try {
                    notificationClient.sendTransactionNotification(
                            customer.getId(),
                            customer.getName(),
                            customer.getEmail(),
                            customer.getMobileNumber(),
                            request.getAmount(),
                            "SECURITY_ALERT",
                            "BLOCKED-" + System.currentTimeMillis() % 1000000,
                            "IndusInd Bank Security: A payment of ₹" + request.getAmount() + " was blocked because your card is currently frozen.",
                            "DECLINED"
                    );
                } catch (Exception ignored) {}

                throw new CardTransactionBlockedException(
                        "TXN_BLOCKED",
                        "CARD_FROZEN",
                        "Your card and account debits are currently frozen for security. Unfreeze your card in Card Settings to continue."
                );
            }
        }

        // CHECK 2: Online Transactions
        if (!Boolean.TRUE.equals(card.getOnlineEnabled())) {
            boolean isOnlineTxn = Boolean.TRUE.equals(request.getIsOnline())
                    || "ONLINE".equalsIgnoreCase(request.getPaymentChannel())
                    || "CARD_NOT_PRESENT".equalsIgnoreCase(request.getPaymentChannel())
                    || (request.getPaymentApp() != null && !request.getPaymentApp().equalsIgnoreCase("ATM") && !request.getPaymentApp().equalsIgnoreCase("POS"));

            if (isOnlineTxn) {
                recordAuditLog(
                        customer.getId(),
                        customer.getUsername(),
                        "onlineEnabled",
                        "false",
                        "DECLINED",
                        "BLOCKED_ATTEMPT",
                        "Online payment of ₹" + request.getAmount() + " declined: Online transactions are disabled on card",
                        ipAddress,
                        deviceInfo
                );

                throw new CardTransactionBlockedException(
                        "TXN_BLOCKED",
                        "ONLINE_DISABLED",
                        "Online transactions are disabled on your card. Enable online payments in Card Settings to continue."
                );
            }
        }

        // CHECK 3: International Transactions
        if (!Boolean.TRUE.equals(card.getInternationalEnabled())) {
            boolean isIntl = Boolean.TRUE.equals(request.getIsInternational())
                    || "INTERNATIONAL".equalsIgnoreCase(request.getPaymentChannel())
                    || isInternationalPayment(request);

            if (isIntl) {
                recordAuditLog(
                        customer.getId(),
                        customer.getUsername(),
                        "internationalEnabled",
                        "false",
                        "DECLINED",
                        "BLOCKED_ATTEMPT",
                        "International payment of ₹" + request.getAmount() + " declined: International usage is disabled on card",
                        ipAddress,
                        deviceInfo
                );

                throw new CardTransactionBlockedException(
                        "TXN_BLOCKED",
                        "INTERNATIONAL_DISABLED",
                        "International transactions are disabled on your card. Enable international usage in Card Settings to continue."
                );
            }
        }
    }

    private boolean isInternationalPayment(TransactionRequest request) {
        String desc = (request.getDescription() != null ? request.getDescription() : "").toLowerCase();
        String receiver = (request.getReceiverName() != null ? request.getReceiverName() : "").toLowerCase();
        return desc.contains("usd") || desc.contains("eur") || desc.contains("gbp")
                || desc.contains("overseas") || desc.contains("international")
                || receiver.contains("overseas") || receiver.contains("international");
    }

    private void recordAuditLog(Long customerId, String username, String settingName,
                                String oldValue, String newValue, String actionType,
                                String reason, String ipAddress, String deviceInfo) {
        try {
            CardAuditLog auditLog = CardAuditLog.builder()
                    .customerId(customerId)
                    .username(username)
                    .settingName(settingName)
                    .oldValue(oldValue)
                    .newValue(newValue)
                    .actionType(actionType)
                    .reason(reason)
                    .ipAddress(ipAddress != null ? ipAddress : "127.0.0.1")
                    .deviceInfo(deviceInfo != null ? deviceInfo : "Web")
                    .timestamp(LocalDateTime.now())
                    .build();
            cardAuditLogRepository.save(auditLog);
        } catch (Exception e) {
            log.warn("Failed to write card audit log: {}", e.getMessage());
        }
    }

    private String cleanMobile(String mobile) {
        if (mobile == null) return "9820010001";
        String clean = mobile.replaceAll("\\D", "");
        if (clean.length() >= 10) {
            return clean.substring(clean.length() - 10);
        }
        return "9820010001";
    }
}
