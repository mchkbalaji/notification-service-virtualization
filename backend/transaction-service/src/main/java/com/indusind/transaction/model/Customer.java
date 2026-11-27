package com.indusind.transaction.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "customers")
public class Customer implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", unique = true, length = 32)
    private String userId; // e.g. USR00001

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Email(message = "Invalid email format")
    @Pattern(regexp = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", message = "Email format must be valid")
    @Column(name = "email", nullable = false, unique = true, length = 100)
    private String email;

    @Pattern(regexp = "^(?:\\+91\\s?)?[6-9]\\d{9}$", message = "Mobile number must be a valid 10-digit Indian number starting with 6, 7, 8, or 9")
    @Column(name = "mobile_number", length = 20)
    private String mobileNumber;

    @Column(name = "username", nullable = false, unique = true, length = 50)
    private String username;

    @JsonIgnore
    @Column(name = "password", nullable = false, length = 100)
    private String password;

    @Column(name = "role", nullable = false, length = 20)
    @Builder.Default
    private String role = "ROLE_USER";

    @Column(name = "address", nullable = false, length = 255)
    private String address;

    // Attributes from users.csv
    @Column(name = "age_group", length = 20)
    private String ageGroup;

    @Column(name = "city", length = 100)
    private String city;

    @Column(name = "city_tier", length = 20)
    @Builder.Default
    private String cityTier = "Tier 1";

    @Column(name = "kyc_status", length = 30)
    @Builder.Default
    private String kycStatus = "Verified";

    @Column(name = "account_age_days")
    @Builder.Default
    private Integer accountAgeDays = 365;

    @Column(name = "linked_bank_count")
    @Builder.Default
    private Integer linkedBankCount = 1;

    @Column(name = "avg_monthly_transactions")
    @Builder.Default
    private Integer avgMonthlyTransactions = 20;

    @Column(name = "avg_transaction_value", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal avgTransactionValue = new BigDecimal("500.00");

    @Column(name = "preferred_app", length = 50)
    @Builder.Default
    private String preferredApp = "IndusInd UPI";

    @Column(name = "preferred_device", length = 50)
    @Builder.Default
    private String preferredDevice = "Android";

    @Column(name = "user_loyalty_score")
    @Builder.Default
    private Double userLoyaltyScore = 0.85;

    @Column(name = "is_high_risk_user")
    @Builder.Default
    private Integer isHighRiskUser = 0;

    @JsonIgnore
    @OneToMany(mappedBy = "customer", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    @ToString.Exclude
    private List<Transaction> transactions = new ArrayList<>();

    // UserDetails implementations
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role != null ? role : "ROLE_USER"));
    }

    @Override
    public String getPassword() {
        return this.password;
    }

    @Override
    public String getUsername() {
        return this.username;
    }
}
