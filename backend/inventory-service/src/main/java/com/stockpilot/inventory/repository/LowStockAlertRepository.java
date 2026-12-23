package com.stockpilot.inventory.repository;

import com.stockpilot.inventory.domain.AlertStatus;
import com.stockpilot.inventory.domain.LowStockAlert;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LowStockAlertRepository extends JpaRepository<LowStockAlert, Long> {

    Optional<LowStockAlert> findFirstByProductIdAndStatusNot(Long productId, AlertStatus status);

    List<LowStockAlert> findByStatusInOrderByCreatedAtDesc(List<AlertStatus> statuses);

    long countByStatusNot(AlertStatus status);
}
