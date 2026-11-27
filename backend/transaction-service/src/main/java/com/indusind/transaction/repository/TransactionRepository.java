package com.indusind.transaction.repository;

import com.indusind.transaction.model.Transaction;
import com.indusind.transaction.model.TransactionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    Optional<Transaction> findByTransactionReference(String transactionReference);
    List<Transaction> findByAccountNumberOrderByCreatedAtDesc(String accountNumber);
    List<Transaction> findByStatus(TransactionStatus status);
    void deleteByTransactionReference(String transactionReference);
    List<Transaction> findByStatusIn(List<TransactionStatus> statuses);
    List<Transaction> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Transaction> findByCustomerUsernameOrderByCreatedAtDesc(String username);
    List<Transaction> findByIsFraudOrderByCreatedAtDesc(Integer isFraud);
    long countByIsFraud(Integer isFraud);
    List<Transaction> findTop200ByOrderByCreatedAtDesc();
}
