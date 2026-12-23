package com.stockpilot.gateway;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/** Answer given while a service is down and its circuit is open. */
@RestController
public class FallbackController {

    @RequestMapping("/fallback")
    public Mono<Void> fallback(ServerWebExchange exchange) {
        return GatewayResponses.error(exchange, HttpStatus.SERVICE_UNAVAILABLE,
                "This part of the system is temporarily unavailable. Try again shortly");
    }
}
