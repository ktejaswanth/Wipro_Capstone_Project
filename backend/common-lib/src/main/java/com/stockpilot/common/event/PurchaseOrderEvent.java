package com.stockpilot.common.event;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Published on every status change of a purchase order. */
public record PurchaseOrderEvent(String eventId, Long orderId, String poNumber, String status, Long supplierId,
                                 String supplierName, BigDecimal totalAmount, LocalDate expectedDate,
                                 LocalDate occurredOn, Long createdBy, String actorName) {
}
