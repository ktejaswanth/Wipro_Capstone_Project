package com.stockpilot.product.dto;

import com.stockpilot.product.domain.Category;
import com.stockpilot.product.domain.Product;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record CategoryRequest(
            @NotBlank @Size(max = 80) String name,
            @Size(max = 250) String description,
            @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Use a colour like #4f46e5") String color) {
    }

    public record CategoryResponse(Long id, String name, String description, String color, long productCount) {

        public static CategoryResponse from(Category c, long productCount) {
            return new CategoryResponse(c.getId(), c.getName(), c.getDescription(), c.getColor(), productCount);
        }
    }

    public record ProductRequest(
            @NotBlank @Size(max = 40)
            @Pattern(regexp = "^[A-Za-z0-9._-]+$", message = "Use letters, numbers, dot, dash or underscore")
            String sku,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 500) String description,
            @NotNull Long categoryId,
            @NotBlank @Size(max = 20) String unit,
            @Size(max = 40) String barcode,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal costPrice,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal sellingPrice,
            @Min(0) @Max(1_000_000) int reorderLevel,
            @Min(1) @Max(1_000_000) int reorderQuantity,
            Long supplierId,
            Boolean active) {
    }

    public record ImportRequest(@NotEmpty @Size(max = 500) List<@Valid ProductRequest> products) {
    }

    public record ImportResult(int created, List<String> skipped) {
    }

    public record ProductResponse(Long id, String sku, String name, String description, Long categoryId,
                                  String categoryName, String categoryColor, String unit, String barcode,
                                  BigDecimal costPrice, BigDecimal sellingPrice, int reorderLevel,
                                  int reorderQuantity, Long supplierId, boolean active, Instant updatedAt) {

        public static ProductResponse from(Product p) {
            return new ProductResponse(p.getId(), p.getSku(), p.getName(), p.getDescription(),
                    p.getCategory().getId(), p.getCategory().getName(), p.getCategory().getColor(), p.getUnit(),
                    p.getBarcode(), p.getCostPrice(), p.getSellingPrice(), p.getReorderLevel(),
                    p.getReorderQuantity(), p.getSupplierId(), p.isActive(), p.getUpdatedAt());
        }
    }
}
