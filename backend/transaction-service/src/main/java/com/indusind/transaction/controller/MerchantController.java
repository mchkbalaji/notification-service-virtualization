package com.indusind.transaction.controller;

import com.indusind.transaction.model.Merchant;
import com.indusind.transaction.repository.MerchantRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "*")
public class MerchantController {

    private final MerchantRepository merchantRepository;

    public MerchantController(MerchantRepository merchantRepository) {
        this.merchantRepository = merchantRepository;
    }

    @GetMapping({"/api/merchants", "/api/transactions/merchants"})
    public ResponseEntity<List<Merchant>> getAllMerchants() {
        return ResponseEntity.ok(merchantRepository.findAll());
    }

    @GetMapping({"/api/merchants/top", "/api/transactions/merchants/top"})
    public ResponseEntity<List<Merchant>> getTopMerchants() {
        return ResponseEntity.ok(merchantRepository.findTop20ByOrderByRatingDesc());
    }

    @GetMapping({"/api/merchants/{merchantId}", "/api/transactions/merchants/{merchantId}"})
    public ResponseEntity<Merchant> getMerchantById(@PathVariable String merchantId) {
        return merchantRepository.findByMerchantId(merchantId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
