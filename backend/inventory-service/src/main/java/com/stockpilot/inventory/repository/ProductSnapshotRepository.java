package com.stockpilot.inventory.repository;

import com.stockpilot.inventory.domain.ProductSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductSnapshotRepository extends JpaRepository<ProductSnapshot, Long> {
}
