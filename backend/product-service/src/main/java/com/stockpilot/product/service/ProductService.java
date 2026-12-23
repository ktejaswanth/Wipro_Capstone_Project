package com.stockpilot.product.service;

import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.common.web.PageResponse;
import com.stockpilot.product.domain.Category;
import com.stockpilot.product.domain.Product;
import com.stockpilot.product.dto.CatalogDtos.ImportResult;
import com.stockpilot.product.dto.CatalogDtos.ProductRequest;
import com.stockpilot.product.dto.CatalogDtos.ProductResponse;
import com.stockpilot.product.repository.CategoryRepository;
import com.stockpilot.product.repository.ProductRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ProductService {

    private static final Set<String> SORTABLE = Set.of("name", "sku", "sellingPrice", "costPrice", "updatedAt");

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final ProductEvents events;

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> search(String search, Long categoryId, Boolean active,
                                                int page, int size, String sort, boolean descending) {
        String property = SORTABLE.contains(sort) ? sort : "name";
        Sort.Direction direction = descending ? Sort.Direction.DESC : Sort.Direction.ASC;
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(direction, property));
        return PageResponse.of(products.findAll(matching(search, categoryId, active), pageable),
                ProductResponse::from);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> activeProducts() {
        return products.findByActiveTrueOrderByName().stream().map(ProductResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> byIds(List<Long> ids) {
        return products.findByIdIn(ids).stream().map(ProductResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse get(Long id) {
        return ProductResponse.from(find(id));
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        if (products.existsBySkuIgnoreCase(request.sku())) {
            throw new ConflictException("SKU " + request.sku() + " is already in use");
        }
        Product product = apply(new Product(), request);
        products.save(product);
        events.publish(product);
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        if (products.existsBySkuIgnoreCaseAndIdNot(request.sku(), id)) {
            throw new ConflictException("SKU " + request.sku() + " is already in use");
        }
        Product product = apply(find(id), request);
        events.publish(product);
        return ProductResponse.from(product);
    }

    /** Products are archived, not deleted, because stock history refers to them. */
    @Transactional
    public void archive(Long id) {
        Product product = find(id);
        product.setActive(false);
        events.publish(product);
    }

    /** Creates every new SKU and reports the ones that already exist. */
    @Transactional
    public ImportResult importAll(List<ProductRequest> requests) {
        List<String> skipped = new ArrayList<>();
        int created = 0;
        for (ProductRequest request : requests) {
            if (products.existsBySkuIgnoreCase(request.sku())) {
                skipped.add(request.sku());
                continue;
            }
            create(request);
            created++;
        }
        return new ImportResult(created, skipped);
    }

    @Transactional(readOnly = true)
    public int republishAll() {
        List<Product> all = products.findAll();
        all.forEach(events::publish);
        return all.size();
    }

    private Product find(Long id) {
        return products.findById(id).orElseThrow(() -> NotFoundException.of("Product", id));
    }

    private Product apply(Product product, ProductRequest request) {
        if (request.sellingPrice().compareTo(request.costPrice()) < 0) {
            throw new BusinessException("Selling price cannot be lower than cost price");
        }
        Category category = categories.findById(request.categoryId())
                .orElseThrow(() -> NotFoundException.of("Category", request.categoryId()));
        product.setSku(request.sku().trim().toUpperCase());
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setCategory(category);
        product.setUnit(request.unit().trim());
        product.setBarcode(request.barcode());
        product.setCostPrice(request.costPrice());
        product.setSellingPrice(request.sellingPrice());
        product.setReorderLevel(request.reorderLevel());
        product.setReorderQuantity(request.reorderQuantity());
        product.setSupplierId(request.supplierId());
        product.setActive(request.active() == null || request.active());
        return product;
    }

    private Specification<Product> matching(String search, Long categoryId, Boolean active) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String like = "%" + search.trim().toLowerCase() + "%";
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("name")), like),
                        builder.like(builder.lower(root.get("sku")), like),
                        builder.like(builder.lower(root.get("barcode")), like)));
            }
            if (categoryId != null) {
                predicates.add(builder.equal(root.get("category").get("id"), categoryId));
            }
            if (active != null) {
                predicates.add(builder.equal(root.get("active"), active));
            }
            return builder.and(predicates.toArray(Predicate[]::new));
        };
    }
}
