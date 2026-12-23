package com.stockpilot.purchase.domain;

import java.util.Set;

/** The lifecycle of a purchase order and the moves allowed from each step. */
public enum OrderStatus {
    DRAFT,
    PENDING_APPROVAL,
    APPROVED,
    REJECTED,
    ORDERED,
    PARTIALLY_RECEIVED,
    RECEIVED,
    CANCELLED;

    public Set<OrderStatus> next() {
        return switch (this) {
            case DRAFT -> Set.of(PENDING_APPROVAL, CANCELLED);
            case PENDING_APPROVAL -> Set.of(APPROVED, REJECTED, CANCELLED);
            case APPROVED -> Set.of(ORDERED, CANCELLED);
            case ORDERED -> Set.of(PARTIALLY_RECEIVED, RECEIVED, CANCELLED);
            case PARTIALLY_RECEIVED -> Set.of(PARTIALLY_RECEIVED, RECEIVED);
            case REJECTED, RECEIVED, CANCELLED -> Set.of();
        };
    }

    public boolean canMoveTo(OrderStatus target) {
        return next().contains(target);
    }
}
