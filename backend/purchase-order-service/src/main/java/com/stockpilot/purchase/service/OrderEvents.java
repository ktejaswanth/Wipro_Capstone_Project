package com.stockpilot.purchase.service;

import com.stockpilot.common.event.DomainEvent;
import com.stockpilot.common.event.GoodsReceivedEvent;
import com.stockpilot.common.event.PurchaseOrderEvent;
import com.stockpilot.common.event.Topics;
import com.stockpilot.purchase.domain.PurchaseOrder;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class OrderEvents {

    private final ApplicationEventPublisher publisher;

    public void statusChanged(PurchaseOrder order, String actor) {
        var event = new PurchaseOrderEvent(UUID.randomUUID().toString(), order.getId(), order.getPoNumber(),
                order.getStatus().name(), order.getSupplierId(), order.getSupplierName(), order.getTotalAmount(),
                order.getExpectedDate(), LocalDate.now(), order.getCreatedById(), actor);
        publisher.publishEvent(new DomainEvent(Topics.PURCHASE_ORDERS, order.getPoNumber(), event));
    }

    public void goodsReceived(PurchaseOrder order, String actor, List<GoodsReceivedEvent.Line> lines) {
        var event = new GoodsReceivedEvent(UUID.randomUUID().toString(), order.getId(), order.getPoNumber(),
                order.getWarehouseId(), actor, lines);
        publisher.publishEvent(new DomainEvent(Topics.GOODS_RECEIVED, order.getPoNumber(), event));
    }
}
