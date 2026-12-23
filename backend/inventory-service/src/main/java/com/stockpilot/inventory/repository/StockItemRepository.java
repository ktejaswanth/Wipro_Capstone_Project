package com.stockpilot.inventory.repository;

import com.stockpilot.inventory.domain.StockItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StockItemRepository extends JpaRepository<StockItem, Long> {

    Optional<StockItem> findByProductIdAndWarehouseId(Long productId, Long warehouseId);

    List<StockItem> findByWarehouseId(Long warehouseId);

    @Query("select coalesce(sum(s.quantity), 0) from StockItem s where s.productId = :productId")
    int totalForProduct(@Param("productId") Long productId);

    @Query("select coalesce(sum(s.quantity), 0) from StockItem s where s.warehouseId = :warehouseId")
    int totalForWarehouse(@Param("warehouseId") Long warehouseId);
}
