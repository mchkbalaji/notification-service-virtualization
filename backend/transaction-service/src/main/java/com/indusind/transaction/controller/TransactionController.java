package com.indusind.transaction.controller;

import com.indusind.transaction.dto.PreCheckResult;
import com.indusind.transaction.dto.TransactionRequest;
import com.indusind.transaction.dto.TransactionResponse;
import com.indusind.transaction.service.TransactionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/v1/transactions", "/api/transactions"})
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @PostMapping
    public ResponseEntity<TransactionResponse> createTransaction(@Valid @RequestBody TransactionRequest request) {
        System.out.println("========== CREATE TRANSACTION ==========");
        System.out.println("Incoming Request: " + request);
        TransactionResponse response = transactionService.createTransaction(request);
        System.out.println("Transaction created successfully!");
        System.out.println("Response: " + response);
        System.out.println("========================================");
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/pre-check")
    public ResponseEntity<PreCheckResult> preCheckTransaction(@RequestBody TransactionRequest request) {
        System.out.println("========== PRE-CHECK TRANSACTION AI FRAUD ==========");
        System.out.println("Evaluating pre-transaction risk for amount: " + request.getAmount());
        PreCheckResult result = transactionService.evaluatePreTransactionFraud(request);
        System.out.println("AI Pre-Check Result: " + result);
        System.out.println("====================================================");
        return ResponseEntity.ok(result);
    }

    @PostMapping("/deny")
    public ResponseEntity<TransactionResponse> denyTransaction(@RequestBody TransactionRequest request) {
        System.out.println("========== CUSTOMER DENIED TRANSACTION ==========");
        System.out.println("Customer reported transaction as unauthorized: " + request.getAmount() + " to " + request.getAccountNumber());
        TransactionResponse response = transactionService.denyTransaction(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/send-otp")
    public ResponseEntity<java.util.Map<String, Object>> sendTransactionOtp() {
        System.out.println("========== SEND TRANSACTION VERIFICATION OTP ==========");
        java.util.Map<String, Object> result = transactionService.sendTransactionOtp();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/notification-status")
    public ResponseEntity<java.util.Map<String, Object>> getNotificationDeliveryStatus() {
        return ResponseEntity.ok(transactionService.getNotificationDeliveryStatus());
    }

    @PostMapping("/notification-retry")
    public ResponseEntity<java.util.Map<String, Object>> retryPendingNotificationsNow() {
        return ResponseEntity.ok(transactionService.retryPendingNotificationsNow());
    }

    @PostMapping("/notification-test")
    public ResponseEntity<java.util.Map<String, Object>> dispatchTestNotification() {
        return ResponseEntity.ok(transactionService.dispatchTestNotification());
    }

    @GetMapping
    public ResponseEntity<List<TransactionResponse>> getAllTransactions() {
        System.out.println("========== GET ALL TRANSACTIONS ==========");
        List<TransactionResponse> transactions = transactionService.getAllTransactions();
        System.out.println("Total transactions returned: " + transactions.size());
        System.out.println("==========================================");
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TransactionResponse> getTransactionById(@PathVariable Long id) {
        System.out.println("Fetching transaction with ID: " + id);
        TransactionResponse response = transactionService.getTransactionById(id);
        System.out.println("Transaction Response: " + response);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/ref/{reference}")
    public ResponseEntity<TransactionResponse> getTransactionByReference(@PathVariable String reference) {
        System.out.println("Fetching transaction with reference: " + reference);
        TransactionResponse response = transactionService.getTransactionByReference(reference);
        System.out.println("Transaction Response: " + response);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/account/{accountNumber}")
    public ResponseEntity<List<TransactionResponse>> getTransactionsByAccount(@PathVariable String accountNumber) {
        System.out.println("Fetching transactions for account: " + accountNumber);
        List<TransactionResponse> transactions = transactionService.getTransactionsByAccount(accountNumber);
        System.out.println("Total transactions found: " + transactions.size());
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<TransactionResponse>> getTransactionsByStatus(@PathVariable String status) {
        System.out.println("Fetching transactions with status: " + status);
        List<TransactionResponse> transactions = transactionService.findByStatus(status);
        System.out.println("Total transactions found: " + transactions.size());
        return ResponseEntity.ok(transactions);
    }

    @DeleteMapping("/ref/{reference}")
    public ResponseEntity<Void> deleteTransactionByReference(@PathVariable String reference) {
        System.out.println("Deleting transaction with reference: " + reference);
        transactionService.deleteTransactionByReference(reference);
        System.out.println("Transaction deleted successfully.");
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/statuses")
    public ResponseEntity<List<TransactionResponse>> getTransactionsByStatuses(@RequestParam List<String> statuses) {
        System.out.println("Fetching transactions with statuses: " + statuses);
        List<TransactionResponse> transactions = transactionService.findByStatuses(statuses);
        System.out.println("Total transactions found: " + transactions.size());
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<TransactionResponse>> getTransactionsByCustomer(@PathVariable Long customerId) {
        System.out.println("Fetching transactions for customer ID: " + customerId);
        List<TransactionResponse> transactions = transactionService.getTransactionsByCustomerId(customerId);
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/my-transactions")
    public ResponseEntity<List<TransactionResponse>> getMyTransactions() {
        System.out.println("Fetching transactions for currently authenticated customer");
        List<TransactionResponse> transactions = transactionService.getTransactionsForCurrentCustomer();
        return ResponseEntity.ok(transactions);
    }
}
