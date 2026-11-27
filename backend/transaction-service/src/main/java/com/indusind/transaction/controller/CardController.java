package com.indusind.transaction.controller;

import com.indusind.transaction.dto.CardSettingUpdateRequest;
import com.indusind.transaction.dto.CardSettingsResponse;
import com.indusind.transaction.model.Customer;
import com.indusind.transaction.service.AuthService;
import com.indusind.transaction.service.CardSecurityService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/api/card", "/api/v1/card"})
public class CardController {

    private final CardSecurityService cardSecurityService;
    private final AuthService authService;

    public CardController(CardSecurityService cardSecurityService, AuthService authService) {
        this.cardSecurityService = cardSecurityService;
        this.authService = authService;
    }

    @GetMapping("/settings")
    public ResponseEntity<CardSettingsResponse> getCardSettings() {
        Customer current = authService.getCurrentCustomer();
        if (current == null) {
            return ResponseEntity.status(401).build();
        }
        CardSettingsResponse response = cardSecurityService.getCardSettings(current);
        return ResponseEntity.ok(response);
    }

    @RequestMapping(value = "/settings", method = {RequestMethod.PATCH, RequestMethod.PUT})
    public ResponseEntity<CardSettingsResponse> updateCardSetting(
            @Valid @RequestBody CardSettingUpdateRequest request,
            HttpServletRequest httpRequest) {
        Customer current = authService.getCurrentCustomer();
        if (current == null) {
            return ResponseEntity.status(401).build();
        }
        CardSettingsResponse response = cardSecurityService.updateCardSetting(current, request, httpRequest);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/unfreeze-otp")
    public ResponseEntity<Map<String, Object>> requestUnfreezeOtp(HttpServletRequest httpRequest) {
        Customer current = authService.getCurrentCustomer();
        if (current == null) {
            return ResponseEntity.status(401).build();
        }
        Map<String, Object> response = cardSecurityService.sendUnfreezeOtp(current, httpRequest);
        return ResponseEntity.ok(response);
    }
}
