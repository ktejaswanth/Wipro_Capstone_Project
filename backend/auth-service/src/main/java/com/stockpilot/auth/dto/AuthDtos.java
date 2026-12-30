package com.stockpilot.auth.dto;

import com.stockpilot.auth.domain.UserAccount;
import com.stockpilot.common.security.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class AuthDtos {

    private static final String PASSWORD_RULE = "^(?=.*[A-Za-z])(?=.*\\d).{8,64}$";
    private static final String PASSWORD_MESSAGE = "Use 8 to 64 characters with at least one letter and one number";

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Pattern(regexp = PASSWORD_RULE, message = PASSWORD_MESSAGE) String password) {
    }

    public record LoginRequest(@NotBlank @Email @Size(max = 150) String email,
                               @NotBlank @Size(max = 128) String password) {
    }

    public record RefreshRequest(@NotBlank @Size(max = 200) String refreshToken) {
    }

    public record ChangePasswordRequest(
            @NotBlank @Size(max = 128) String currentPassword,
            @NotBlank @Pattern(regexp = PASSWORD_RULE, message = PASSWORD_MESSAGE) String newPassword) {
    }

    public record CreateAccountRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Pattern(regexp = PASSWORD_RULE, message = PASSWORD_MESSAGE) String password,
            @NotNull Role role) {
    }

    public record RoleRequest(@NotNull Role role) {
    }

    public record StatusRequest(@NotNull Boolean active) {
    }

    public record AccountResponse(Long id, String fullName, String email, Role role, boolean active,
                                  Instant lastLoginAt, Instant createdAt) {

        public static AccountResponse from(UserAccount account) {
            return new AccountResponse(account.getId(), account.getFullName(), account.getEmail(),
                    account.getRole(), account.isActive(), account.getLastLoginAt(), account.getCreatedAt());
        }
    }

    /** Sign up gives no tokens: the account has to be approved first. */
    public record RegistrationResponse(String message) {
    }

    public record AuthResponse(String accessToken, String refreshToken, long expiresIn, AccountResponse user) {
    }
}
