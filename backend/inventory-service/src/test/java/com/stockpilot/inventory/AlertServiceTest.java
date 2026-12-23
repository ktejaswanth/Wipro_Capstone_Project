package com.stockpilot.inventory;

import com.stockpilot.common.event.DomainEvent;
import com.stockpilot.common.event.LowStockEvent;
import com.stockpilot.inventory.domain.AlertStatus;
import com.stockpilot.inventory.domain.LowStockAlert;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.repository.LowStockAlertRepository;
import com.stockpilot.inventory.repository.ProductSnapshotRepository;
import com.stockpilot.inventory.repository.StockItemRepository;
import com.stockpilot.inventory.service.AlertService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AlertServiceTest {

    @Mock
    private LowStockAlertRepository alerts;
    @Mock
    private ProductSnapshotRepository products;
    @Mock
    private StockItemRepository stock;
    @Mock
    private ApplicationEventPublisher publisher;

    @InjectMocks
    private AlertService service;

    @BeforeEach
    void product() {
        ProductSnapshot product = new ProductSnapshot(10L);
        product.setSku("TL-001");
        product.setName("Drill");
        product.setReorderLevel(20);
        product.setReorderQuantity(50);
        when(products.findById(10L)).thenReturn(Optional.of(product));
    }

    @Test
    void reachingTheReorderLevelRaisesAnAlertAndPublishesIt() {
        when(stock.totalForProduct(10L)).thenReturn(20);
        when(alerts.findFirstByProductIdAndStatusNot(10L, AlertStatus.RESOLVED)).thenReturn(Optional.empty());

        service.evaluate(10L);

        ArgumentCaptor<LowStockAlert> saved = ArgumentCaptor.forClass(LowStockAlert.class);
        verify(alerts).save(saved.capture());
        assertThat(saved.getValue().getSuggestedQuantity()).isEqualTo(50);
        ArgumentCaptor<DomainEvent> event = ArgumentCaptor.forClass(DomainEvent.class);
        verify(publisher).publishEvent(event.capture());
        assertThat(event.getValue().payload()).isInstanceOf(LowStockEvent.class);
    }

    @Test
    void replenishingResolvesTheOpenAlert() {
        LowStockAlert open = new LowStockAlert();
        when(stock.totalForProduct(10L)).thenReturn(80);
        when(alerts.findFirstByProductIdAndStatusNot(10L, AlertStatus.RESOLVED)).thenReturn(Optional.of(open));

        service.evaluate(10L);

        assertThat(open.getStatus()).isEqualTo(AlertStatus.RESOLVED);
        assertThat(open.getResolvedAt()).isNotNull();
        verifyNoInteractions(publisher);
    }

    @Test
    void anExistingAlertIsNotRaisedAgain() {
        LowStockAlert open = new LowStockAlert();
        when(stock.totalForProduct(10L)).thenReturn(5);
        when(alerts.findFirstByProductIdAndStatusNot(10L, AlertStatus.RESOLVED)).thenReturn(Optional.of(open));

        service.evaluate(10L);

        assertThat(open.getCurrentQuantity()).isEqualTo(5);
        verifyNoInteractions(publisher);
        verify(alerts, org.mockito.Mockito.never()).save(any());
    }
}
