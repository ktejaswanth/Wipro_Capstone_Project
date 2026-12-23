package com.stockpilot.inventory.messaging;

import com.stockpilot.common.event.GoodsReceivedEvent;
import com.stockpilot.common.event.ProductChangedEvent;
import com.stockpilot.common.event.Topics;
import com.stockpilot.inventory.service.CatalogService;
import com.stockpilot.inventory.service.StockService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class InventoryEventListener {

    private final CatalogService catalog;
    private final StockService stock;

    @KafkaListener(topics = Topics.PRODUCTS)
    public void onProductChanged(ProductChangedEvent event) {
        catalog.apply(event);
    }

    @KafkaListener(topics = Topics.GOODS_RECEIVED)
    public void onGoodsReceived(GoodsReceivedEvent event) {
        stock.receiveGoods(event);
    }
}
