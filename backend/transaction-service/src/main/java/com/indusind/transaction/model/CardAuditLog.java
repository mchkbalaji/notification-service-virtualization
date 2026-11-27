package com.indusind.transaction.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "card_audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CardAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "username", length = 50)
    private String username;

    @Column(name = "setting_name", length = 64)
    private String settingName; // "isFrozen", "onlineEnabled", "internationalEnabled", etc.

    @Column(name = "old_value", length = 64)
    private String oldValue;

    @Column(name = "new_value", length = 64)
    private String newValue;

    @Column(name = "action_type", nullable = false, length = 64)
    private String actionType; // "SETTING_CHANGE", "BLOCKED_ATTEMPT", "UNFREEZE_OTP_REQUEST", "UNFREEZE_OTP_VERIFIED"

    @Column(name = "reason", length = 255)
    private String reason;

    @Column(name = "ip_address", length = 64)
    private String ipAddress;

    @Column(name = "device_info", length = 255)
    private String deviceInfo;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp;

    @PrePersist
    public void onCreate() {
        if (this.timestamp == null) {
            this.timestamp = LocalDateTime.now();
        }
    }
}
