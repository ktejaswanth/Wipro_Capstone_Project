package com.stockpilot.inventory.web;

import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.web.PageResponse;
import com.stockpilot.inventory.domain.MovementType;
import com.stockpilot.inventory.dto.InventoryDtos.AdjustmentRequest;
import com.stockpilot.inventory.dto.InventoryDtos.AlertResponse;
import com.stockpilot.inventory.dto.InventoryDtos.MovementRequest;
import com.stockpilot.inventory.dto.InventoryDtos.MovementResponse;
import com.stockpilot.inventory.dto.InventoryDtos.StockResponse;
import com.stockpilot.inventory.dto.InventoryDtos.TransferRequest;
import com.stockpilot.inventory.service.AlertService;
import com.stockpilot.inventory.service.StockService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final StockService stock;
    private final AlertService alerts;

    @GetMapping("/stock")
    public List<StockResponse> stock(@RequestParam(required = false) Long warehouseId,
                                     @RequestParam(required = false) String search,
                                     @RequestParam(defaultValue = "false") boolean lowOnly) {
        return stock.search(warehouseId, search, lowOnly);
    }

    @PostMapping("/inward")
    public StockResponse inward(@Valid @RequestBody MovementRequest request,
                                @AuthenticationPrincipal AuthUser user) {
        return stock.inward(request, user);
    }

    @PostMapping("/outward")
    public StockResponse outward(@Valid @RequestBody MovementRequest request,
                                 @AuthenticationPrincipal AuthUser user) {
        return stock.outward(request, user);
    }

    @PostMapping("/transfer")
    public StockResponse transfer(@Valid @RequestBody TransferRequest request,
                                  @AuthenticationPrincipal AuthUser user) {
        return stock.transfer(request, user);
    }

    @PostMapping("/adjust")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public StockResponse adjust(@Valid @RequestBody AdjustmentRequest request,
                                @AuthenticationPrincipal AuthUser user) {
        return stock.adjust(request, user);
    }

    @GetMapping("/movements")
    public PageResponse<MovementResponse> movements(@RequestParam(required = false) Long productId,
                                                    @RequestParam(required = false) Long warehouseId,
                                                    @RequestParam(required = false) MovementType type,
                                                    @RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "20") int size) {
        return stock.movements(productId, warehouseId, type, page, size);
    }

    @GetMapping("/alerts")
    public List<AlertResponse> alerts(@RequestParam(defaultValue = "false") boolean includeResolved) {
        return alerts.list(includeResolved);
    }

    @PatchMapping("/alerts/{id}/acknowledge")
    public AlertResponse acknowledge(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return alerts.acknowledge(id, user.name());
    }
}
