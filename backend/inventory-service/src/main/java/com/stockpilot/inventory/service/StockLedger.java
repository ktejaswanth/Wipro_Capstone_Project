package com.stockpilot.inventory.service;

import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.inventory.domain.MovementType;
import com.stockpilot.inventory.domain.StockItem;
import com.stockpilot.inventory.domain.StockMovement;
import com.stockpilot.inventory.repository.StockItemRepository;
import com.stockpilot.inventory.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/** The only place quantities change, so every change leaves a ledger line. */
@Component
@RequiredArgsConstructor
public class StockLedger {

    private final StockItemRepository stock;
    private final StockMovementRepository movements;

    public record Entry(Long productId, Long warehouseId, int delta, MovementType type, String reference,
                        String reason, String performedBy, BigDecimal unitCost, Instant occurredAt) {
    }

    public StockItem post(Entry entry) {
        StockItem item = stock.findByProductIdAndWarehouseId(entry.productId(), entry.warehouseId())
                .orElseGet(() -> new StockItem(entry.productId(), entry.warehouseId()));
        int balance = item.getQuantity() + entry.delta();
        if (balance < 0) {
            throw new BusinessException("Only " + item.getQuantity() + " units are available in this warehouse");
        }
        item.setQuantity(balance);
        item.setUpdatedAt(Instant.now());
        stock.save(item);

        movements.save(StockMovement.builder()
                .reference(entry.reference())
                .type(entry.type())
                .productId(entry.productId())
                .warehouseId(entry.warehouseId())
                .quantity(entry.delta())
                .balanceAfter(balance)
                .unitCost(entry.unitCost())
                .reason(entry.reason())
                .performedBy(entry.performedBy())
                .createdAt(entry.occurredAt() == null ? Instant.now() : entry.occurredAt())
                .build());
        return item;
    }

    public static String newReference(String prefix) {
        String date = LocalDate.now(ZoneOffset.UTC).format(DateTimeFormatter.BASIC_ISO_DATE);
        return prefix + "-" + date + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}
