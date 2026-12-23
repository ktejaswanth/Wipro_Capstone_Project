package com.stockpilot.auth.service;

import com.stockpilot.auth.domain.UserAccount;
import com.stockpilot.auth.dto.AuthDtos.AccountResponse;
import com.stockpilot.auth.dto.AuthDtos.CreateAccountRequest;
import com.stockpilot.auth.repository.UserAccountRepository;
import com.stockpilot.common.exception.BusinessException;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.common.security.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final UserAccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final AccountEvents events;

    @Transactional(readOnly = true)
    public List<AccountResponse> list() {
        return accounts.findAll(Sort.by("fullName")).stream().map(AccountResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse get(Long id) {
        return AccountResponse.from(find(id));
    }

    @Transactional
    public AccountResponse create(CreateAccountRequest request) {
        String email = request.email().trim().toLowerCase();
        if (accounts.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists");
        }
        UserAccount account = accounts.save(new UserAccount(request.fullName().trim(), email,
                passwordEncoder.encode(request.password()), request.role()));
        events.publish(account, true);
        return AccountResponse.from(account);
    }

    @Transactional
    public AccountResponse changeRole(Long id, Role role, Long actingUserId) {
        if (id.equals(actingUserId)) {
            throw new BusinessException("You cannot change your own role");
        }
        UserAccount account = find(id);
        account.setRole(role);
        // Old tokens carry the old role, so force a new sign in.
        tokenService.revokeAll(id);
        events.publish(account, false);
        return AccountResponse.from(account);
    }

    @Transactional
    public AccountResponse changeStatus(Long id, boolean active, Long actingUserId) {
        if (id.equals(actingUserId)) {
            throw new BusinessException("You cannot deactivate your own account");
        }
        UserAccount account = find(id);
        account.setActive(active);
        if (!active) {
            tokenService.revokeAll(id);
        }
        events.publish(account, false);
        return AccountResponse.from(account);
    }

    private UserAccount find(Long id) {
        return accounts.findById(id).orElseThrow(() -> NotFoundException.of("Account", id));
    }
}
