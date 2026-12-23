package com.stockpilot.warehouse.web;

import com.stockpilot.warehouse.dto.WarehouseDtos.WarehouseRequest;
import com.stockpilot.warehouse.dto.WarehouseDtos.WarehouseResponse;
import com.stockpilot.warehouse.dto.WarehouseDtos.ZoneRequest;
import com.stockpilot.warehouse.service.WarehouseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/warehouses")
@RequiredArgsConstructor
public class WarehouseController {

    private static final String CAN_EDIT = "hasAnyRole('ADMIN', 'MANAGER')";

    private final WarehouseService warehouses;

    @GetMapping
    public List<WarehouseResponse> list() {
        return warehouses.list();
    }

    @GetMapping("/{id}")
    public WarehouseResponse get(@PathVariable Long id) {
        return warehouses.get(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public WarehouseResponse create(@Valid @RequestBody WarehouseRequest request) {
        return warehouses.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_EDIT)
    public WarehouseResponse update(@PathVariable Long id, @Valid @RequestBody WarehouseRequest request) {
        return warehouses.update(id, request);
    }

    @PostMapping("/{id}/zones")
    @PreAuthorize(CAN_EDIT)
    @ResponseStatus(HttpStatus.CREATED)
    public WarehouseResponse addZone(@PathVariable Long id, @Valid @RequestBody ZoneRequest request) {
        return warehouses.addZone(id, request);
    }

    @DeleteMapping("/{id}/zones/{zoneId}")
    @PreAuthorize(CAN_EDIT)
    public WarehouseResponse removeZone(@PathVariable Long id, @PathVariable Long zoneId) {
        return warehouses.removeZone(id, zoneId);
    }
}
