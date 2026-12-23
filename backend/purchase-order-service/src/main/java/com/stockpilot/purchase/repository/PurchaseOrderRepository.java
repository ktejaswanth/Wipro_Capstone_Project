package com.stockpilot.purchase.repository;

import com.stockpilot.purchase.domain.OrderStatus;
import com.stockpilot.purchase.domain.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @Query("""
            select o from PurchaseOrder o
            where (:status is null or o.status = :status)
              and (:supplierId is null or o.supplierId = :supplierId)
            order by o.createdAt desc
            """)
    List<PurchaseOrder> search(@Param("status") OrderStatus status, @Param("supplierId") Long supplierId);
}
