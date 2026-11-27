package com.indusind.transaction.dto;

import com.indusind.transaction.model.Card;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CardSettingsResponse {
    private Long id;
    private Long customerId;
    private String cardNumber;
    private String cardLast4;
    private String cardExpiry;
    private String cardVariant;
    private String cvv;
    private BigDecimal creditLimit;
    private BigDecimal usedLimit;
    private Boolean isFrozen;
    private Boolean onlineEnabled;
    private Boolean internationalEnabled;
    private LocalDateTime updatedAt;

    public static CardSettingsResponse fromEntity(Card card) {
        if (card == null) return null;
        return CardSettingsResponse.builder()
                .id(card.getId())
                .customerId(card.getCustomer() != null ? card.getCustomer().getId() : null)
                .cardNumber(card.getCardNumber())
                .cardLast4(card.getCardLast4())
                .cardExpiry(card.getExpiryDate())
                .cardVariant(card.getCardVariant())
                .cvv(card.getCvv())
                .creditLimit(card.getCreditLimit())
                .usedLimit(card.getUsedLimit())
                .isFrozen(Boolean.TRUE.equals(card.getIsFrozen()))
                .onlineEnabled(Boolean.TRUE.equals(card.getOnlineEnabled()))
                .internationalEnabled(Boolean.TRUE.equals(card.getInternationalEnabled()))
                .updatedAt(card.getUpdatedAt())
                .build();
    }
}
