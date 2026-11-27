package com.indusind.transaction.controller;

import com.indusind.transaction.dto.CustomerResponse;
import com.indusind.transaction.dto.TransactionResponse;
import com.indusind.transaction.service.CustomerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/v1/customers", "/api/customers"})
public class CustomerController {
    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public ResponseEntity<List<CustomerResponse>> getAllCustomers() {
        List<CustomerResponse> customers = customerService.getAllCustomers();
        return ResponseEntity.ok(customers);
    }

    @GetMapping("/me")
    public ResponseEntity<CustomerResponse> getCurrentCustomer() {
        return ResponseEntity.ok(customerService.getCurrentCustomerProfile());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CustomerResponse> getCustomerById(@PathVariable Long id) {
        CustomerResponse customer = customerService.getCustomerById(id);
        return ResponseEntity.ok(customer);
    }

    @GetMapping("/username/{username}")
    public ResponseEntity<CustomerResponse> getCustomerByUsername(@PathVariable String username) {
        CustomerResponse customer = customerService.getCustomerByUsername(username);
        return ResponseEntity.ok(customer);
    }

    @GetMapping("/{id}/transactions")
    public ResponseEntity<List<TransactionResponse>> getCustomerTransactions(@PathVariable Long id) {
        List<TransactionResponse> transactions = customerService.getTransactionsByCustomerId(id);
        return ResponseEntity.ok(transactions);
    }
}
