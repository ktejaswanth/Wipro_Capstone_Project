package com.stockpilot.notification.messaging;

import com.stockpilot.common.event.LowStockEvent;
import com.stockpilot.common.event.PurchaseOrderEvent;
import com.stockpilot.common.event.Topics;
import com.stockpilot.common.event.UserChangedEvent;
import com.stockpilot.notification.service.NotificationComposer;
import com.stockpilot.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class NotificationListener {

    private final NotificationComposer composer;
    private final NotificationService notifications;

    @KafkaListener(topics = Topics.STOCK_ALERTS)
    public void onLowStock(LowStockEvent event) {
        notifications.deliver(composer.lowStock(event));
    }

    @KafkaListener(topics = Topics.PURCHASE_ORDERS)
    public void onPurchaseOrder(PurchaseOrderEvent event) {
        composer.purchaseOrder(event).ifPresent(notifications::deliver);
    }

    @KafkaListener(topics = Topics.USERS)
    public void onUser(UserChangedEvent event) {
        composer.newUser(event).ifPresent(notifications::deliver);
    }
}
