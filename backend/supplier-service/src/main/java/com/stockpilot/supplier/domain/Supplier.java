package com.stockpilot.supplier.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "suppliers")
@Getter
@Setter
@NoArgsConstructor
public class Supplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 100)
    private String contactPerson;

    @Column(nullable = false, length = 150)
    private String email;

    @Column(length = 20)
    private String phone;

    @Column(length = 250)
    private String address;

    @Column(length = 80)
    private String city;

    @Column(length = 20)
    private String taxId;

    @Column(length = 60)
    private String paymentTerms;

    private int leadTimeDays;

    /** Buyer's own score from 1 to 5. */
    private int rating;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SupplierStatus status = SupplierStatus.ACTIVE;

    private int deliveredOrders;

    private int onTimeDeliveries;

    @Column(precision = 14, scale = 2)
    private BigDecimal deliveredValue = BigDecimal.ZERO;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public void recordDelivery(BigDecimal value, boolean onTime) {
        deliveredOrders++;
        if (onTime) {
            onTimeDeliveries++;
        }
        deliveredValue = deliveredValue.add(value);
    }

    /** Percentage of deliveries that arrived by the expected date, or null before the first one. */
    public Integer onTimeRate() {
        return deliveredOrders == 0 ? null : Math.round(100f * onTimeDeliveries / deliveredOrders);
    }
}
