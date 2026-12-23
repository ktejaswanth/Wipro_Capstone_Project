package com.stockpilot.common.event;

public record LowStockEvent(String eventId, Long productId, String sku, String productName, int currentQuantity,
                            int reorderLevel, int suggestedQuantity) {
}
