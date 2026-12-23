package com.stockpilot.supplier.service;

import com.stockpilot.common.event.PurchaseOrderEvent;
import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.supplier.domain.ProcessedEvent;
import com.stockpilot.supplier.domain.Supplier;
import com.stockpilot.supplier.domain.SupplierStatus;
import com.stockpilot.supplier.dto.SupplierDtos.SupplierRequest;
import com.stockpilot.supplier.dto.SupplierDtos.SupplierResponse;
import com.stockpilot.supplier.repository.ProcessedEventRepository;
import com.stockpilot.supplier.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SupplierService {

    private final SupplierRepository suppliers;
    private final ProcessedEventRepository processedEvents;

    @Transactional(readOnly = true)
    public List<SupplierResponse> search(String search) {
        return suppliers.search(search == null ? "" : search.trim()).stream()
                .map(SupplierResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public SupplierResponse get(Long id) {
        return SupplierResponse.from(find(id));
    }

    @Transactional
    public SupplierResponse create(SupplierRequest request) {
        if (suppliers.existsByCodeIgnoreCase(request.code().trim())) {
            throw new ConflictException("Supplier code " + request.code() + " is already in use");
        }
        return SupplierResponse.from(suppliers.save(apply(new Supplier(), request)));
    }

    @Transactional
    public SupplierResponse update(Long id, SupplierRequest request) {
        if (suppliers.existsByCodeIgnoreCaseAndIdNot(request.code().trim(), id)) {
            throw new ConflictException("Supplier code " + request.code() + " is already in use");
        }
        return SupplierResponse.from(apply(find(id), request));
    }

    @Transactional
    public void delete(Long id) {
        Supplier supplier = find(id);
        if (supplier.getDeliveredOrders() > 0) {
            throw new BusinessException("This supplier has delivery history. Mark it inactive instead");
        }
        suppliers.delete(supplier);
    }

    /** Updates the delivery scorecard when an order has fully arrived. */
    @Transactional
    public void recordDelivery(PurchaseOrderEvent event) {
        if (!"RECEIVED".equals(event.status()) || processedEvents.existsById(event.eventId())) {
            return;
        }
        suppliers.findById(event.supplierId()).ifPresent(supplier -> {
            boolean onTime = event.expectedDate() == null || !event.occurredOn().isAfter(event.expectedDate());
            supplier.recordDelivery(event.totalAmount(), onTime);
        });
        processedEvents.save(new ProcessedEvent(event.eventId()));
    }

    private Supplier find(Long id) {
        return suppliers.findById(id).orElseThrow(() -> NotFoundException.of("Supplier", id));
    }

    private Supplier apply(Supplier supplier, SupplierRequest request) {
        supplier.setCode(request.code().trim().toUpperCase());
        supplier.setName(request.name().trim());
        supplier.setContactPerson(request.contactPerson());
        supplier.setEmail(request.email().trim());
        supplier.setPhone(request.phone());
        supplier.setAddress(request.address());
        supplier.setCity(request.city());
        supplier.setTaxId(request.taxId());
        supplier.setPaymentTerms(request.paymentTerms());
        supplier.setLeadTimeDays(request.leadTimeDays());
        supplier.setRating(request.rating());
        supplier.setStatus(request.status() == null ? SupplierStatus.ACTIVE : request.status());
        return supplier;
    }
}
