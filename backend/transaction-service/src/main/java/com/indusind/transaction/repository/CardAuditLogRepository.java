package com.indusind.transaction.repository;

import com.indusind.transaction.model.CardAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CardAuditLogRepository extends JpaRepository<CardAuditLog, Long> {

    List<CardAuditLog> findByCustomerIdOrderByTimestampDesc(Long customerId);

    List<CardAuditLog> findByActionTypeOrderByTimestampDesc(String actionType);
}
