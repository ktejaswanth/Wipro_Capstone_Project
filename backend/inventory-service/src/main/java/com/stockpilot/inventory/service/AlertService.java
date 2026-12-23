package com.stockpilot.inventory.service;

import com.stockpilot.common.event.DomainEvent;
import com.stockpilot.common.event.LowStockEvent;
import com.stockpilot.common.event.Topics;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.inventory.domain.AlertStatus;
import com.stockpilot.inventory.domain.LowStockAlert;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.dto.InventoryDtos.AlertResponse;
import com.stockpilot.inventory.repository.LowStockAlertRepository;
import com.stockpilot.inventory.repository.ProductSnapshotRepository;
import com.stockpilot.inventory.repository.StockItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AlertService {

    private final LowStockAlertRepository alerts;
    private final ProductSnapshotRepository products;
    private final StockItemRepository stock;
    private final ApplicationEventPublisher publisher;

    /**
     * Raises, refreshes or clears the alert for a product based on its total
     * across all warehouses. Only one unresolved alert exists per product.
     */
    @Transactional
    public void evaluate(Long productId) {
        ProductSnapshot product = products.findById(productId).orElse(null);
        if (product == null) {
            return;
        }
        int total = stock.totalForProduct(productId);
        boolean low = product.isActive() && product.getReorderLevel() > 0 && total <= product.getReorderLevel();
        var existing = alerts.findFirstByProductIdAndStatusNot(productId, AlertStatus.RESOLVED);

        if (!low) {
            existing.ifPresent(alert -> {
                alert.setCurrentQuantity(total);
                alert.setStatus(AlertStatus.RESOLVED);
                alert.setResolvedAt(Instant.now());
            });
            return;
        }

        LowStockAlert alert = existing.orElseGet(LowStockAlert::new);
        alert.setProductId(productId);
        alert.setSku(product.getSku());
        alert.setProductName(product.getName());
        alert.setCurrentQuantity(total);
        alert.setReorderLevel(product.getReorderLevel());
        alert.setSuggestedQuantity(suggestedQuantity(product, total));
        alert.setSupplierId(product.getSupplierId());

        if (existing.isEmpty()) {
            alerts.save(alert);
            var event = new LowStockEvent(UUID.randomUUID().toString(), productId, product.getSku(),
                    product.getName(), total, product.getReorderLevel(), alert.getSuggestedQuantity());
            publisher.publishEvent(new DomainEvent(Topics.STOCK_ALERTS, String.valueOf(productId), event));
        }
    }

    /** At least the usual order size, and always enough to climb back above the reorder level. */
    private int suggestedQuantity(ProductSnapshot product, int total) {
        return Math.max(product.getReorderQuantity(), product.getReorderLevel() - total + 1);
    }

    @Transactional(readOnly = true)
    public List<AlertResponse> list(boolean includeResolved) {
        List<AlertStatus> statuses = includeResolved
                ? List.of(AlertStatus.values())
                : List.of(AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED);
        return alerts.findByStatusInOrderByCreatedAtDesc(statuses).stream().map(AlertResponse::from).toList();
    }

    @Transactional
    public AlertResponse acknowledge(Long id, String userName) {
        LowStockAlert alert = alerts.findById(id).orElseThrow(() -> NotFoundException.of("Alert", id));
        if (alert.getStatus() == AlertStatus.OPEN) {
            alert.setStatus(AlertStatus.ACKNOWLEDGED);
            alert.setAcknowledgedBy(userName);
        }
        return AlertResponse.from(alert);
    }
}
