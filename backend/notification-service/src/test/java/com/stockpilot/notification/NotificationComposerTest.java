package com.stockpilot.notification;

import com.stockpilot.common.event.LowStockEvent;
import com.stockpilot.common.event.PurchaseOrderEvent;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.security.Role;
import com.stockpilot.notification.domain.Notification;
import com.stockpilot.notification.domain.Severity;
import com.stockpilot.notification.service.NotificationComposer;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class NotificationComposerTest {

    private final NotificationComposer composer = new NotificationComposer();

    private AuthUser user(long id, Role role) {
        return new AuthUser(id, "u@example.com", "U", role);
    }

    @Test
    void emptyShelvesAreCriticalAndGoToLeadsOnly() {
        Notification n = composer.lowStock(new LowStockEvent("e1", 1L, "TL-001", "Drill", 0, 10, 50));

        assertThat(n.getSeverity()).isEqualTo(Severity.CRITICAL);
        assertThat(n.isFor(user(1, Role.MANAGER))).isTrue();
        assertThat(n.isFor(user(3, Role.EMPLOYEE))).isFalse();
    }

    @Test
    void anApprovalIsSentToThePersonWhoRaisedTheOrder() {
        var event = new PurchaseOrderEvent("e2", 5L, "PO-1", "APPROVED", 1L, "Acme", BigDecimal.TEN,
                LocalDate.now(), LocalDate.now(), 7L, "Manoj");

        Notification n = composer.purchaseOrder(event).orElseThrow();

        assertThat(n.isFor(user(7, Role.EMPLOYEE))).isTrue();
        assertThat(n.isFor(user(1, Role.ADMIN))).isFalse();
    }
}
