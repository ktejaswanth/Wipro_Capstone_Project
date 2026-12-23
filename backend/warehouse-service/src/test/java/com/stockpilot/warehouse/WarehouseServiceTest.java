package com.stockpilot.warehouse;

import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.warehouse.domain.Warehouse;
import com.stockpilot.warehouse.domain.ZoneType;
import com.stockpilot.warehouse.dto.WarehouseDtos.ZoneRequest;
import com.stockpilot.warehouse.repository.WarehouseRepository;
import com.stockpilot.warehouse.service.WarehouseService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WarehouseServiceTest {

    @Mock
    private WarehouseRepository warehouses;

    @InjectMocks
    private WarehouseService service;

    @Test
    void zonesCannotExceedTheWarehouseCapacity() {
        Warehouse warehouse = new Warehouse();
        warehouse.setCapacity(100);
        when(warehouses.findById(1L)).thenReturn(Optional.of(warehouse));

        assertThatThrownBy(() -> service.addZone(1L, new ZoneRequest("A1", "Aisle 1", ZoneType.STORAGE, 101)))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("100");
    }
}
