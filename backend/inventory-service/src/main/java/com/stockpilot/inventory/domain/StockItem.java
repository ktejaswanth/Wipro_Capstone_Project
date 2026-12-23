package com.stockpilot.inventory.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Quantity of one product in one warehouse. */
@Entity
@Table(name = "stock_items", uniqueConstraints = @UniqueConstraint(columnNames = {"product_id", "warehouse_id"}))
@Getter
@Setter
@NoArgsConstructor
public class StockItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "warehouse_id", nullable = false)
    private Long warehouseId;

    private int quantity;

    @Column(length = 30)
    private String binLocation;

    private Instant updatedAt = Instant.now();

    /** Guards against two users changing the same quantity at once. */
    @Version
    private long version;

    public StockItem(Long productId, Long warehouseId) {
        this.productId = productId;
        this.warehouseId = warehouseId;
    }
}
