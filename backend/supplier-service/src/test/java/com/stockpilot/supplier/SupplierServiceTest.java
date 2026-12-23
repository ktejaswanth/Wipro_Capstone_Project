package com.stockpilot.supplier;

import com.stockpilot.common.event.PurchaseOrderEvent;
import com.stockpilot.supplier.domain.Supplier;
import com.stockpilot.supplier.repository.ProcessedEventRepository;
import com.stockpilot.supplier.repository.SupplierRepository;
import com.stockpilot.supplier.service.SupplierService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SupplierServiceTest {

    @Mock
    private SupplierRepository suppliers;
    @Mock
    private ProcessedEventRepository processedEvents;

    @InjectMocks
    private SupplierService service;

    private PurchaseOrderEvent received(String eventId, LocalDate expected, LocalDate actual) {
        return new PurchaseOrderEvent(eventId, 1L, "PO-1", "RECEIVED", 5L, "Acme", new BigDecimal("500.00"),
                expected, actual, 1L, "Asha");
    }

    @Test
    void aLateDeliveryLowersTheOnTimeRate() {
        Supplier supplier = new Supplier();
        when(suppliers.findById(5L)).thenReturn(Optional.of(supplier));
        LocalDate due = LocalDate.of(2026, 1, 10);

        service.recordDelivery(received("e1", due, due));
        service.recordDelivery(received("e2", due, due.plusDays(3)));

        assertThat(supplier.getDeliveredOrders()).isEqualTo(2);
        assertThat(supplier.onTimeRate()).isEqualTo(50);
        assertThat(supplier.getDeliveredValue()).isEqualByComparingTo("1000.00");
    }

    @Test
    void aRedeliveredMessageIsIgnored() {
        when(processedEvents.existsById("e1")).thenReturn(true);

        service.recordDelivery(received("e1", LocalDate.now(), LocalDate.now()));

        verifyNoInteractions(suppliers);
    }
}
