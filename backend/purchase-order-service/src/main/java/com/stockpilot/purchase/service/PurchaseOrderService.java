package com.stockpilot.purchase.service;

import com.stockpilot.common.event.GoodsReceivedEvent;
import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.security.Role;
import com.stockpilot.purchase.client.ProductClient;
import com.stockpilot.purchase.client.SupplierClient;
import com.stockpilot.purchase.client.WarehouseClient;
import com.stockpilot.purchase.domain.OrderLine;
import com.stockpilot.purchase.domain.OrderStatus;
import com.stockpilot.purchase.domain.PurchaseOrder;
import com.stockpilot.purchase.dto.OrderDtos.LineRequest;
import com.stockpilot.purchase.dto.OrderDtos.OrderDetail;
import com.stockpilot.purchase.dto.OrderDtos.OrderRequest;
import com.stockpilot.purchase.dto.OrderDtos.OrderSummary;
import com.stockpilot.purchase.dto.OrderDtos.ReceiptLine;
import com.stockpilot.purchase.dto.OrderDtos.ReceiptRequest;
import com.stockpilot.purchase.repository.PurchaseOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PurchaseOrderService {

    private final PurchaseOrderRepository orders;
    private final SupplierClient suppliers;
    private final WarehouseClient warehouses;
    private final ProductClient products;
    private final OrderEvents events;

    @Transactional(readOnly = true)
    public List<OrderSummary> search(OrderStatus status, Long supplierId) {
        return orders.search(status, supplierId).stream().map(OrderSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public OrderDetail get(Long id) {
        return OrderDetail.from(find(id));
    }

    @Transactional
    public OrderDetail create(OrderRequest request, AuthUser user) {
        var supplier = suppliers.get(request.supplierId());
        if (!"ACTIVE".equals(supplier.status())) {
            throw new BusinessException(supplier.name() + " is not an active supplier");
        }
        var warehouse = warehouses.get(request.warehouseId());
        if (!warehouse.active()) {
            throw new BusinessException(warehouse.name() + " is not accepting stock");
        }

        PurchaseOrder order = new PurchaseOrder();
        order.setPoNumber(newNumber());
        order.setSupplierId(supplier.id());
        order.setSupplierName(supplier.name());
        order.setWarehouseId(warehouse.id());
        order.setWarehouseName(warehouse.name());
        order.setExpectedDate(request.expectedDate() != null
                ? request.expectedDate()
                : LocalDate.now().plusDays(supplier.leadTimeDays()));
        order.setNotes(request.notes());
        order.setCreatedById(user.id());
        order.setCreatedByName(user.name());
        addLines(order, request.lines());
        order.record(user.name(), "Order created");
        orders.save(order);
        return OrderDetail.from(order);
    }

    @Transactional
    public OrderDetail submit(Long id, AuthUser user) {
        return move(id, OrderStatus.PENDING_APPROVAL, user, null);
    }

    /** Managers cannot approve their own orders; admins can, to avoid a deadlock in small teams. */
    @Transactional
    public OrderDetail approve(Long id, AuthUser user, String comment) {
        PurchaseOrder order = find(id);
        if (order.getCreatedById().equals(user.id()) && user.role() != Role.ADMIN) {
            throw new BusinessException("Someone else has to approve an order you created");
        }
        order.setApprovedByName(user.name());
        return move(id, OrderStatus.APPROVED, user, comment);
    }

    @Transactional
    public OrderDetail reject(Long id, AuthUser user, String comment) {
        if (comment == null || comment.isBlank()) {
            throw new BusinessException("Give a reason for rejecting the order");
        }
        return move(id, OrderStatus.REJECTED, user, comment);
    }

    @Transactional
    public OrderDetail markOrdered(Long id, AuthUser user) {
        return move(id, OrderStatus.ORDERED, user, "Sent to supplier");
    }

    @Transactional
    public OrderDetail cancel(Long id, AuthUser user, String comment) {
        return move(id, OrderStatus.CANCELLED, user, comment);
    }

    /** Records a full or partial delivery and tells inventory what arrived. */
    @Transactional
    public OrderDetail receive(Long id, ReceiptRequest request, AuthUser user) {
        PurchaseOrder order = find(id);
        if (order.getStatus() != OrderStatus.ORDERED && order.getStatus() != OrderStatus.PARTIALLY_RECEIVED) {
            throw new BusinessException("Goods can only be received against an order sent to the supplier");
        }
        Map<Long, OrderLine> linesById = order.getLines().stream()
                .collect(Collectors.toMap(OrderLine::getId, Function.identity()));

        List<GoodsReceivedEvent.Line> received = new ArrayList<>();
        for (ReceiptLine receipt : request.lines()) {
            OrderLine line = linesById.get(receipt.lineId());
            if (line == null) {
                throw NotFoundException.of("Order line", receipt.lineId());
            }
            if (receipt.quantity() > line.outstanding()) {
                throw new BusinessException("Only " + line.outstanding() + " units of " + line.getProductName()
                        + " are still expected");
            }
            line.setReceivedQuantity(line.getReceivedQuantity() + receipt.quantity());
            received.add(new GoodsReceivedEvent.Line(line.getProductId(), receipt.quantity(), line.getUnitPrice()));
        }

        OrderStatus target = order.isFullyReceived() ? OrderStatus.RECEIVED : OrderStatus.PARTIALLY_RECEIVED;
        order.moveTo(target, user.name(), request.comment());
        events.goodsReceived(order, user.name(), received);
        events.statusChanged(order, user.name());
        return OrderDetail.from(order);
    }

    private OrderDetail move(Long id, OrderStatus target, AuthUser user, String comment) {
        PurchaseOrder order = find(id);
        order.moveTo(target, user.name(), comment);
        events.statusChanged(order, user.name());
        return OrderDetail.from(order);
    }

    private void addLines(PurchaseOrder order, List<LineRequest> lines) {
        List<Long> ids = lines.stream().map(LineRequest::productId).toList();
        if (ids.stream().distinct().count() != ids.size()) {
            throw new BusinessException("Each product can appear only once on an order");
        }
        Map<Long, ProductClient.ProductDto> catalog = products.byIds(ids).stream()
                .collect(Collectors.toMap(ProductClient.ProductDto::id, Function.identity()));
        for (LineRequest line : lines) {
            var product = catalog.get(line.productId());
            if (product == null || !product.active()) {
                throw new BusinessException("Product " + line.productId() + " is not available to order");
            }
            order.addLine(new OrderLine(product.id(), product.sku(), product.name(), line.quantity(),
                    line.unitPrice() != null ? line.unitPrice() : product.costPrice()));
        }
    }

    private PurchaseOrder find(Long id) {
        return orders.findById(id).orElseThrow(() -> NotFoundException.of("Purchase order", id));
    }

    private static String newNumber() {
        return "PO-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE)
                + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();
    }
}
