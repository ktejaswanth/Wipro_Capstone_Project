package com.stockpilot.common.event;

import com.stockpilot.common.security.Role;

/** Published when an account is created or its role or status changes. */
public record UserChangedEvent(String eventId, Long userId, String fullName, String email, Role role,
                               boolean active, boolean newAccount) {
}
