package com.stockpilot.product;

import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.product.domain.Category;
import com.stockpilot.product.domain.Product;
import com.stockpilot.product.dto.CatalogDtos.ImportResult;
import com.stockpilot.product.dto.CatalogDtos.ProductRequest;
import com.stockpilot.product.repository.CategoryRepository;
import com.stockpilot.product.repository.ProductRepository;
import com.stockpilot.product.service.ProductEvents;
import com.stockpilot.product.service.ProductService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository products;
    @Mock
    private CategoryRepository categories;
    @Mock
    private ProductEvents events;

    @InjectMocks
    private ProductService service;

    private ProductRequest request(String sku, String cost, String price) {
        return new ProductRequest(sku, "Cordless Drill", null, 1L, "pcs", null,
                new BigDecimal(cost), new BigDecimal(price), 10, 50, null, true);
    }

    private void categoryExists() {
        when(categories.findById(1L)).thenReturn(Optional.of(new Category("Tools", null, "#4f46e5")));
    }

    @Test
    void createNormalisesTheSkuAndAnnouncesTheProduct() {
        categoryExists();

        var created = service.create(request("tl-001", "100.00", "140.00"));

        assertThat(created.sku()).isEqualTo("TL-001");
        verify(events).publish(any(Product.class));
    }

    @Test
    void createRejectsADuplicateSku() {
        when(products.existsBySkuIgnoreCase("TL-001")).thenReturn(true);

        assertThatThrownBy(() -> service.create(request("TL-001", "100.00", "140.00")))
                .isInstanceOf(ConflictException.class);
        verify(products, never()).save(any());
    }

    @Test
    void createRejectsAPriceBelowCost() {
        assertThatThrownBy(() -> service.create(request("TL-002", "100.00", "90.00")))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void importSkipsExistingSkus() {
        categoryExists();
        when(products.existsBySkuIgnoreCase("OLD-1")).thenReturn(true);
        when(products.existsBySkuIgnoreCase("NEW-1")).thenReturn(false);

        ImportResult result = service.importAll(List.of(
                request("OLD-1", "1.00", "2.00"), request("NEW-1", "1.00", "2.00")));

        assertThat(result.created()).isEqualTo(1);
        assertThat(result.skipped()).containsExactly("OLD-1");
    }
}
