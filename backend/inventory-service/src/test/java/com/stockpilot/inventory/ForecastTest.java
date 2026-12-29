package com.stockpilot.inventory;

import com.stockpilot.inventory.domain.MovementType;
import com.stockpilot.inventory.domain.ProductSnapshot;
import com.stockpilot.inventory.domain.StockItem;
import com.stockpilot.inventory.domain.StockMovement;
import com.stockpilot.inventory.dto.ReportDtos.ForecastRow;
import com.stockpilot.inventory.repository.LowStockAlertRepository;
import com.stockpilot.inventory.repository.ProductSnapshotRepository;
import com.stockpilot.inventory.repository.StockItemRepository;
import com.stockpilot.inventory.repository.StockMovementRepository;
import com.stockpilot.inventory.service.ReportService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ForecastTest {

    @Mock
    private StockItemRepository stock;
    @Mock
    private StockMovementRepository movements;
    @Mock
    private ProductSnapshotRepository products;
    @Mock
    private LowStockAlertRepository alerts;
    @InjectMocks
    private ReportService reports;

    @Test
    void averagesUseOverTheWindowForAnEstablishedProduct() {
        history(90, outward(1L, 45), outward(1L, 15));
        when(products.findAll()).thenReturn(List.of(product(1L, true)));
        when(stock.findAll()).thenReturn(List.of(item(1L, 40), item(1L, 10)));

        ForecastRow row = reports.forecast(30).get(0);

        assertThat(row.onHand()).isEqualTo(50);
        assertThat(row.unitsUsed()).isEqualTo(60);
        assertThat(row.observedDays()).isEqualTo(30);
        assertThat(row.dailyUsage()).isEqualTo(2.0);
    }

    @Test
    void averagesANewProductOverAtLeastSevenDays() {
        history(1, outward(1L, 70));
        when(products.findAll()).thenReturn(List.of(product(1L, true)));
        when(stock.findAll()).thenReturn(List.of());

        ForecastRow row = reports.forecast(30).get(0);

        assertThat(row.observedDays()).isEqualTo(7);
        assertThat(row.dailyUsage()).isEqualTo(10.0);
    }

    @Test
    void leavesOutRetiredProducts() {
        history(90);
        when(products.findAll()).thenReturn(List.of(product(1L, false)));
        when(stock.findAll()).thenReturn(List.of());

        assertThat(reports.forecast(30)).isEmpty();
    }

    private void history(int firstSeenDaysAgo, StockMovement... recent) {
        StockMovementRepository.FirstMovement first = mock(StockMovementRepository.FirstMovement.class);
        when(first.getProductId()).thenReturn(1L);
        when(first.getFirstAt()).thenReturn(Instant.now().minus(Duration.ofDays(firstSeenDaysAgo)));
        when(movements.firstMovements()).thenReturn(List.of(first));
        when(movements.findByCreatedAtAfter(any())).thenReturn(List.of(recent));
    }

    private static StockMovement outward(Long productId, int units) {
        return StockMovement.builder().productId(productId).type(MovementType.OUTWARD).quantity(-units)
                .createdAt(Instant.now()).build();
    }

    private static ProductSnapshot product(Long id, boolean active) {
        ProductSnapshot product = new ProductSnapshot(id);
        product.setSku("SKU-" + id);
        product.setName("Product " + id);
        product.setActive(active);
        return product;
    }

    private static StockItem item(Long productId, int quantity) {
        StockItem item = new StockItem(productId, 1L);
        item.setQuantity(quantity);
        return item;
    }
}
