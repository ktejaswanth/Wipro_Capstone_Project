package com.stockpilot.supplier.repository;

import com.stockpilot.supplier.domain.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    @Query("""
            select s from Supplier s
            where :search = ''
               or lower(s.name) like lower(concat('%', :search, '%'))
               or lower(s.code) like lower(concat('%', :search, '%'))
               or lower(coalesce(s.city, '')) like lower(concat('%', :search, '%'))
            order by s.name
            """)
    List<Supplier> search(@Param("search") String search);
}
