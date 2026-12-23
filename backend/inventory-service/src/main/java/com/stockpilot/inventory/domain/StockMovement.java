package com.stockpilot.inventory.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

/** One line of the stock ledger. Rows are only ever added. */
@Entity
@Table(name = "stock_movements", indexes = {
        @Index(columnList = "product_id"), @Index(columnList = "created_at")})
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String reference;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MovementType type;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "warehouse_id", nullable = false)
    private Long warehouseId;

    /** Positive for stock coming in, negative for stock going out. */
    private int quantity;

    private int balanceAfter;

    @Column(precision = 12, scale = 2)
    private BigDecimal unitCost;

    @Column(length = 250)
    private String reason;

    @Column(length = 100)
    private String performedBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
