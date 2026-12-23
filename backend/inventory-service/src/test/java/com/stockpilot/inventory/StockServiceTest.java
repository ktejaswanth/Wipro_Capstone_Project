package com.stockpilot.inventory;

import com.stockpilot.common.event.GoodsReceivedEvent;
import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.security.Role;
import com.stockpilot.inventory.client.WarehouseClient;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.domain.StockItem;
import com.stockpilot.inventory.domain.StockMovement;
import com.stockpilot.inventory.dto.InventoryDtos.MovementRequest;
import com.stockpilot.inventory.dto.InventoryDtos.TransferRequest;
import com.stockpilot.inventory.repository.ProcessedEventRepository;
import com.stockpilot.inventory.repository.ProductSnapshotRepository;
import com.stockpilot.inventory.repository.StockItemRepository;
import com.stockpilot.inventory.repository.StockMovementRepository;
import com.stockpilot.inventory.service.AlertService;
import com.stockpilot.inventory.service.CatalogService;
import com.stockpilot.inventory.service.StockLedger;
import com.stockpilot.inventory.service.StockService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StockServiceTest {

    private final AuthUser user = new AuthUser(1L, "e@example.com", "Esha", Role.EMPLOYEE);

    @Mock
    private StockItemRepository stock;
    @Mock
    private StockMovementRepository movements;
    @Mock
    private ProductSnapshotRepository products;
    @Mock
    private ProcessedEventRepository processedEvents;
    @Mock
    private CatalogService catalog;
    @Mock
    private AlertService alerts;
    @Mock
    private WarehouseClient warehouses;

    private StockService service;

    @BeforeEach
    void setUp() {
        service = new StockService(new StockLedger(stock, movements), catalog, alerts, stock, movements,
                products, processedEvents, warehouses);
        lenient().when(catalog.require(10L)).thenReturn(new ProductSnapshot(10L));
    }

    private StockItem onHand(long warehouseId, int quantity) {
        StockItem item = new StockItem(10L, warehouseId);
        item.setQuantity(quantity);
        when(stock.findByProductIdAndWarehouseId(10L, warehouseId)).thenReturn(Optional.of(item));
        return item;
    }

    @Test
    void cannotSendOutMoreThanIsOnHand() {
        onHand(1L, 5);

        assertThatThrownBy(() -> service.outward(new MovementRequest(10L, 1L, 6, "Sale", null, null), user))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("5");
        verify(movements, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void transferMovesStockAndWritesBothLedgerLines() {
        StockItem source = onHand(1L, 20);
        StockItem target = onHand(2L, 3);
        when(warehouses.get(2L)).thenReturn(new WarehouseClient.WarehouseDto(2L, "North", 100, true));

        service.transfer(new TransferRequest(10L, 1L, 2L, 8, "Rebalance"), user);

        assertThat(source.getQuantity()).isEqualTo(12);
        assertThat(target.getQuantity()).isEqualTo(11);
        ArgumentCaptor<StockMovement> lines = ArgumentCaptor.forClass(StockMovement.class);
        verify(movements, times(2)).save(lines.capture());
        assertThat(lines.getAllValues()).extracting(StockMovement::getQuantity).containsExactly(-8, 8);
        assertThat(lines.getAllValues()).extracting(StockMovement::getReference).containsOnly(
                lines.getAllValues().get(0).getReference());
    }

    @Test
    void refusesStockThatWouldOverfillTheWarehouse() {
        when(warehouses.get(1L)).thenReturn(new WarehouseClient.WarehouseDto(1L, "Central", 100, true));
        when(stock.totalForWarehouse(1L)).thenReturn(95);

        assertThatThrownBy(() -> service.inward(new MovementRequest(10L, 1L, 6, null, null, null), user))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("only 5");
    }

    @Test
    void aGoodsReceiptIsBookedOnlyOnce() {
        when(processedEvents.existsById("evt-1")).thenReturn(true);

        service.receiveGoods(new GoodsReceivedEvent("evt-1", 1L, "PO-1", 1L, "Asha",
                List.of(new GoodsReceivedEvent.Line(10L, 5, null))));

        verifyNoInteractions(movements, alerts);
    }
}
