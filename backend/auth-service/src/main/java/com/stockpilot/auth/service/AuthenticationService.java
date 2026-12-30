package com.stockpilot.auth.service;

import com.stockpilot.auth.domain.UserAccount;
import com.stockpilot.auth.dto.AuthDtos.AuthResponse;
import com.stockpilot.auth.dto.AuthDtos.ChangePasswordRequest;
import com.stockpilot.auth.dto.AuthDtos.LoginRequest;
import com.stockpilot.auth.dto.AuthDtos.RegisterRequest;
import com.stockpilot.auth.dto.AuthDtos.RegistrationResponse;
import com.stockpilot.auth.repository.UserAccountRepository;
import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.common.security.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AuthenticationService {

    static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration LOCK_DURATION = Duration.ofMinutes(15);

    private final UserAccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final AccountEvents events;

    /**
     * Self registration creates an inactive employee: an admin has to approve it, otherwise
     * anyone who can reach the sign up page could move stock.
     */
    @Transactional
    public RegistrationResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (accounts.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists");
        }
        UserAccount account = new UserAccount(request.fullName().trim(), email,
                passwordEncoder.encode(request.password()), Role.EMPLOYEE);
        account.setActive(false);
        events.publish(accounts.save(account), true);
        return new RegistrationResponse("Account created. An administrator has to approve it before you can sign in");
    }

    // The failed attempt counter must be saved even though an exception follows.
    @Transactional(noRollbackFor = {BadCredentialsException.class, LockedException.class})
    public AuthResponse login(LoginRequest request) {
        UserAccount account = accounts.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new BadCredentialsException("Incorrect email or password"));
        Instant now = Instant.now();
        if (account.isLocked(now)) {
            throw new LockedException("Account locked after repeated failures. Try again in a few minutes");
        }
        if (!passwordEncoder.matches(request.password(), account.getPasswordHash())) {
            account.setFailedAttempts(account.getFailedAttempts() + 1);
            if (account.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) {
                account.setLockedUntil(now.plus(LOCK_DURATION));
                account.setFailedAttempts(0);
            }
            throw new BadCredentialsException("Incorrect email or password");
        }
        if (!account.isActive()) {
            throw new BadCredentialsException("This account is waiting for approval or has been deactivated. Ask an administrator");
        }
        account.setFailedAttempts(0);
        account.setLockedUntil(null);
        account.setLastLoginAt(now);
        return tokenService.issue(account);
    }

    @Transactional
    public void changePassword(Long accountId, ChangePasswordRequest request) {
        UserAccount account = accounts.findById(accountId)
                .orElseThrow(() -> NotFoundException.of("Account", accountId));
        if (!passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
            throw new BusinessException("Your current password is not correct");
        }
        account.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        tokenService.revokeAll(accountId);
    }
}
