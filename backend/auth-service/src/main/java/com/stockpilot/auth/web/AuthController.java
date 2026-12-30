package com.stockpilot.auth.web;

import com.stockpilot.auth.dto.AuthDtos.AccountResponse;
import com.stockpilot.auth.dto.AuthDtos.AuthResponse;
import com.stockpilot.auth.dto.AuthDtos.ChangePasswordRequest;
import com.stockpilot.auth.dto.AuthDtos.LoginRequest;
import com.stockpilot.auth.dto.AuthDtos.RefreshRequest;
import com.stockpilot.auth.dto.AuthDtos.RegisterRequest;
import com.stockpilot.auth.dto.AuthDtos.RegistrationResponse;
import com.stockpilot.auth.service.AccountService;
import com.stockpilot.auth.service.AuthenticationService;
import com.stockpilot.auth.service.TokenService;
import com.stockpilot.common.security.AuthUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationService authentication;
    private final TokenService tokens;
    private final AccountService accounts;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResponse register(@Valid @RequestBody RegisterRequest request) {
        return authentication.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authentication.login(request);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return tokens.rotate(request.refreshToken());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshRequest request) {
        tokens.revoke(request.refreshToken());
    }

    @GetMapping("/me")
    public AccountResponse me(@AuthenticationPrincipal AuthUser user) {
        return accounts.get(user.id());
    }

    @PostMapping("/change-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal AuthUser user,
                               @Valid @RequestBody ChangePasswordRequest request) {
        authentication.changePassword(user.id(), request);
    }
}
