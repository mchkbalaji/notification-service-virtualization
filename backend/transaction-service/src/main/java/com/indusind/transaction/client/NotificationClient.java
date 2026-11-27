package com.indusind.transaction.client;

import jakarta.annotation.PreDestroy;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

@Component
public class NotificationClient {

    private static final Logger log = LoggerFactory.getLogger(NotificationClient.class);
    private static final int MAX_RETRIES = 3;
    private static final long RETRY_DELAY_SECONDS = 10;
    private static final long SLOW_LATENCY_THRESHOLD_MS = 1500;
    private static final int MAX_HISTORY = 20;

    private final RestTemplate restTemplate;
    private final String notificationServiceUrl;
    private final ScheduledExecutorService scheduler;

    private final AtomicReference<String> serviceHealth = new AtomicReference<>("HEALTHY");
    private final AtomicReference<String> circuitState = new AtomicReference<>("CLOSED");
    private final AtomicReference<String> lastErrorMessage = new AtomicReference<>(null);
    private final AtomicInteger consecutiveFailures = new AtomicInteger(0);
    private final ConcurrentHashMap<String, DeliveryTask> pendingRetries = new ConcurrentHashMap<>();
    private final ConcurrentLinkedDeque<DeliveryTask> recentDeliveries = new ConcurrentLinkedDeque<>();

    public NotificationClient(RestTemplateBuilder restTemplateBuilder,
                              @Value("${notification.service.url:http://localhost:8082/api/notifications/send}") String notificationServiceUrl) {
        this.restTemplate = restTemplateBuilder
                .connectTimeout(Duration.ofMillis(3000))
                .readTimeout(Duration.ofMillis(3000))
                .build();
        this.notificationServiceUrl = notificationServiceUrl;
        this.scheduler = Executors.newScheduledThreadPool(2, r -> {
            Thread t = new Thread(r, "notif-retry-worker");
            t.setDaemon(true);
            return t;
        });
    }

    @PreDestroy
    public void shutdown() {
        scheduler.shutdownNow();
    }

    public void sendTransactionNotification(Long customerId,
                                            String customerName,
                                            String customerEmail,
                                            String accountNumber,
                                            BigDecimal amount,
                                            String transactionType,
                                            String transactionReference,
                                            String description,
                                            String status) {
        try {
            NotificationPayload payload = NotificationPayload.builder()
                    .customerId(customerId)
                    .customerName(customerName)
                    .customerEmail(customerEmail)
                    .accountNumber(accountNumber)
                    .amount(amount)
                    .transactionType(transactionType)
                    .transactionReference(transactionReference)
                    .description(description)
                    .status(status)
                    .build();

            dispatchAsync(payload, "Payment notification");
        } catch (Exception e) {
            log.error("Failed to initiate notification dispatch: {}", e.getMessage());
        }
    }

    /**
     * Dispatches an instant real-time AI Fraud Alert to the customer's notification inbox before payment is processed.
     */
    public void sendPreTransactionSecurityAlert(Long customerId,
                                                String customerName,
                                                String customerEmail,
                                                String accountNumber,
                                                BigDecimal amount,
                                                String receiverName,
                                                String riskLevel) {
        try {
            String category = (riskLevel != null && riskLevel.toUpperCase().contains("HIGH")) ? "HIGH RISK"
                    : ((riskLevel != null && riskLevel.toUpperCase().contains("MEDIUM")) ? "MEDIUM RISK" : "LOW RISK");
            String title = "⚠️ AI Security Alert: Risk Classification: " + category;
            String message = String.format("IndusInd AI Fraud Shield Alert: Risk Classification: %s detected for attempted transfer of INR %,.2f to %s. Please review your transaction before proceeding.",
                    category, amount, receiverName != null ? receiverName : "Beneficiary");

            NotificationPayload payload = NotificationPayload.builder()
                    .customerId(customerId)
                    .customerName(customerName)
                    .customerEmail(customerEmail)
                    .accountNumber(accountNumber)
                    .amount(amount)
                    .transactionType("SECURITY_ALERT")
                    .transactionReference("ALERT-" + System.currentTimeMillis() % 1000000)
                    .description("AI Pre-Transaction Fraud Alert")
                    .status("FLAGGED")
                    .customTitle(title)
                    .customMessage(message)
                    .channel("IN_APP")
                    .build();

            dispatchAsync(payload, "Pre-transaction AI Fraud Alert");
        } catch (Exception e) {
            log.error("Failed to dispatch security alert notification: {}", e.getMessage());
        }
    }

