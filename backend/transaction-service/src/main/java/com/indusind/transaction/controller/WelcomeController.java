package com.indusind.transaction.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class WelcomeController {
    @GetMapping("/")
    public ResponseEntity<Map<String, Object>> root() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("service", "IndusInd Bank - Transaction Service");
        response.put("status", "UP");
        response.put("timestamp", LocalDateTime.now());

        Map<String, String> endpoints = new LinkedHashMap<>();
        endpoints.put("H2 Console", "http://localhost:8080/h2-console");
        endpoints.put("Register Customer (POST)", "/api/auth/register");
        endpoints.put("Customer Login & JWT Token (POST)", "/api/auth/login");
        endpoints.put("Current Customer Profile (GET)", "/api/auth/me");
        endpoints.put("Create Transaction (POST)", "/api/transactions");
        endpoints.put("Get All Transactions (GET)", "/api/transactions");
        endpoints.put("Get My Transactions (GET)", "/api/transactions/my-transactions");
        endpoints.put("Get Transaction By ID (GET)", "/api/transactions/{id}");
        endpoints.put("Get Transaction By Reference (GET)", "/api/transactions/ref/{reference}");
        endpoints.put("Get By Account Number (GET)", "/api/transactions/account/{accountNumber}");
        endpoints.put("Get All Customers (GET)", "/api/customers");
        endpoints.put("Get Customer Transactions (GET)", "/api/customers/{id}/transactions");
        response.put("availableEndpoints", endpoints);

        return ResponseEntity.ok(response);
    }
}
