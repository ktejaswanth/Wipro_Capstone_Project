package com.stockpilot.inventory.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/** Local copy of the product fields inventory needs, fed by product events. */
@Entity
@Table(name = "product_snapshots")
@Getter
@Setter
@NoArgsConstructor
public class ProductSnapshot {

    @Id
    private Long productId;

    @Column(nullable = false, length = 40)
    private String sku;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 80)
    private String categoryName;

    @Column(length = 20)
    private String unit;

    private int reorderLevel;

    private int reorderQuantity;

    @Column(precision = 12, scale = 2)
    private BigDecimal costPrice;

    private Long supplierId;

    private boolean active = true;

    public ProductSnapshot(Long productId) {
        this.productId = productId;
    }
}
