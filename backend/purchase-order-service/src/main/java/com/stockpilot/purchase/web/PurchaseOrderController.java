package com.stockpilot.purchase.web;

import com.stockpilot.common.security.AuthUser;
import com.stockpilot.purchase.domain.OrderStatus;
import com.stockpilot.purchase.dto.OrderDtos.CommentRequest;
import com.stockpilot.purchase.dto.OrderDtos.OrderDetail;
import com.stockpilot.purchase.dto.OrderDtos.OrderRequest;
import com.stockpilot.purchase.dto.OrderDtos.OrderSummary;
import com.stockpilot.purchase.dto.OrderDtos.ReceiptRequest;
import com.stockpilot.purchase.service.PurchaseOrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderController {

    private static final String CAN_APPROVE = "hasAnyRole('ADMIN', 'MANAGER')";

    private final PurchaseOrderService orders;

    @GetMapping
    public List<OrderSummary> search(@RequestParam(required = false) OrderStatus status,
                                     @RequestParam(required = false) Long supplierId) {
        return orders.search(status, supplierId);
    }

    @GetMapping("/{id}")
    public OrderDetail get(@PathVariable Long id) {
        return orders.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDetail create(@Valid @RequestBody OrderRequest request, @AuthenticationPrincipal AuthUser user) {
        return orders.create(request, user);
    }

    @PostMapping("/{id}/submit")
    public OrderDetail submit(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return orders.submit(id, user);
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize(CAN_APPROVE)
    public OrderDetail approve(@PathVariable Long id, @Valid @RequestBody CommentRequest request,
                               @AuthenticationPrincipal AuthUser user) {
        return orders.approve(id, user, request.comment());
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize(CAN_APPROVE)
    public OrderDetail reject(@PathVariable Long id, @Valid @RequestBody CommentRequest request,
                              @AuthenticationPrincipal AuthUser user) {
        return orders.reject(id, user, request.comment());
    }

    @PostMapping("/{id}/order")
    @PreAuthorize(CAN_APPROVE)
    public OrderDetail markOrdered(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return orders.markOrdered(id, user);
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize(CAN_APPROVE)
    public OrderDetail cancel(@PathVariable Long id, @Valid @RequestBody CommentRequest request,
                              @AuthenticationPrincipal AuthUser user) {
        return orders.cancel(id, user, request.comment());
    }

    @PostMapping("/{id}/receive")
    public OrderDetail receive(@PathVariable Long id, @Valid @RequestBody ReceiptRequest request,
                               @AuthenticationPrincipal AuthUser user) {
        return orders.receive(id, request, user);
    }
}
