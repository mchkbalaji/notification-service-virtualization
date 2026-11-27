package com.indusind.transaction.service;

import com.indusind.transaction.dto.CustomerResponse;
import com.indusind.transaction.dto.TransactionResponse;
import com.indusind.transaction.exception.CustomerNotFound;
import com.indusind.transaction.model.Customer;
import com.indusind.transaction.repository.CustomerRepository;
import com.indusind.transaction.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CustomerService {
    private final CustomerRepository customerRepository;
    private final TransactionRepository transactionRepository;
    private final AuthService authService;

    public CustomerService(CustomerRepository customerRepository,
                           TransactionRepository transactionRepository,
                           AuthService authService) {
        this.customerRepository = customerRepository;
        this.transactionRepository = transactionRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getAllCustomers() {
        Customer current = authService.getCurrentCustomer();
        if (current == null || !"ROLE_ADMIN".equalsIgnoreCase(current.getRole())) {
            throw new org.springframework.security.access.AccessDeniedException(
                "Access Denied: Executive verification required to view customer registry."
            );
        }
        return customerRepository.findAll().stream()
                .map(CustomerResponse::fromEntity)
                .collect(Collectors.toList());
    }

    private void verifyCustomerAccess(Customer targetCustomer) {
        Customer current = authService.getCurrentCustomer();
        if (current == null) {
            throw new org.springframework.security.access.AccessDeniedException("Authentication and verification required before accessing customer data");
        }
        if (!"ROLE_ADMIN".equalsIgnoreCase(current.getRole()) && !current.getId().equals(targetCustomer.getId())) {
            throw new org.springframework.security.access.AccessDeniedException(
                "Access Denied: Verification required. You are not authorized to view personal or transaction records for this customer."
            );
        }
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCurrentCustomerProfile() {
        Customer customer = authService.getCurrentCustomer();
        if (customer == null) {
            throw new CustomerNotFound("No authenticated customer session found");
        }
        return CustomerResponse.fromEntity(customer);
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerById(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new CustomerNotFound("Customer not found with id: " + id));

        verifyCustomerAccess(customer);

        CustomerResponse response = CustomerResponse.fromEntity(customer);
        List<TransactionResponse> transactions = transactionRepository.findByCustomerIdOrderByCreatedAtDesc(id)
                .stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
        response.setTransactions(transactions);
        return response;
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerByUsername(String username) {
        Customer customer = customerRepository.findByUsername(username)
                .orElseThrow(() -> new CustomerNotFound("Customer not found with username: " + username));

        verifyCustomerAccess(customer);

        CustomerResponse response = CustomerResponse.fromEntity(customer);
        List<TransactionResponse> transactions = transactionRepository.findByCustomerUsernameOrderByCreatedAtDesc(username)
                .stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
        response.setTransactions(transactions);
        return response;
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactionsByCustomerId(Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new CustomerNotFound("Customer not found with id: " + customerId));

        verifyCustomerAccess(customer);

        return transactionRepository.findByCustomerIdOrderByCreatedAtDesc(customerId)
                .stream()
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());
    }
}
