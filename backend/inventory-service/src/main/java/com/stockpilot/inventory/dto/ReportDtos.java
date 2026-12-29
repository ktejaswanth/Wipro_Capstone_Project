package com.stockpilot.inventory.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class ReportDtos {

    private ReportDtos() {
    }

    public record Summary(int stockedProducts, long totalUnits, BigDecimal stockValue, long openAlerts,
                          int outOfStock, long unitsInLast30Days, long unitsOutLast30Days) {
    }

    public record CategoryValue(String category, long units, BigDecimal value) {
    }

    public record WarehouseValue(Long warehouseId, long units, BigDecimal value, int products) {
    }

    public record Valuation(List<CategoryValue> byCategory, List<WarehouseValue> byWarehouse) {
    }

    public record TrendPoint(LocalDate date, long inward, long outward) {
    }

    public record AbcRow(Long productId, String sku, String productName, long unitsSold,
                         BigDecimal consumptionValue, double cumulativeShare, String grade) {
    }

    public record DeadStockRow(Long productId, String sku, String productName, long quantity, BigDecimal value) {
    }

    /** How fast a product is being used. The planner turns this into days of cover and order dates. */
    public record ForecastRow(Long productId, String sku, String productName, String categoryName, Long supplierId,
                              long onHand, long unitsUsed, int observedDays, double dailyUsage,
                              int reorderLevel, int reorderQuantity, BigDecimal costPrice) {
    }
}
