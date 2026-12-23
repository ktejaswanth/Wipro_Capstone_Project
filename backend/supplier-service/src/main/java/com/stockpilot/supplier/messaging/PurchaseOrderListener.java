package com.stockpilot.supplier.messaging;

import com.stockpilot.common.event.PurchaseOrderEvent;
import com.stockpilot.common.event.Topics;
import com.stockpilot.supplier.service.SupplierService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class PurchaseOrderListener {

    private final SupplierService suppliers;

    @KafkaListener(topics = Topics.PURCHASE_ORDERS)
    public void onPurchaseOrder(PurchaseOrderEvent event) {
        suppliers.recordDelivery(event);
    }
}
