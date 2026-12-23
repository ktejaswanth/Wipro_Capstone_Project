package com.stockpilot.supplier.web;

import com.stockpilot.supplier.dto.SupplierDtos.SupplierRequest;
import com.stockpilot.supplier.dto.SupplierDtos.SupplierResponse;
import com.stockpilot.supplier.service.SupplierService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/suppliers")
@RequiredArgsConstructor
public class SupplierController {

    private static final String CAN_EDIT = "hasAnyRole('ADMIN', 'MANAGER')";

    private final SupplierService suppliers;

    @GetMapping
    public List<SupplierResponse> search(@RequestParam(required = false) String search) {
        return suppliers.search(search);
    }

    @GetMapping("/{id}")
    public SupplierResponse get(@PathVariable Long id) {
        return suppliers.get(id);
    }

    @PostMapping
    @PreAuthorize(CAN_EDIT)
    @ResponseStatus(HttpStatus.CREATED)
    public SupplierResponse create(@Valid @RequestBody SupplierRequest request) {
        return suppliers.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_EDIT)
    public SupplierResponse update(@PathVariable Long id, @Valid @RequestBody SupplierRequest request) {
        return suppliers.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        suppliers.delete(id);
    }
}
