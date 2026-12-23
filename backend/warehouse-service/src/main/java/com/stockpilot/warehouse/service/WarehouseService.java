package com.stockpilot.warehouse.service;

import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.warehouse.domain.Warehouse;
import com.stockpilot.warehouse.domain.Zone;
import com.stockpilot.warehouse.dto.WarehouseDtos.WarehouseRequest;
import com.stockpilot.warehouse.dto.WarehouseDtos.WarehouseResponse;
import com.stockpilot.warehouse.dto.WarehouseDtos.ZoneRequest;
import com.stockpilot.warehouse.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WarehouseService {

    private final WarehouseRepository warehouses;

    @Transactional(readOnly = true)
    public List<WarehouseResponse> list() {
        return warehouses.findAllByOrderByName().stream().map(WarehouseResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public WarehouseResponse get(Long id) {
        return WarehouseResponse.from(find(id));
    }

    @Transactional
    public WarehouseResponse create(WarehouseRequest request) {
        if (warehouses.existsByCodeIgnoreCase(request.code().trim())) {
            throw new ConflictException("Warehouse code " + request.code() + " is already in use");
        }
        return WarehouseResponse.from(warehouses.save(apply(new Warehouse(), request)));
    }

    @Transactional
    public WarehouseResponse update(Long id, WarehouseRequest request) {
        if (warehouses.existsByCodeIgnoreCaseAndIdNot(request.code().trim(), id)) {
            throw new ConflictException("Warehouse code " + request.code() + " is already in use");
        }
        Warehouse warehouse = find(id);
        if (request.capacity() < zoneCapacity(warehouse)) {
            throw new BusinessException("Capacity cannot be lower than the combined capacity of its zones");
        }
        return WarehouseResponse.from(apply(warehouse, request));
    }

    @Transactional
    public WarehouseResponse addZone(Long warehouseId, ZoneRequest request) {
        Warehouse warehouse = find(warehouseId);
        String code = request.code().trim().toUpperCase();
        if (warehouse.getZones().stream().anyMatch(z -> z.getCode().equals(code))) {
            throw new ConflictException("Zone code " + code + " already exists in this warehouse");
        }
        int remaining = warehouse.getCapacity() - zoneCapacity(warehouse);
        if (request.capacity() > remaining) {
            throw new BusinessException("Only " + remaining + " units of capacity are unassigned");
        }
        Zone zone = new Zone();
        zone.setWarehouse(warehouse);
        zone.setCode(code);
        zone.setName(request.name().trim());
        zone.setType(request.type());
        zone.setCapacity(request.capacity());
        warehouse.getZones().add(zone);
        warehouses.flush();
        return WarehouseResponse.from(warehouse);
    }

    @Transactional
    public WarehouseResponse removeZone(Long warehouseId, Long zoneId) {
        Warehouse warehouse = find(warehouseId);
        if (!warehouse.getZones().removeIf(z -> z.getId().equals(zoneId))) {
            throw NotFoundException.of("Zone", zoneId);
        }
        return WarehouseResponse.from(warehouse);
    }

    private Warehouse find(Long id) {
        return warehouses.findById(id).orElseThrow(() -> NotFoundException.of("Warehouse", id));
    }

    private int zoneCapacity(Warehouse warehouse) {
        return warehouse.getZones().stream().mapToInt(Zone::getCapacity).sum();
    }

    private Warehouse apply(Warehouse warehouse, WarehouseRequest request) {
        warehouse.setCode(request.code().trim().toUpperCase());
        warehouse.setName(request.name().trim());
        warehouse.setCity(request.city().trim());
        warehouse.setAddress(request.address());
        warehouse.setManagerName(request.managerName());
        warehouse.setCapacity(request.capacity());
        warehouse.setActive(request.active() == null || request.active());
        return warehouse;
    }
}
