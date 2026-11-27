package com.indusind.transaction.repository;

import com.indusind.transaction.model.Merchant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MerchantRepository extends JpaRepository<Merchant, Long> {
    Optional<Merchant> findByMerchantId(String merchantId);
    List<Merchant> findByMerchantCategoryIgnoreCase(String merchantCategory);
    List<Merchant> findByCityIgnoreCase(String city);
    List<Merchant> findTop20ByOrderByRatingDesc();
}
