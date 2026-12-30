package com.stockpilot.gateway;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.net.InetSocketAddress;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** Slows down password guessing and account spam: a fixed window per client address. */
@Component
public class LoginRateLimitFilter implements WebFilter {

    private static final long WINDOW_MILLIS = 60_000;
    private static final int MAX_TRACKED_CLIENTS = 10_000;
    private static final Set<String> LIMITED_PATHS = Set.of("/api/auth/login", "/api/auth/register");

    private record Window(long startedAt, int count) {
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final int limit;

    public LoginRateLimitFilter(@Value("${app.rate-limit.login-per-minute:30}") int limit) {
        this.limit = limit;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        if (!LIMITED_PATHS.contains(exchange.getRequest().getURI().getPath())) {
            return chain.filter(exchange);
        }
        InetSocketAddress address = exchange.getRequest().getRemoteAddress();
        String client = address == null ? "unknown" : address.getAddress().getHostAddress();
        if (!tryAcquire(client, System.currentTimeMillis())) {
            return GatewayResponses.error(exchange, HttpStatus.TOO_MANY_REQUESTS,
                    "Too many attempts. Wait a minute and try again");
        }
        return chain.filter(exchange);
    }

    boolean tryAcquire(String client, long now) {
        if (windows.size() >= MAX_TRACKED_CLIENTS) {
            windows.values().removeIf(old -> now - old.startedAt() >= WINDOW_MILLIS);
        }
        Window window = windows.compute(client, (key, current) ->
                current == null || now - current.startedAt() >= WINDOW_MILLIS
                        ? new Window(now, 1)
                        : new Window(current.startedAt(), current.count() + 1));
        return window.count() <= limit;
    }
}
