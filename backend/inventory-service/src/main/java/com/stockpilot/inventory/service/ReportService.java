package com.stockpilot.inventory.service;

import com.stockpilot.inventory.domain.AlertStatus;
import com.stockpilot.inventory.domain.MovementType;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.domain.StockItem;
import com.stockpilot.inventory.domain.StockMovement;
import com.stockpilot.inventory.dto.ReportDtos.AbcRow;
import com.stockpilot.inventory.dto.ReportDtos.CategoryValue;
import com.stockpilot.inventory.dto.ReportDtos.DeadStockRow;
import com.stockpilot.inventory.dto.ReportDtos.ForecastRow;
import com.stockpilot.inventory.dto.ReportDtos.Summary;
import com.stockpilot.inventory.dto.ReportDtos.TrendPoint;
import com.stockpilot.inventory.dto.ReportDtos.Valuation;
import com.stockpilot.inventory.dto.ReportDtos.WarehouseValue;
import com.stockpilot.inventory.repository.LowStockAlertRepository;
import com.stockpilot.inventory.repository.ProductSnapshotRepository;
import com.stockpilot.inventory.repository.StockItemRepository;
import com.stockpilot.inventory.repository.StockMovementRepository;
import com.stockpilot.inventory.repository.StockMovementRepository.FirstMovement;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportService {

    private final StockItemRepository stock;
    private final StockMovementRepository movements;
    private final ProductSnapshotRepository products;
    private final LowStockAlertRepository alerts;

    public Summary summary() {
        List<StockItem> items = stock.findAll();
        Map<Long, ProductSnapshot> catalog = catalog();
        Map<Long, Integer> totals = items.stream().collect(
                Collectors.groupingBy(StockItem::getProductId, Collectors.summingInt(StockItem::getQuantity)));
        List<StockMovement> recent = movements.findByCreatedAtAfter(daysAgo(30));

        return new Summary(
                (int) totals.values().stream().filter(q -> q > 0).count(),
                items.stream().mapToLong(StockItem::getQuantity).sum(),
                items.stream().map(i -> value(catalog.get(i.getProductId()), i.getQuantity()))
                        .reduce(BigDecimal.ZERO, BigDecimal::add),
                alerts.countByStatusNot(AlertStatus.RESOLVED),
                (int) totals.values().stream().filter(q -> q == 0).count(),
                units(recent, MovementType.INWARD),
                units(recent, MovementType.OUTWARD));
    }

    public Valuation valuation() {
        List<StockItem> items = stock.findAll();
        Map<Long, ProductSnapshot> catalog = catalog();

        List<CategoryValue> byCategory = items.stream()
                .collect(Collectors.groupingBy(i -> categoryOf(catalog.get(i.getProductId()))))
                .entrySet().stream()
                .map(e -> new CategoryValue(e.getKey(), quantity(e.getValue()), totalValue(e.getValue(), catalog)))
                .sorted(Comparator.comparing(CategoryValue::value).reversed())
                .toList();

        List<WarehouseValue> byWarehouse = items.stream()
                .collect(Collectors.groupingBy(StockItem::getWarehouseId))
                .entrySet().stream()
                .map(e -> new WarehouseValue(e.getKey(), quantity(e.getValue()), totalValue(e.getValue(), catalog),
                        (int) e.getValue().stream().filter(i -> i.getQuantity() > 0).count()))
                .sorted(Comparator.comparing(WarehouseValue::warehouseId))
                .toList();

        return new Valuation(byCategory, byWarehouse);
    }

    /** Units in and out per day, including days with no activity. */
    public List<TrendPoint> trend(int days) {
        int span = Math.min(Math.max(days, 7), 120);
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);
        Map<LocalDate, List<StockMovement>> byDay = movements.findByCreatedAtAfter(daysAgo(span)).stream()
                .collect(Collectors.groupingBy(m -> LocalDate.ofInstant(m.getCreatedAt(), zone)));

        List<TrendPoint> points = new ArrayList<>();
        for (LocalDate day = today.minusDays(span - 1L); !day.isAfter(today); day = day.plusDays(1)) {
            List<StockMovement> list = byDay.getOrDefault(day, List.of());
            points.add(new TrendPoint(day, units(list, MovementType.INWARD), units(list, MovementType.OUTWARD)));
        }
        return points;
    }

    /**
     * ABC analysis over 90 days of outward movement. A items make up the first
     * 80 percent of consumption value, B the next 15 percent, C the rest.
     */
    public List<AbcRow> abcAnalysis() {
        Map<Long, ProductSnapshot> catalog = catalog();
        Map<Long, Long> sold = movements.findByCreatedAtAfter(daysAgo(90)).stream()
                .filter(m -> m.getType() == MovementType.OUTWARD)
                .collect(Collectors.groupingBy(StockMovement::getProductId,
                        Collectors.summingLong(m -> -m.getQuantity())));

        List<Map.Entry<Long, Long>> ranked = sold.entrySet().stream()
                .filter(e -> catalog.containsKey(e.getKey()))
                .sorted(Comparator.comparing(
                        (Map.Entry<Long, Long> e) -> value(catalog.get(e.getKey()), e.getValue())).reversed())
                .toList();
        double total = ranked.stream()
                .mapToDouble(e -> value(catalog.get(e.getKey()), e.getValue()).doubleValue()).sum();

        List<AbcRow> rows = new ArrayList<>();
        double running = 0;
        for (Map.Entry<Long, Long> entry : ranked) {
            ProductSnapshot product = catalog.get(entry.getKey());
            BigDecimal consumption = value(product, entry.getValue());
            // Grade by where the item starts, so the biggest item is always an A.
            double before = total == 0 ? 0 : running / total;
            running += consumption.doubleValue();
            double share = total == 0 ? 0 : running / total;
            String grade = before < 0.80 ? "A" : before < 0.95 ? "B" : "C";
            rows.add(new AbcRow(entry.getKey(), product.getSku(), product.getName(), entry.getValue(),
                    consumption, Math.round(share * 1000) / 10.0, grade));
        }
        return rows;
    }

    /** Stock on hand that has not gone out in the given number of days. */
    public List<DeadStockRow> deadStock(int days) {
        Map<Long, ProductSnapshot> catalog = catalog();
        var moved = movements.findByCreatedAtAfter(daysAgo(Math.min(Math.max(days, 1), 365))).stream()
                .filter(m -> m.getType() == MovementType.OUTWARD)
                .map(StockMovement::getProductId)
                .collect(Collectors.toSet());

        return stock.findAll().stream()
                .collect(Collectors.groupingBy(StockItem::getProductId,
                        Collectors.summingLong(StockItem::getQuantity)))
                .entrySet().stream()
                .filter(e -> e.getValue() > 0 && !moved.contains(e.getKey()) && catalog.containsKey(e.getKey()))
                .map(e -> {
                    ProductSnapshot product = catalog.get(e.getKey());
                    return new DeadStockRow(e.getKey(), product.getSku(), product.getName(), e.getValue(),
                            value(product, e.getValue()));
                })
                .sorted(Comparator.comparing(DeadStockRow::value).reversed())
                .toList();
    }

    /**
     * Average daily consumption per active product over the last {@code days}. A product with a shorter
     * history is averaged over the days it has existed, but never fewer than seven, so that a single
     * busy day is not read as a trend.
     */
    public List<ForecastRow> forecast(int days) {
        int window = Math.min(Math.max(days, 7), 120);
        Map<Long, Long> onHand = stock.findAll().stream().collect(
                Collectors.groupingBy(StockItem::getProductId, Collectors.summingLong(StockItem::getQuantity)));
        Map<Long, Long> used = movements.findByCreatedAtAfter(daysAgo(window)).stream()
                .filter(m -> m.getType() == MovementType.OUTWARD)
                .collect(Collectors.groupingBy(StockMovement::getProductId,
                        Collectors.summingLong(m -> -m.getQuantity())));
        Map<Long, Instant> firstSeen = movements.firstMovements().stream()
                .collect(Collectors.toMap(FirstMovement::getProductId, FirstMovement::getFirstAt));
        Instant now = Instant.now();

        return products.findAll().stream()
                .filter(ProductSnapshot::isActive)
                .map(product -> {
                    Long id = product.getProductId();
                    long consumed = used.getOrDefault(id, 0L);
                    long age = firstSeen.containsKey(id) ? Duration.between(firstSeen.get(id), now).toDays() : 0;
                    int observed = (int) Math.min(Math.max(age, 7), window);
                    return new ForecastRow(id, product.getSku(), product.getName(), categoryOf(product),
                            product.getSupplierId(), onHand.getOrDefault(id, 0L), consumed, observed,
                            Math.round(consumed * 100.0 / observed) / 100.0,
                            product.getReorderLevel(), product.getReorderQuantity(), product.getCostPrice());
                })
                .sorted(Comparator.comparing(ForecastRow::productName))
                .toList();
    }

    private Map<Long, ProductSnapshot> catalog() {
        return products.findAll().stream()
                .collect(Collectors.toMap(ProductSnapshot::getProductId, Function.identity()));
    }

    private static Instant daysAgo(int days) {
        return Instant.now().minus(Duration.ofDays(days));
    }

    private static String categoryOf(ProductSnapshot product) {
        return product == null || product.getCategoryName() == null ? "Uncategorised" : product.getCategoryName();
    }

    private static BigDecimal value(ProductSnapshot product, long quantity) {
        if (product == null || product.getCostPrice() == null) {
            return BigDecimal.ZERO;
        }
        return product.getCostPrice().multiply(BigDecimal.valueOf(quantity));
    }

    private static long quantity(List<StockItem> items) {
        return items.stream().mapToLong(StockItem::getQuantity).sum();
    }

    private static BigDecimal totalValue(List<StockItem> items, Map<Long, ProductSnapshot> catalog) {
        return items.stream().map(i -> value(catalog.get(i.getProductId()), i.getQuantity()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static long units(List<StockMovement> list, MovementType type) {
        return list.stream().filter(m -> m.getType() == type).mapToLong(m -> Math.abs(m.getQuantity())).sum();
    }
}
