package com.stockpilot.notification.service;

import com.stockpilot.common.event.LowStockEvent;
import com.stockpilot.common.event.PurchaseOrderEvent;
import com.stockpilot.common.event.UserChangedEvent;
import com.stockpilot.notification.domain.Notification;
import com.stockpilot.notification.domain.Severity;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** Turns business events into messages for the right people. */
@Component
public class NotificationComposer {

    private static final String LEADS = "ADMIN,MANAGER";
    private static final String EVERYONE = "ADMIN,MANAGER,EMPLOYEE";

    public Notification lowStock(LowStockEvent e) {
        boolean empty = e.currentQuantity() == 0;
        return Notification.builder()
                .eventId(e.eventId())
                .severity(empty ? Severity.CRITICAL : Severity.WARNING)
                .title((empty ? "Out of stock: " : "Low stock: ") + e.productName())
                .message("%s has %d units left (reorder level %d). Suggested order: %d units."
                        .formatted(e.sku(), e.currentQuantity(), e.reorderLevel(), e.suggestedQuantity()))
                .link("/alerts")
                .audience(LEADS)
                .build();
    }

    public Optional<Notification> purchaseOrder(PurchaseOrderEvent e) {
        var builder = Notification.builder()
                .eventId(e.eventId())
                .link("/purchase-orders/" + e.orderId())
                .severity(Severity.INFO);
        String order = e.poNumber() + " for " + e.supplierName();

        switch (e.status()) {
            case "PENDING_APPROVAL" -> builder.title("Approval needed")
                    .severity(Severity.WARNING)
                    .message(e.actorName() + " submitted " + order + ".")
                    .audience(LEADS);
            case "APPROVED" -> builder.title("Order approved")
                    .severity(Severity.SUCCESS)
                    .message(e.actorName() + " approved " + order + ".")
                    .recipientId(e.createdBy());
            case "REJECTED" -> builder.title("Order rejected")
                    .severity(Severity.CRITICAL)
                    .message(e.actorName() + " rejected " + order + ".")
                    .recipientId(e.createdBy());
            case "ORDERED" -> builder.title("Delivery expected")
                    .message(order + " is due on " + e.expectedDate() + ".")
                    .audience(EVERYONE);
            case "PARTIALLY_RECEIVED" -> builder.title("Partial delivery")
                    .message("Part of " + order + " arrived.")
                    .audience(LEADS);
            case "RECEIVED" -> builder.title("Order received")
                    .severity(Severity.SUCCESS)
                    .message(order + " arrived in full.")
                    .audience(LEADS);
            case "CANCELLED" -> builder.title("Order cancelled")
                    .message(e.actorName() + " cancelled " + order + ".")
                    .audience(LEADS);
            default -> {
                return Optional.empty();
            }
        }
        return Optional.of(builder.build());
    }

    public Optional<Notification> newUser(UserChangedEvent e) {
        if (!e.newAccount()) {
            return Optional.empty();
        }
        String person = e.fullName() + " (" + e.email() + ")";
        return Optional.of(Notification.builder()
                .eventId(e.eventId())
                .severity(e.active() ? Severity.INFO : Severity.WARNING)
                .title(e.active() ? "New team member" : "Account waiting for approval")
                .message(e.active()
                        ? person + " joined as " + e.role().name().toLowerCase() + "."
                        : person + " asked to join. Approve the account on the Team page.")
                .link("/users")
                .audience("ADMIN")
                .build());
    }
}
