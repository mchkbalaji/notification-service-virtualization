package com.indusind.gateway.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.io.IOException;
import java.net.URI;
import java.net.URISyntaxException;
import java.time.LocalDateTime;
import java.util.*;

@RestController
public class GatewayController {

    private static final Logger log = LoggerFactory.getLogger(GatewayController.class);

    private final RestTemplate restTemplate;
    private final String transactionServiceUrl;
    private final String notificationServiceUrl;
    private final String dnnServiceUrl;

    public GatewayController(RestTemplate restTemplate,
                             @Value("${services.transaction.url:http://localhost:8081}") String transactionServiceUrl,
                             @Value("${services.notification.url:http://localhost:8082}") String notificationServiceUrl,
                             @Value("${services.dnn.url:http://localhost:8000}") String dnnServiceUrl) {
        this.restTemplate = restTemplate;
        this.transactionServiceUrl = transactionServiceUrl;
        this.notificationServiceUrl = notificationServiceUrl;
        this.dnnServiceUrl = dnnServiceUrl;
    }

    @GetMapping("/api/gateway/health")
    public ResponseEntity<Map<String, Object>> clusterHealth() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("gateway", "IndusInd Bank API Gateway");
        response.put("status", "UP");
        response.put("port", 8080);
        response.put("timestamp", LocalDateTime.now());

        Map<String, Object> services = new LinkedHashMap<>();

        // 1. Check Transaction Service
        Map<String, Object> txnHealth = new LinkedHashMap<>();
        txnHealth.put("url", transactionServiceUrl);
        try {
            long start = System.currentTimeMillis();
            ResponseEntity<String> res = restTemplate.getForEntity(transactionServiceUrl + "/", String.class);
            long latency = System.currentTimeMillis() - start;
            txnHealth.put("status", res.getStatusCode().is2xxSuccessful() ? "UP" : "DEGRADED");
            txnHealth.put("latencyMs", latency);
        } catch (Exception e) {
            txnHealth.put("status", "DOWN");
            txnHealth.put("error", e.getMessage());
        }
        services.put("transaction-service", txnHealth);

        // 2. Check Notification Service (Virtualized via WireMock in v2)
        Map<String, Object> notifHealth = new LinkedHashMap<>();
        notifHealth.put("url", notificationServiceUrl);
        try {
            long start = System.currentTimeMillis();
            ResponseEntity<String> res = restTemplate.getForEntity(notificationServiceUrl + "/api/notifications/health", String.class);
            long latency = System.currentTimeMillis() - start;
            notifHealth.put("status", res.getStatusCode().is2xxSuccessful() ? "UP" : "DEGRADED");
            notifHealth.put("latencyMs", latency);
            if (res.getBody() != null && res.getBody().contains("\"virtualized\":true")) {
                notifHealth.put("virtualized", true);
                notifHealth.put("provider", "WireMock 3.13.2");
            }
        } catch (Exception e) {
            notifHealth.put("status", "DOWN");
            notifHealth.put("error", e.getMessage());
        }
        services.put("notification-service", notifHealth);

        // 3. Check AI DNN Fraud Service (PyTorch)
        Map<String, Object> dnnHealth = new LinkedHashMap<>();
        dnnHealth.put("url", dnnServiceUrl);
        try {
            long start = System.currentTimeMillis();
            ResponseEntity<String> res = restTemplate.getForEntity(dnnServiceUrl + "/health", String.class);
            long latency = System.currentTimeMillis() - start;
            dnnHealth.put("status", res.getStatusCode().is2xxSuccessful() ? "UP" : "DEGRADED");
            dnnHealth.put("latencyMs", latency);
            dnnHealth.put("model", "UPIFraudDNN (PyTorch)");
        } catch (Exception e) {
            dnnHealth.put("status", "DOWN");
            dnnHealth.put("error", e.getMessage());
        }
        services.put("ai-dnn-service", dnnHealth);

        response.put("services", services);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/api/gateway/routes")
    public ResponseEntity<List<Map<String, String>>> listRoutes() {
        List<Map<String, String>> routes = new ArrayList<>();

        routes.add(Map.of("pathPattern", "/api/auth/**", "targetService", "transaction-service", "targetUrl", transactionServiceUrl));
        routes.add(Map.of("pathPattern", "/api/users/**", "targetService", "transaction-service", "targetUrl", transactionServiceUrl));
        routes.add(Map.of("pathPattern", "/api/customers/**", "targetService", "transaction-service", "targetUrl", transactionServiceUrl));
        routes.add(Map.of("pathPattern", "/api/transactions/**", "targetService", "transaction-service", "targetUrl", transactionServiceUrl));
        routes.add(Map.of("pathPattern", "/api/merchants/**", "targetService", "transaction-service", "targetUrl", transactionServiceUrl));
        routes.add(Map.of("pathPattern", "/api/card/**", "targetService", "transaction-service", "targetUrl", transactionServiceUrl));
        routes.add(Map.of("pathPattern", "/api/llm/**", "targetService", "transaction-service", "targetUrl", transactionServiceUrl));
        routes.add(Map.of("pathPattern", "/api/notifications/**", "targetService", "notification-service (WireMock)", "targetUrl", notificationServiceUrl));
        routes.add(Map.of("pathPattern", "/api/wiremock/**", "targetService", "wiremock-admin", "targetUrl", notificationServiceUrl + "/__admin"));
        routes.add(Map.of("pathPattern", "/api/dnn/**", "targetService", "ai-dnn-service", "targetUrl", dnnServiceUrl));

        return ResponseEntity.ok(routes);
    }

