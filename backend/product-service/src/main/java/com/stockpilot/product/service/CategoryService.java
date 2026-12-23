package com.stockpilot.product.service;

import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.product.domain.Category;
import com.stockpilot.product.dto.CatalogDtos.CategoryRequest;
import com.stockpilot.product.dto.CatalogDtos.CategoryResponse;
import com.stockpilot.product.repository.CategoryRepository;
import com.stockpilot.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categories;
    private final ProductRepository products;

    @Transactional(readOnly = true)
    public List<CategoryResponse> list() {
        return categories.findAll(Sort.by("name")).stream().map(this::toResponse).toList();
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        if (categories.existsByNameIgnoreCase(request.name().trim())) {
            throw new ConflictException("A category with this name already exists");
        }
        return toResponse(categories.save(
                new Category(request.name().trim(), request.description(), request.color())));
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        if (categories.existsByNameIgnoreCaseAndIdNot(request.name().trim(), id)) {
            throw new ConflictException("A category with this name already exists");
        }
        Category category = find(id);
        category.setName(request.name().trim());
        category.setDescription(request.description());
        category.setColor(request.color());
        return toResponse(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = find(id);
        if (products.countByCategoryId(id) > 0) {
            throw new BusinessException("Move or archive its products before deleting this category");
        }
        categories.delete(category);
    }

    private Category find(Long id) {
        return categories.findById(id).orElseThrow(() -> NotFoundException.of("Category", id));
    }

    private CategoryResponse toResponse(Category category) {
        return CategoryResponse.from(category, products.countByCategoryId(category.getId()));
    }
}
