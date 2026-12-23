package com.stockpilot.purchase;

import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.security.Role;
import com.stockpilot.purchase.client.ProductClient;
import com.stockpilot.purchase.client.SupplierClient;
import com.stockpilot.purchase.client.WarehouseClient;
import com.stockpilot.purchase.domain.OrderLine;
import com.stockpilot.purchase.domain.OrderStatus;
import com.stockpilot.purchase.domain.PurchaseOrder;
import com.stockpilot.purchase.dto.OrderDtos.ReceiptLine;
import com.stockpilot.purchase.dto.OrderDtos.ReceiptRequest;
import com.stockpilot.purchase.repository.PurchaseOrderRepository;
import com.stockpilot.purchase.service.OrderEvents;
import com.stockpilot.purchase.service.PurchaseOrderService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PurchaseOrderServiceTest {

    private final AuthUser manager = new AuthUser(2L, "m@example.com", "Manoj", Role.MANAGER);

    @Mock
    private PurchaseOrderRepository orders;
    @Mock
    private SupplierClient suppliers;
    @Mock
    private WarehouseClient warehouses;
    @Mock
    private ProductClient products;
    @Mock
    private OrderEvents events;

    @InjectMocks
    private PurchaseOrderService service;

    private PurchaseOrder order(OrderStatus status, Long createdBy) {
        PurchaseOrder order = new PurchaseOrder();
        order.setStatus(status);
        order.setCreatedById(createdBy);
        OrderLine line = new OrderLine(10L, "TL-001", "Drill", 10, new BigDecimal("5.00"));
        line.setId(100L);
        order.addLine(line);
        when(orders.findById(1L)).thenReturn(Optional.of(order));
        return order;
    }

    @Test
    void managersCannotApproveTheirOwnOrder() {
        order(OrderStatus.PENDING_APPROVAL, manager.id());

        assertThatThrownBy(() -> service.approve(1L, manager, null)).isInstanceOf(BusinessException.class);
    }

    @Test
    void aDraftCannotSkipStraightToApproved() {
        order(OrderStatus.DRAFT, 9L);

        assertThatThrownBy(() -> service.approve(1L, manager, null))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("draft");
    }

    @Test
    void partialDeliveriesKeepTheOrderOpenUntilEverythingArrives() {
        PurchaseOrder order = order(OrderStatus.ORDERED, 9L);

        service.receive(1L, new ReceiptRequest(List.of(new ReceiptLine(100L, 4)), null), manager);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PARTIALLY_RECEIVED);

        service.receive(1L, new ReceiptRequest(List.of(new ReceiptLine(100L, 6)), null), manager);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.RECEIVED);
        verify(events, org.mockito.Mockito.times(2)).goodsReceived(eq(order), any(), anyList());
    }

    @Test
    void cannotReceiveMoreThanWasOrdered() {
        order(OrderStatus.ORDERED, 9L);

        assertThatThrownBy(() -> service.receive(1L,
                new ReceiptRequest(List.of(new ReceiptLine(100L, 11)), null), manager))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("10 units");
    }
}
