package com.stockpilot.inventory.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "warehouse-service")
public interface WarehouseClient {

    record WarehouseDto(Long id, String name, int capacity, boolean active) {
    }

    @GetMapping("/api/warehouses/{id}")
    WarehouseDto get(@PathVariable("id") Long id);
}
