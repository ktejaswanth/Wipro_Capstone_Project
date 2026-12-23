package com.stockpilot.purchase.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "supplier-service")
public interface SupplierClient {

    record SupplierDto(Long id, String name, String status, int leadTimeDays) {
    }

    @GetMapping("/api/suppliers/{id}")
    SupplierDto get(@PathVariable("id") Long id);
}
