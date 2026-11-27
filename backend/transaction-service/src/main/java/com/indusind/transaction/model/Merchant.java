
package com.indusind.transaction.model;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "merchants")
public class Merchant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "merchant_id", nullable = false, unique = true, length = 32)
    private String merchantId; // MRC0001

    @Column(name = "merchant_name", nullable = false, length = 100)
    private String merchantName;

    @Column(name = "merchant_category", length = 50)
    private String merchantCategory;

    @Column(name = "merchant_size", length = 30)
    private String merchantSize;

    @Column(name = "city", length = 100)
    private String city;

    @Column(name = "city_tier", length = 20)
    private String cityTier;

    @Column(name = "avg_daily_transactions")
    private Integer avgDailyTransactions;

    @Column(name = "is_registered")
    @Builder.Default
    private Integer isRegistered = 1;

    @Column(name = "rating")
    private Double rating;
}
