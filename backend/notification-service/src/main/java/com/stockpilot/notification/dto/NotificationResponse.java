package com.stockpilot.notification.dto;

import com.stockpilot.notification.domain.Notification;
import com.stockpilot.notification.domain.Severity;

import java.time.Instant;

public record NotificationResponse(Long id, Severity severity, String title, String message, String link,
                                   Instant createdAt, boolean read) {

    public static NotificationResponse of(Notification n, boolean read) {
        return new NotificationResponse(n.getId(), n.getSeverity(), n.getTitle(), n.getMessage(), n.getLink(),
                n.getCreatedAt(), read);
    }
}
