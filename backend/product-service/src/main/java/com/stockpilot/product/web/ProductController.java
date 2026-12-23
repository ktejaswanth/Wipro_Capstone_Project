package com.stockpilot.product.web;

import com.stockpilot.common.web.PageResponse;
import com.stockpilot.product.dto.CatalogDtos.ImportRequest;
import com.stockpilot.product.dto.CatalogDtos.ImportResult;
import com.stockpilot.product.dto.CatalogDtos.ProductRequest;
import com.stockpilot.product.dto.CatalogDtos.ProductResponse;
import com.stockpilot.product.service.ProductService;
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
import java.util.Map;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private static final String CAN_EDIT = "hasAnyRole('ADMIN', 'MANAGER')";

    private final ProductService products;

    @GetMapping
    public PageResponse<ProductResponse> search(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "name") String sort,
            @RequestParam(defaultValue = "false") boolean descending) {
        return products.search(search, categoryId, active, page, size, sort, descending);
    }

    /** All active products, for dropdowns. */
    @GetMapping("/lookup")
    public List<ProductResponse> lookup() {
        return products.activeProducts();
    }

    @GetMapping("/batch")
    public List<ProductResponse> batch(@RequestParam List<Long> ids) {
        return products.byIds(ids);
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return products.get(id);
    }

    @PostMapping
    @PreAuthorize(CAN_EDIT)
    @ResponseStatus(HttpStatus.CREATED)
    public ProductResponse create(@Valid @RequestBody ProductRequest request) {
        return products.create(request);
    }

    @PostMapping("/import")
    @PreAuthorize(CAN_EDIT)
    public ImportResult importProducts(@Valid @RequestBody ImportRequest request) {
        return products.importAll(request.products());
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_EDIT)
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return products.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize(CAN_EDIT)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archive(@PathVariable Long id) {
        products.archive(id);
    }

    @PostMapping("/resync")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Integer> resync() {
        return Map.of("published", products.republishAll());
    }
}