    /**
     * Dispatches a critical security fraud incident alert when customer denies transaction
     * or when a high risk transaction is blocked.
     */
    public void sendFraudIncidentAlert(Long customerId,
                                       String customerName,
                                       String customerEmail,
                                       String accountNumber,
                                       BigDecimal amount,
                                       String receiverName,
                                       String reason) {
        try {
            String title = "🚨 CRITICAL FRAUD INCIDENT: Transfer Blocked";
            String message = String.format("IndusInd Fraud Alert: Attempted transfer of INR %,.2f to %s was BLOCKED. Incident Reason: %s. Security audit logged.",
                    amount != null ? amount : BigDecimal.ZERO,
                    receiverName != null && !receiverName.isBlank() ? receiverName : "Beneficiary",
                    reason != null ? reason : "Unauthorized transfer denied by customer");

            NotificationPayload payload = NotificationPayload.builder()
                    .customerId(customerId)
                    .customerName(customerName)
                    .customerEmail(customerEmail)
                    .accountNumber(accountNumber)
                    .amount(amount)
                    .transactionType("FRAUD_ALERT")
                    .transactionReference("FRD-" + System.currentTimeMillis() % 1000000)
                    .description("Fraud Alert: Transfer Blocked")
                    .status("BLOCKED")
                    .customTitle(title)
                    .customMessage(message)
                    .channel("SMS_EMAIL_APP")
                    .build();

            dispatchAsync(payload, "Critical Fraud Incident Alert");
        } catch (Exception e) {
            log.error("Failed to dispatch critical fraud incident alert: {}", e.getMessage());
        }
    }

    private void dispatchAsync(NotificationPayload payload, String label) {
        DeliveryTask task = new DeliveryTask();
        task.id = UUID.randomUUID().toString();
        task.label = label;
        task.payload = payload;
        task.transactionReference = payload.getTransactionReference();
        task.transactionType = payload.getTransactionType();
        task.amount = payload.getAmount();
        task.status = "DISPATCHING";
        task.attempt = 0;
        task.maxRetries = MAX_RETRIES;
        task.createdAtMs = System.currentTimeMillis();

        recentDeliveries.addFirst(task);
        while (recentDeliveries.size() > MAX_HISTORY) {
            recentDeliveries.pollLast();
        }

        scheduler.execute(() -> attemptSend(task));
    }

    private void attemptSend(DeliveryTask task) {
        synchronized (task) {
            if ("DELIVERED".equals(task.status) || "DELIVERED_SLOW".equals(task.status)
                    || "RECOVERED_ON_RETRY".equals(task.status) || "FAILED_OUTBOX_SAVED".equals(task.status)) {
                return;
            }
            task.attempt += 1;
            task.status = task.attempt == 1 ? "DISPATCHING" : "RETRYING";
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<NotificationPayload> requestEntity = new HttpEntity<>(task.payload, headers);

        long start = System.currentTimeMillis();
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> responseBody = restTemplate.postForObject(notificationServiceUrl, requestEntity, Map.class);
            long latencyMs = System.currentTimeMillis() - start;

            consecutiveFailures.set(0);
            circuitState.set("CLOSED");
            lastErrorMessage.set(null);

            synchronized (task) {
                task.latencyMs = latencyMs;
                task.lastError = null;
                task.nextRetryAtMs = 0;
                task.completedAtMs = System.currentTimeMillis();
                task.deliveredPayload = responseBody;
                if (task.attempt > 1) {
                    task.status = "RECOVERED_ON_RETRY";
                } else if (latencyMs > SLOW_LATENCY_THRESHOLD_MS) {
                    task.status = "DELIVERED_SLOW";
                } else {
                    task.status = "DELIVERED";
                }
            }

            serviceHealth.set(latencyMs > SLOW_LATENCY_THRESHOLD_MS ? "DEGRADED_SLOW" : "HEALTHY");
            pendingRetries.remove(task.id);
            log.info("{} delivered to Notification Service ({}ms, attempt {}): {}",
                    task.label, latencyMs, task.attempt, task.transactionReference);

        } catch (Exception ex) {
            long latencyMs = System.currentTimeMillis() - start;
            String friendlyErr = classifyError(ex);
            int failures = consecutiveFailures.incrementAndGet();
            serviceHealth.set("DOWN");
            lastErrorMessage.set(friendlyErr);
            if (failures >= 2) {
                circuitState.set("OPEN");
            }

            synchronized (task) {
                task.latencyMs = latencyMs;
                task.lastError = friendlyErr;
                int retriesUsed = task.attempt - 1;
                if (retriesUsed < task.maxRetries) {
                    task.status = "RETRY_SCHEDULED";
                    task.nextRetryAtMs = System.currentTimeMillis() + (RETRY_DELAY_SECONDS * 1000L);
                    pendingRetries.put(task.id, task);
                    log.warn("Notification dispatch failed ({}). Scheduling retry {}/{} in {}s for {}",
                            friendlyErr, retriesUsed + 1, task.maxRetries, RETRY_DELAY_SECONDS, task.transactionReference);
                    scheduler.schedule(() -> attemptSend(task), RETRY_DELAY_SECONDS, TimeUnit.SECONDS);
                } else {
                    task.status = "FAILED_OUTBOX_SAVED";
                    task.nextRetryAtMs = 0;
                    task.completedAtMs = System.currentTimeMillis();
                    pendingRetries.remove(task.id);
                    log.error("Notification dispatch exhausted {} retries for {}. Preserved in In-App Outbox.",
                            task.maxRetries, task.transactionReference);
                }
            }
        }
    }

