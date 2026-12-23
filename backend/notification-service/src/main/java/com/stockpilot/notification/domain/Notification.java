package com.stockpilot.notification.domain;

import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.security.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Arrays;

/** Addressed either to every holder of some roles or to one person. */
@Entity
@Table(name = "notifications")
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Unique, so a redelivered Kafka message creates nothing new. */
    @Column(nullable = false, unique = true, length = 40)
    private String eventId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Severity severity;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, length = 500)
    private String message;

    private String link;

    /** Comma separated role names, or empty for a personal notification. */
    @Column(length = 60)
    private String audience;

    private Long recipientId;

    @Builder.Default
    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public boolean isFor(AuthUser user) {
        if (recipientId != null) {
            return recipientId.equals(user.id());
        }
        return audience != null
                && Arrays.stream(audience.split(",")).map(Role::valueOf).anyMatch(role -> role == user.role());
    }
}
