package com.stockpilot.inventory.dto;

import com.stockpilot.inventory.domain.AlertStatus;
import com.stockpilot.inventory.domain.LowStockAlert;
import com.stockpilot.inventory.domain.MovementType;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.domain.StockItem;
import com.stockpilot.inventory.domain.StockMovement;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public final class InventoryDtos {

    private InventoryDtos() {
    }

    /** Used for stock inward and outward. The date defaults to now. */
    public record MovementRequest(
            @NotNull Long productId,
            @NotNull Long warehouseId,
            @Min(1) @Max(1_000_000) int quantity,
            @Size(max = 250) String reason,
            @Size(max = 30) String binLocation,
            @PastOrPresent Instant occurredAt) {
    }

    public record TransferRequest(
            @NotNull Long productId,
            @NotNull Long fromWarehouseId,
            @NotNull Long toWarehouseId,
            @Min(1) @Max(1_000_000) int quantity,
            @Size(max = 250) String reason) {
    }

    /** Sets the quantity to what was physically counted. */
    public record AdjustmentRequest(
            @NotNull Long productId,
            @NotNull Long warehouseId,
            @Min(0) @Max(1_000_000) int countedQuantity,
            @NotBlank @Size(max = 250) String reason) {
    }

    public record StockResponse(Long id, Long productId, String sku, String productName, String categoryName,
                                String unit, Long warehouseId, int quantity, String binLocation,
                                int reorderLevel, int totalQuantity, boolean low, BigDecimal value,
                                Instant updatedAt) {

        public static StockResponse of(StockItem item, ProductSnapshot product, int totalQuantity) {
            BigDecimal cost = product == null || product.getCostPrice() == null
                    ? BigDecimal.ZERO : product.getCostPrice();
            int reorderLevel = product == null ? 0 : product.getReorderLevel();
            return new StockResponse(item.getId(), item.getProductId(),
                    product == null ? "?" : product.getSku(),
                    product == null ? "Product " + item.getProductId() : product.getName(),
                    product == null ? null : product.getCategoryName(),
                    product == null ? null : product.getUnit(),
                    item.getWarehouseId(), item.getQuantity(), item.getBinLocation(), reorderLevel, totalQuantity,
                    reorderLevel > 0 && totalQuantity <= reorderLevel,
                    cost.multiply(BigDecimal.valueOf(item.getQuantity())), item.getUpdatedAt());
        }
    }

    public record MovementResponse(Long id, String reference, MovementType type, Long productId, String sku,
                                   String productName, Long warehouseId, int quantity, int balanceAfter,
                                   String reason, String performedBy, Instant createdAt) {

        public static MovementResponse of(StockMovement m, ProductSnapshot product) {
            return new MovementResponse(m.getId(), m.getReference(), m.getType(), m.getProductId(),
                    product == null ? "?" : product.getSku(),
                    product == null ? "Product " + m.getProductId() : product.getName(),
                    m.getWarehouseId(), m.getQuantity(), m.getBalanceAfter(), m.getReason(), m.getPerformedBy(),
                    m.getCreatedAt());
        }
    }

    public record AlertResponse(Long id, Long productId, String sku, String productName, int currentQuantity,
                                int reorderLevel, int suggestedQuantity, Long supplierId, AlertStatus status,
                                String acknowledgedBy, Instant createdAt, Instant resolvedAt) {

        public static AlertResponse from(LowStockAlert a) {
            return new AlertResponse(a.getId(), a.getProductId(), a.getSku(), a.getProductName(),
                    a.getCurrentQuantity(), a.getReorderLevel(), a.getSuggestedQuantity(), a.getSupplierId(),
                    a.getStatus(), a.getAcknowledgedBy(), a.getCreatedAt(), a.getResolvedAt());
        }
    }
}
