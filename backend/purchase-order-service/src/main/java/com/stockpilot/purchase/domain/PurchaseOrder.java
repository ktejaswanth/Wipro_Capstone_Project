package com.stockpilot.purchase.domain;

import com.stockpilot.common.exception.BusinessException;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "purchase_orders")
@Getter
@Setter
@NoArgsConstructor
public class PurchaseOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String poNumber;

    @Column(nullable = false)
    private Long supplierId;

    private String supplierName;

    @Column(nullable = false)
    private Long warehouseId;

    private String warehouseName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private OrderStatus status = OrderStatus.DRAFT;

    private LocalDate expectedDate;

    @Column(length = 500)
    private String notes;

    @Column(precision = 14, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    private Long createdById;

    private String createdByName;

    private String approvedByName;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Version
    private long version;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderLine> lines = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderHistory> history = new ArrayList<>();

    public void addLine(OrderLine line) {
        line.setOrder(this);
        lines.add(line);
        totalAmount = lines.stream().map(OrderLine::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /** Changes status, refusing illegal moves, and records who did it. */
    public void moveTo(OrderStatus target, String actor, String comment) {
        if (!status.canMoveTo(target)) {
            throw new BusinessException("An order that is " + readable(status) + " cannot be marked "
                    + readable(target));
        }
        status = target;
        record(actor, comment);
    }

    public void record(String actor, String comment) {
        history.add(new OrderHistory(this, status, actor, comment));
    }

    public boolean isFullyReceived() {
        return lines.stream().allMatch(line -> line.outstanding() == 0);
    }

    private static String readable(OrderStatus value) {
        return value.name().toLowerCase().replace('_', ' ');
    }
}
