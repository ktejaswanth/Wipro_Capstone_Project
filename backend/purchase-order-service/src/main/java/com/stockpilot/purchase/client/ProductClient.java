package com.stockpilot.purchase.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.math.BigDecimal;
import java.util.List;

@FeignClient(name = "product-service")
public interface ProductClient {

    record ProductDto(Long id, String sku, String name, BigDecimal costPrice, boolean active) {
    }

    @GetMapping("/api/products/batch")
    List<ProductDto> byIds(@RequestParam("ids") List<Long> ids);
}
