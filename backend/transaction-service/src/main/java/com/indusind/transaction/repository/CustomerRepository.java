package com.indusind.transaction.repository;

import com.indusind.transaction.model.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByUsername(String username);
    Optional<Customer> findByEmail(String email);
    Optional<Customer> findByUserId(String userId);
    Optional<Customer> findByMobileNumber(String mobileNumber);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
    boolean existsByUserId(String userId);
    boolean existsByMobileNumber(String mobileNumber);

    @Query("SELECT c FROM Customer c WHERE c.mobileNumber = :mobileNumber OR " +
           "REPLACE(REPLACE(REPLACE(c.mobileNumber, ' ', ''), '+91', ''), '-', '') = :clean10")
    Optional<Customer> findByMobileOrClean(
            @Param("mobileNumber") String mobileNumber,
            @Param("clean10") String clean10
    );
}