    @RequestMapping(value = {
            "/api/auth", "/api/auth/**", "/api/v1/auth", "/api/v1/auth/**",
            "/api/users", "/api/users/**", "/api/v1/users", "/api/v1/users/**",
            "/api/customers", "/api/customers/**", "/api/v1/customers", "/api/v1/customers/**",
            "/api/transactions", "/api/transactions/**", "/api/v1/transactions", "/api/v1/transactions/**",
            "/api/merchants", "/api/merchants/**", "/api/v1/merchants", "/api/v1/merchants/**",
            "/api/card", "/api/card/**", "/api/v1/card", "/api/v1/card/**",
            "/api/llm", "/api/llm/**", "/api/v1/llm", "/api/v1/llm/**"
    }, method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.PATCH, RequestMethod.OPTIONS, RequestMethod.HEAD})
    public ResponseEntity<?> forwardToTransactionService(HttpServletRequest request,
                                                         @RequestBody(required = false) byte[] body) throws URISyntaxException {
        return forwardRequest(request, transactionServiceUrl, body, "transaction-service", false);
    }

    @RequestMapping(value = {
            "/api/notifications", "/api/notifications/**", "/api/v1/notifications", "/api/v1/notifications/**"
    }, method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.PATCH, RequestMethod.OPTIONS, RequestMethod.HEAD})
    public ResponseEntity<?> forwardToNotificationService(HttpServletRequest request,
                                                          @RequestBody(required = false) byte[] body) throws URISyntaxException {
        return forwardRequest(request, notificationServiceUrl, body, "notification-service", false);
    }

    @RequestMapping(value = {
            "/api/wiremock", "/api/wiremock/**"
    }, method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.PATCH, RequestMethod.OPTIONS, RequestMethod.HEAD})
    public ResponseEntity<?> forwardToWireMockAdmin(HttpServletRequest request,
                                                    @RequestBody(required = false) byte[] body) throws URISyntaxException {
        return forwardRequest(request, notificationServiceUrl, body, "wiremock-admin", true);
    }

    @RequestMapping(value = {
            "/api/dnn", "/api/dnn/**", "/api/v1/dnn", "/api/v1/dnn/**"
    }, method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.PATCH, RequestMethod.OPTIONS, RequestMethod.HEAD})
    public ResponseEntity<?> forwardToDnnService(HttpServletRequest request,
                                                 @RequestBody(required = false) byte[] body) throws URISyntaxException {
        return forwardRequest(request, dnnServiceUrl, body, "ai-dnn-service", true);
    }

    private ResponseEntity<?> forwardRequest(HttpServletRequest request,
                                            String targetBaseUrl,
                                            byte[] body,
                                            String serviceName,
                                            boolean stripPrefix) throws URISyntaxException {
        String path = request.getRequestURI();
        if (stripPrefix) {
            if (path.startsWith("/api/wiremock")) {
                path = "/__admin" + path.substring("/api/wiremock".length());
            } else if (path.startsWith("/api/dnn")) {
                path = path.substring("/api/dnn".length());
            } else if (path.startsWith("/api/v1/dnn")) {
                path = path.substring("/api/v1/dnn".length());
            }
            if (path.isEmpty()) {
                path = "/";
            }
        }

        String query = request.getQueryString();
        String fullUrl = targetBaseUrl + path + (query != null ? "?" + query : "");

        HttpMethod method = HttpMethod.valueOf(request.getMethod());
        log.info("API Gateway Routing: {} {} -> [{}] {}", method, request.getRequestURI(), serviceName, fullUrl);

        HttpHeaders headers = new HttpHeaders();
        Enumeration<String> headerNames = request.getHeaderNames();
        if (headerNames != null) {
            while (headerNames.hasMoreElements()) {
                String headerName = headerNames.nextElement();
                // Exclude hop-by-hop headers
                if (!headerName.equalsIgnoreCase("host") &&
                    !headerName.equalsIgnoreCase("connection") &&
                    !headerName.equalsIgnoreCase("content-length")) {
                    Enumeration<String> values = request.getHeaders(headerName);
                    while (values.hasMoreElements()) {
                        headers.add(headerName, values.nextElement());
                    }
                }
            }
        }

        HttpEntity<byte[]> httpEntity = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<byte[]> response = restTemplate.exchange(new URI(fullUrl), method, httpEntity, byte[].class);

            HttpHeaders responseHeaders = new HttpHeaders();
            response.getHeaders().forEach((key, valList) -> {
                if (!key.startsWith(":") &&
                    !key.equalsIgnoreCase("transfer-encoding") &&
                    !key.equalsIgnoreCase("connection") &&
                    !key.equalsIgnoreCase("keep-alive")) {
                    responseHeaders.put(key, valList);
                }
            });
            responseHeaders.add("X-Gateway-Route", serviceName);

            return new ResponseEntity<>(response.getBody(), responseHeaders, response.getStatusCode());

        } catch (ResourceAccessException rae) {
            log.error("API Gateway error: Service '{}' is unreachable at {}. Reason: {}", serviceName, targetBaseUrl, rae.getMessage());
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("timestamp", LocalDateTime.now());
            err.put("status", HttpStatus.SERVICE_UNAVAILABLE.value());
            err.put("error", "Service Unavailable");
            err.put("message", "Target microservice '" + serviceName + "' is not running or unreachable at " + targetBaseUrl);
            err.put("gatewayHint", "Ensure " + serviceName + " is started.");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).contentType(MediaType.APPLICATION_JSON).body(err);

        } catch (Exception e) {
            log.error("API Gateway error forwarding to {}: {}", fullUrl, e.getMessage());
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("timestamp", LocalDateTime.now());
            err.put("status", HttpStatus.BAD_GATEWAY.value());
            err.put("error", "Bad Gateway");
            err.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).contentType(MediaType.APPLICATION_JSON).body(err);
        }
    }
}
