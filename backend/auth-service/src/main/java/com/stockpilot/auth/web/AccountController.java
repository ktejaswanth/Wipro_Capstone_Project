package com.stockpilot.auth.web;

import com.stockpilot.auth.dto.AuthDtos.AccountResponse;
import com.stockpilot.auth.dto.AuthDtos.CreateAccountRequest;
import com.stockpilot.auth.dto.AuthDtos.RoleRequest;
import com.stockpilot.auth.dto.AuthDtos.StatusRequest;
import com.stockpilot.auth.service.AccountService;
import com.stockpilot.common.security.AuthUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/auth/accounts")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accounts;

    @GetMapping
    public List<AccountResponse> list() {
        return accounts.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse create(@Valid @RequestBody CreateAccountRequest request) {
        return accounts.create(request);
    }

    @PatchMapping("/{id}/role")
    public AccountResponse changeRole(@PathVariable Long id, @Valid @RequestBody RoleRequest request,
                                      @AuthenticationPrincipal AuthUser user) {
        return accounts.changeRole(id, request.role(), user.id());
    }

    @PatchMapping("/{id}/status")
    public AccountResponse changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request,
                                        @AuthenticationPrincipal AuthUser user) {
        return accounts.changeStatus(id, request.active(), user.id());
    }
}