    private String classifyError(Exception ex) {
        String msg = ex.getMessage() != null ? ex.getMessage() : ex.getClass().getSimpleName();
        String lower = msg.toLowerCase();
        if (ex instanceof HttpStatusCodeException httpEx) {
            return "HTTP " + httpEx.getStatusCode().value() + " Service Unavailable";
        }
        if (lower.contains("timed out") || lower.contains("timeout")) {
            return "Request Timeout (>3,000ms) from Notification Service";
        }
        if (lower.contains("reset") || lower.contains("eof") || lower.contains("premature")) {
            return "TCP Connection Reset (CONNECTION_RESET_BY_PEER)";
        }
        if (ex instanceof ResourceAccessException || lower.contains("connection refused")) {
            return "Notification Service Unreachable on Port 8082";
        }
        return msg;
    }

    public Map<String, Object> getDeliveryStatus() {
        long now = System.currentTimeMillis();
        List<Map<String, Object>> pendingList = new ArrayList<>();
        for (DeliveryTask t : pendingRetries.values()) {
            pendingList.add(t.toDto(now));
        }
        pendingList.sort(Comparator.comparingLong(m -> ((Number) m.get("createdAtMs")).longValue()));

        List<Map<String, Object>> recentList = new ArrayList<>();
        for (DeliveryTask t : recentDeliveries) {
            recentList.add(t.toDto(now));
        }

        Map<String, Object> status = new LinkedHashMap<>();
        status.put("serviceHealth", serviceHealth.get());
        status.put("circuitState", circuitState.get());
        status.put("consecutiveFailures", consecutiveFailures.get());
        status.put("lastError", lastErrorMessage.get());
        status.put("pendingRetryCount", pendingList.size());
        status.put("pendingRetries", pendingList);
        status.put("recentDeliveries", recentList);
        status.put("retryDelaySeconds", RETRY_DELAY_SECONDS);
        status.put("timestamp", Instant.now().toString());
        return status;
    }

    public Map<String, Object> retryPendingNow() {
        List<DeliveryTask> tasks = new ArrayList<>(pendingRetries.values());
        for (DeliveryTask task : tasks) {
            scheduler.execute(() -> attemptSend(task));
        }
        try {
            Thread.sleep(350);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
        return getDeliveryStatus();
    }

    private static class DeliveryTask {
        String id;
        String label;
        NotificationPayload payload;
        String transactionReference;
        String transactionType;
        BigDecimal amount;
        String status;
        int attempt;
        int maxRetries;
        long latencyMs;
        String lastError;
        long createdAtMs;
        long nextRetryAtMs;
        long completedAtMs;
        Map<String, Object> deliveredPayload;

        synchronized Map<String, Object> toDto(long nowMs) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", id);
            map.put("label", label);
            map.put("transactionReference", transactionReference);
            map.put("transactionType", transactionType);
            map.put("amount", amount);
            map.put("status", status);
            map.put("attempt", attempt);
            map.put("retryCount", Math.max(0, attempt - 1));
            map.put("maxRetries", maxRetries);
            map.put("latencyMs", latencyMs);
            map.put("lastError", lastError);
            map.put("createdAtMs", createdAtMs);
            map.put("completedAtMs", completedAtMs);
            if ("DELIVERED".equals(status) || "DELIVERED_SLOW".equals(status) || "RECOVERED_ON_RETRY".equals(status)) {
                map.put("deliveredPayload", deliveredPayload);
            }
            long secs = nextRetryAtMs > nowMs ? Math.max(1, (nextRetryAtMs - nowMs + 999) / 1000) : 0;
            map.put("secondsUntilNextRetry", secs);
            return map;
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NotificationPayload {
        private Long customerId;
        private String customerName;
        private String customerEmail;
        private String accountNumber;
        private BigDecimal amount;
        private String transactionType;
        private String transactionReference;
        private String description;
        private String status;
        private String customTitle;
        private String customMessage;
        private String channel;
    }
}
