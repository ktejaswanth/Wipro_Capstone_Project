package com.stockpilot.product.service;

import com.stockpilot.common.event.DomainEvent;
import com.stockpilot.common.event.ProductChangedEvent;
import com.stockpilot.common.event.Topics;
import com.stockpilot.product.domain.Product;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.util.UUID;

/** Keeps the copies of product data held by other services up to date. */
@Component
@RequiredArgsConstructor
public class ProductEvents {

    private final ApplicationEventPublisher publisher;

    public void publish(Product p) {
        var event = new ProductChangedEvent(UUID.randomUUID().toString(), p.getId(), p.getSku(), p.getName(),
                p.getCategory().getName(), p.getUnit(), p.getReorderLevel(), p.getReorderQuantity(),
                p.getCostPrice(), p.getSupplierId(), p.isActive());
        publisher.publishEvent(new DomainEvent(Topics.PRODUCTS, String.valueOf(p.getId()), event));
    }
}
