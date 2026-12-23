package com.stockpilot.inventory.service;

import com.stockpilot.common.event.ProductChangedEvent;
import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.inventory.client.ProductClient;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.repository.ProductSnapshotRepository;
import com.stockpilot.inventory.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CatalogService {

    private final ProductSnapshotRepository products;
    private final StockMovementRepository movements;
    private final ProductClient productClient;
    private final AlertService alerts;

    /**
     * Returns the local copy, asking the product service directly when the
     * event for a brand new product has not arrived yet.
     */
    @Transactional
    public ProductSnapshot require(Long productId) {
        ProductSnapshot snapshot = products.findById(productId).orElseGet(() -> {
            var dto = productClient.get(productId);
            return products.save(copy(new ProductSnapshot(productId), dto.sku(), dto.name(), dto.categoryName(),
                    dto.unit(), dto.reorderLevel(), dto.reorderQuantity(), dto.costPrice(), dto.supplierId(),
                    dto.active()));
        });
        if (!snapshot.isActive()) {
            throw new BusinessException(snapshot.getName() + " is archived and cannot be moved");
        }
        return snapshot;
    }

    @Transactional
    public void apply(ProductChangedEvent e) {
        ProductSnapshot snapshot = products.findById(e.productId())
                .orElseGet(() -> new ProductSnapshot(e.productId()));
        products.save(copy(snapshot, e.sku(), e.name(), e.categoryName(), e.unit(), e.reorderLevel(),
                e.reorderQuantity(), e.costPrice(), e.supplierId(), e.active()));
        // A product that has never been stocked is new, not "running low".
        if (movements.existsByProductId(e.productId())) {
            alerts.evaluate(e.productId());
        }
    }

    private ProductSnapshot copy(ProductSnapshot target, String sku, String name, String categoryName,
                                 String unit, int reorderLevel, int reorderQuantity,
                                 java.math.BigDecimal costPrice, Long supplierId, boolean active) {
        target.setSku(sku);
        target.setName(name);
        target.setCategoryName(categoryName);
        target.setUnit(unit);
        target.setReorderLevel(reorderLevel);
        target.setReorderQuantity(reorderQuantity);
        target.setCostPrice(costPrice);
        target.setSupplierId(supplierId);
        target.setActive(active);
        return target;
    }
}
