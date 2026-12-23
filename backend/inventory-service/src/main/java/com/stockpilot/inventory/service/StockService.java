package com.stockpilot.inventory.service;

import com.stockpilot.common.event.GoodsReceivedEvent;
import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.security.Role;
import com.stockpilot.common.web.PageResponse;
import com.stockpilot.inventory.client.WarehouseClient;
import com.stockpilot.inventory.domain.MovementType;
import com.stockpilot.inventory.domain.ProcessedEvent;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.domain.StockItem;
import com.stockpilot.inventory.domain.StockMovement;
import com.stockpilot.inventory.dto.InventoryDtos.AdjustmentRequest;
import com.stockpilot.inventory.dto.InventoryDtos.MovementRequest;
import com.stockpilot.inventory.dto.InventoryDtos.MovementResponse;
import com.stockpilot.inventory.dto.InventoryDtos.StockResponse;
import com.stockpilot.inventory.dto.InventoryDtos.TransferRequest;
import com.stockpilot.inventory.repository.ProcessedEventRepository;
import com.stockpilot.inventory.repository.ProductSnapshotRepository;
import com.stockpilot.inventory.repository.StockItemRepository;
import com.stockpilot.inventory.repository.StockMovementRepository;
import com.stockpilot.inventory.service.StockLedger.Entry;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StockService {

    private static final Duration MAX_BACKDATE = Duration.ofDays(120);

    private final StockLedger ledger;
    private final CatalogService catalog;
    private final AlertService alerts;
    private final StockItemRepository stock;
    private final StockMovementRepository movements;
    private final ProductSnapshotRepository products;
    private final ProcessedEventRepository processedEvents;
    private final WarehouseClient warehouses;

    @Transactional
    public StockResponse inward(MovementRequest request, AuthUser user) {
        checkDate(request.occurredAt(), user);
        ProductSnapshot product = catalog.require(request.productId());
        checkCapacity(request.warehouseId(), request.quantity());

        StockItem item = ledger.post(new Entry(request.productId(), request.warehouseId(), request.quantity(),
                MovementType.INWARD, StockLedger.newReference("IN"), request.reason(), user.name(),
                product.getCostPrice(), request.occurredAt()));
        if (request.binLocation() != null && !request.binLocation().isBlank()) {
            item.setBinLocation(request.binLocation().trim().toUpperCase());
        }
        alerts.evaluate(request.productId());
        return toResponse(item, product);
    }

    @Transactional
    public StockResponse outward(MovementRequest request, AuthUser user) {
        checkDate(request.occurredAt(), user);
        ProductSnapshot product = catalog.require(request.productId());
        StockItem item = ledger.post(new Entry(request.productId(), request.warehouseId(), -request.quantity(),
                MovementType.OUTWARD, StockLedger.newReference("OUT"), request.reason(), user.name(),
                product.getCostPrice(), request.occurredAt()));
        alerts.evaluate(request.productId());
        return toResponse(item, product);
    }

    /** Both halves share one reference and one transaction: they succeed or fail together. */
    @Transactional
    public StockResponse transfer(TransferRequest request, AuthUser user) {
        if (request.fromWarehouseId().equals(request.toWarehouseId())) {
            throw new BusinessException("Choose two different warehouses");
        }
        ProductSnapshot product = catalog.require(request.productId());
        checkCapacity(request.toWarehouseId(), request.quantity());
        String reference = StockLedger.newReference("TRF");

        ledger.post(new Entry(request.productId(), request.fromWarehouseId(), -request.quantity(),
                MovementType.TRANSFER_OUT, reference, request.reason(), user.name(), product.getCostPrice(), null));
        StockItem destination = ledger.post(new Entry(request.productId(), request.toWarehouseId(),
                request.quantity(), MovementType.TRANSFER_IN, reference, request.reason(), user.name(),
                product.getCostPrice(), null));
        return toResponse(destination, product);
    }

    @Transactional
    public StockResponse adjust(AdjustmentRequest request, AuthUser user) {
        ProductSnapshot product = catalog.require(request.productId());
        int current = stock.findByProductIdAndWarehouseId(request.productId(), request.warehouseId())
                .map(StockItem::getQuantity)
                .orElse(0);
        int delta = request.countedQuantity() - current;
        if (delta == 0) {
            throw new BusinessException("The counted quantity matches the system quantity");
        }
        StockItem item = ledger.post(new Entry(request.productId(), request.warehouseId(), delta,
                MovementType.ADJUSTMENT, StockLedger.newReference("ADJ"), request.reason(), user.name(),
                product.getCostPrice(), null));
        alerts.evaluate(request.productId());
        return toResponse(item, product);
    }

    /** Books a delivery announced by the purchase order service. */
    @Transactional
    public void receiveGoods(GoodsReceivedEvent event) {
        if (processedEvents.existsById(event.eventId())) {
            return;
        }
        for (GoodsReceivedEvent.Line line : event.lines()) {
            ledger.post(new Entry(line.productId(), event.warehouseId(), line.quantity(), MovementType.INWARD,
                    event.poNumber(), "Purchase order receipt", event.receivedBy(), line.unitCost(), null));
            alerts.evaluate(line.productId());
        }
        processedEvents.save(new ProcessedEvent(event.eventId()));
    }

    @Transactional(readOnly = true)
    public List<StockResponse> search(Long warehouseId, String search, boolean lowOnly) {
        Map<Long, ProductSnapshot> catalogById = productsById();
        List<StockItem> all = stock.findAll();
        Map<Long, Integer> totals = all.stream().collect(
                Collectors.groupingBy(StockItem::getProductId, Collectors.summingInt(StockItem::getQuantity)));
        String term = search == null ? "" : search.trim().toLowerCase();

        return all.stream()
                .filter(item -> warehouseId == null || item.getWarehouseId().equals(warehouseId))
                .map(item -> StockResponse.of(item, catalogById.get(item.getProductId()),
                        totals.get(item.getProductId())))
                .filter(row -> term.isEmpty() || row.productName().toLowerCase().contains(term)
                        || row.sku().toLowerCase().contains(term))
                .filter(row -> !lowOnly || row.low())
                .sorted(Comparator.comparing(StockResponse::productName))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<MovementResponse> movements(Long productId, Long warehouseId, MovementType type,
                                                    int page, int size) {
        Specification<StockMovement> filter = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (productId != null) {
                predicates.add(builder.equal(root.get("productId"), productId));
            }
            if (warehouseId != null) {
                predicates.add(builder.equal(root.get("warehouseId"), warehouseId));
            }
            if (type != null) {
                predicates.add(builder.equal(root.get("type"), type));
            }
            return builder.and(predicates.toArray(Predicate[]::new));
        };
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 500),
                Sort.by(Sort.Direction.DESC, "createdAt", "id"));
        Map<Long, ProductSnapshot> catalogById = productsById();
        return PageResponse.of(movements.findAll(filter, pageable),
                movement -> MovementResponse.of(movement, catalogById.get(movement.getProductId())));
    }

    private Map<Long, ProductSnapshot> productsById() {
        return products.findAll().stream()
                .collect(Collectors.toMap(ProductSnapshot::getProductId, Function.identity()));
    }

    private StockResponse toResponse(StockItem item, ProductSnapshot product) {
        return StockResponse.of(item, product, stock.totalForProduct(item.getProductId()));
    }

    private void checkCapacity(Long warehouseId, int incoming) {
        var warehouse = warehouses.get(warehouseId);
        if (!warehouse.active()) {
            throw new BusinessException(warehouse.name() + " is not accepting stock");
        }
        int free = warehouse.capacity() - stock.totalForWarehouse(warehouseId);
        if (incoming > free) {
            throw new BusinessException(warehouse.name() + " has room for only " + Math.max(free, 0) + " units");
        }
    }

    private void checkDate(Instant occurredAt, AuthUser user) {
        if (occurredAt == null) {
            return;
        }
        if (user.role() == Role.EMPLOYEE) {
            throw new AccessDeniedException("Only managers can back date a movement");
        }
        if (occurredAt.isBefore(Instant.now().minus(MAX_BACKDATE))) {
            throw new BusinessException("Movements cannot be dated more than 120 days back");
        }
    }
}
