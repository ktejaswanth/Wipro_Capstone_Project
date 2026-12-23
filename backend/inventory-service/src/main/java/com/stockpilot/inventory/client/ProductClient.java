package com.stockpilot.inventory.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.math.BigDecimal;

@FeignClient(name = "product-service")
public interface ProductClient {

    record ProductDto(Long id, String sku, String name, String categoryName, String unit, int reorderLevel,
                      int reorderQuantity, BigDecimal costPrice, Long supplierId, boolean active) {
    }

    @GetMapping("/api/products/{id}")
    ProductDto get(@PathVariable("id") Long id);
}
