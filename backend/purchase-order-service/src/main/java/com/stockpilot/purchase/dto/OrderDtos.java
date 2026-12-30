package com.stockpilot.purchase.dto;

import com.stockpilot.purchase.domain.OrderHistory;
import com.stockpilot.purchase.domain.OrderLine;
import com.stockpilot.purchase.domain.OrderStatus;
import com.stockpilot.purchase.domain.PurchaseOrder;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class OrderDtos {

    private OrderDtos() {
    }

    /** A missing unit price falls back to the product's cost price. */
    public record LineRequest(@NotNull Long productId, @Min(1) @Max(1_000_000) int quantity,
                              @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal unitPrice) {
    }

    public record OrderRequest(
            @NotNull Long supplierId,
            @NotNull Long warehouseId,
            @FutureOrPresent LocalDate expectedDate,
            @Size(max = 500) String notes,
            @NotEmpty @Size(max = 100) List<@Valid LineRequest> lines) {
    }

    public record CommentRequest(@Size(max = 500) String comment) {
    }

    public record ReceiptLine(@NotNull Long lineId, @Min(1) int quantity) {
    }

    public record ReceiptRequest(@NotEmpty @Size(max = 100) List<@Valid ReceiptLine> lines, @Size(max = 500) String comment) {
    }

    public record LineResponse(Long id, Long productId, String sku, String productName, int quantity,
                               int receivedQuantity, BigDecimal unitPrice, BigDecimal lineTotal) {

        static LineResponse from(OrderLine l) {
            return new LineResponse(l.getId(), l.getProductId(), l.getSku(), l.getProductName(), l.getQuantity(),
                    l.getReceivedQuantity(), l.getUnitPrice(), l.lineTotal());
        }
    }

    public record HistoryResponse(OrderStatus status, String actor, String comment, Instant occurredAt) {

        static HistoryResponse from(OrderHistory h) {
            return new HistoryResponse(h.getStatus(), h.getActor(), h.getComment(), h.getOccurredAt());
        }
    }

    public record OrderSummary(Long id, String poNumber, Long supplierId, String supplierName, Long warehouseId,
                               String warehouseName, OrderStatus status, LocalDate expectedDate,
                               BigDecimal totalAmount, int lineCount, String createdByName, Instant createdAt) {

        public static OrderSummary from(PurchaseOrder o) {
            return new OrderSummary(o.getId(), o.getPoNumber(), o.getSupplierId(), o.getSupplierName(),
                    o.getWarehouseId(), o.getWarehouseName(), o.getStatus(), o.getExpectedDate(),
                    o.getTotalAmount(), o.getLines().size(), o.getCreatedByName(), o.getCreatedAt());
        }
    }

    public record OrderDetail(OrderSummary summary, String notes, Long createdById, String approvedByName,
                              List<LineResponse> lines, List<HistoryResponse> history) {

        public static OrderDetail from(PurchaseOrder o) {
            return new OrderDetail(OrderSummary.from(o), o.getNotes(), o.getCreatedById(), o.getApprovedByName(),
                    o.getLines().stream().map(LineResponse::from).toList(),
                    o.getHistory().stream().map(HistoryResponse::from).toList());
        }
    }
}
