package com.stockpilot.auth.service;

import com.stockpilot.auth.domain.RefreshToken;
import com.stockpilot.auth.domain.UserAccount;
import com.stockpilot.auth.dto.AuthDtos.AccountResponse;
import com.stockpilot.auth.dto.AuthDtos.AuthResponse;
import com.stockpilot.auth.repository.RefreshTokenRepository;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.common.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class TokenService {

    private final SecureRandom random = new SecureRandom();
    private final JwtService jwtService;
    private final RefreshTokenRepository refreshTokens;
    private final Duration refreshLifetime;

    public TokenService(JwtService jwtService, RefreshTokenRepository refreshTokens,
                        @Value("${app.refresh-token-days}") long refreshDays) {
        this.jwtService = jwtService;
        this.refreshTokens = refreshTokens;
        this.refreshLifetime = Duration.ofDays(refreshDays);
    }

    @Transactional
    public AuthResponse issue(UserAccount account) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        refreshTokens.save(new RefreshToken(hash(refreshToken), account, Instant.now().plus(refreshLifetime)));

        String accessToken = jwtService.createAccessToken(
                new AuthUser(account.getId(), account.getEmail(), account.getFullName(), account.getRole()));
        return new AuthResponse(accessToken, refreshToken, jwtService.accessTokenSeconds(),
                AccountResponse.from(account));
    }

    /** Refresh tokens are single use: the old one is revoked as a new pair is issued. */
    @Transactional
    public AuthResponse rotate(String refreshToken) {
        RefreshToken stored = refreshTokens.findByTokenHash(hash(refreshToken))
                .filter(token -> token.isUsable(Instant.now()) && token.getAccount().isActive())
                .orElseThrow(() -> new BadCredentialsException("Your session has expired. Sign in again"));
        stored.setRevoked(true);
        return issue(stored.getAccount());
    }

    @Transactional
    public void revoke(String refreshToken) {
        refreshTokens.findByTokenHash(hash(refreshToken)).ifPresent(token -> token.setRevoked(true));
    }

    @Transactional
    public void revokeAll(Long accountId) {
        refreshTokens.revokeAllFor(accountId);
    }

    static String hash(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }
}
