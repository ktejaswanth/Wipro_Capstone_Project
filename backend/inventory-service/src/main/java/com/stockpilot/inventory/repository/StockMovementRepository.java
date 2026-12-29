package com.stockpilot.inventory.repository;

import com.stockpilot.inventory.domain.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface StockMovementRepository
        extends JpaRepository<StockMovement, Long>, JpaSpecificationExecutor<StockMovement> {

    boolean existsByProductId(Long productId);

    List<StockMovement> findByCreatedAtAfter(Instant since);

    /** When each product first appeared in the ledger. */
    @Query("select m.productId as productId, min(m.createdAt) as firstAt from StockMovement m group by m.productId")
    List<FirstMovement> firstMovements();

    interface FirstMovement {
        Long getProductId();

        Instant getFirstAt();
    }
}
