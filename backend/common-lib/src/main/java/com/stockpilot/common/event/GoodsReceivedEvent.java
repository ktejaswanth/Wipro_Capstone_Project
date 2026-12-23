package com.stockpilot.common.event;

import java.math.BigDecimal;
import java.util.List;

public record GoodsReceivedEvent(String eventId, Long orderId, String poNumber, Long warehouseId,
                                 String receivedBy, List<Line> lines) {

    public record Line(Long productId, int quantity, BigDecimal unitCost) {
    }
}
