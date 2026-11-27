package com.indusind.transaction.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cards")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Card {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false, unique = true)
    @JsonIgnore
    private Customer customer;

    @Column(name = "card_number", nullable = false, length = 32)
    @Builder.Default
    private String cardNumber = "4092841099200300";

    @Column(name = "card_last4", nullable = false, length = 8)
    @Builder.Default
    private String cardLast4 = "0300";

    @Column(name = "expiry_date", nullable = false, length = 10)
    @Builder.Default
    private String expiryDate = "09/30";

    @Column(name = "card_variant", nullable = false, length = 64)
    @Builder.Default
    private String cardVariant = "Pioneer RuPay Platinum";

    @Column(name = "cvv", nullable = false, length = 4)
    @Builder.Default
    private String cvv = "842";

    @Column(name = "credit_limit", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal creditLimit = new BigDecimal("200000.00");

    @Column(name = "used_limit", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal usedLimit = new BigDecimal("42500.00");

    @Column(name = "is_frozen", nullable = false)
    @Builder.Default
    private Boolean isFrozen = false;

    @Column(name = "online_enabled", nullable = false)
    @Builder.Default
    private Boolean onlineEnabled = true;

    @Column(name = "international_enabled", nullable = false)
    @Builder.Default
    private Boolean internationalEnabled = false;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Version
    private Long version;

    @PrePersist
    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
