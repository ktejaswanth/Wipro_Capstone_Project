package com.stockpilot.common.event;

import java.math.BigDecimal;

public record ProductChangedEvent(String eventId, Long productId, String sku, String name, String categoryName,
                                  String unit, int reorderLevel, int reorderQuantity, BigDecimal costPrice,
                                  Long supplierId, boolean active) {
}
