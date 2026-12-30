package com.stockpilot.auth;

import com.stockpilot.auth.domain.UserAccount;
import com.stockpilot.auth.dto.AuthDtos.LoginRequest;
import com.stockpilot.auth.dto.AuthDtos.RegisterRequest;
import com.stockpilot.auth.repository.UserAccountRepository;
import com.stockpilot.auth.service.AccountEvents;
import com.stockpilot.auth.service.AuthenticationService;
import com.stockpilot.auth.service.TokenService;
import com.stockpilot.common.exception.ConflictException;
import com.stockpilot.common.security.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {

    @Mock
    private UserAccountRepository accounts;
    @Mock
    private TokenService tokenService;
    @Mock
    private AccountEvents events;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private AuthenticationService service;

    @BeforeEach
    void setUp() {
        service = new AuthenticationService(accounts, encoder, tokenService, events);
    }

    private UserAccount account() {
        return new UserAccount("Ravi", "ravi@example.com", encoder.encode("Secret123"), Role.EMPLOYEE);
    }

    @Test
    void registrationStoresAHashedPasswordAndTheEmployeeRole() {
        when(accounts.save(any())).thenAnswer(call -> call.getArgument(0));

        service.register(new RegisterRequest("Ravi", "Ravi@Example.com", "Secret123"));

        ArgumentCaptor<UserAccount> saved = ArgumentCaptor.forClass(UserAccount.class);
        verify(accounts).save(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo("ravi@example.com");
        assertThat(saved.getValue().getRole()).isEqualTo(Role.EMPLOYEE);
        assertThat(encoder.matches("Secret123", saved.getValue().getPasswordHash())).isTrue();
        // Nobody gets in until an administrator approves the account, and no tokens are handed out.
        assertThat(saved.getValue().isActive()).isFalse();
        verify(tokenService, never()).issue(any());
    }

    @Test
    void registrationRejectsADuplicateEmail() {
        when(accounts.existsByEmailIgnoreCase("ravi@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.register(new RegisterRequest("Ravi", "ravi@example.com", "Secret123")))
                .isInstanceOf(ConflictException.class);
        verify(accounts, never()).save(any());
    }

    @Test
    void repeatedWrongPasswordsLockTheAccount() {
        UserAccount account = account();
        when(accounts.findByEmailIgnoreCase("ravi@example.com")).thenReturn(Optional.of(account));
        LoginRequest wrong = new LoginRequest("ravi@example.com", "nope");

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.login(wrong)).isInstanceOf(BadCredentialsException.class);
        }

        assertThatThrownBy(() -> service.login(new LoginRequest("ravi@example.com", "Secret123")))
                .isInstanceOf(LockedException.class);
    }

    @Test
    void deactivatedAccountsCannotSignIn() {
        UserAccount account = account();
        account.setActive(false);
        when(accounts.findByEmailIgnoreCase("ravi@example.com")).thenReturn(Optional.of(account));

        assertThatThrownBy(() -> service.login(new LoginRequest("ravi@example.com", "Secret123")))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessageContaining("deactivated");
    }
}
