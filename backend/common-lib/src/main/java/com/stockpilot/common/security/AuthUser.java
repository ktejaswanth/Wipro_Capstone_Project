package com.stockpilot.common.security;

/** The signed in user, rebuilt from the JWT on every request. */
public record AuthUser(Long id, String email, String name, Role role) {
}
