package com.stockpilot.common.config;

import feign.RequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Forwards the caller's token on service to service calls. */
@Configuration
public class FeignAuthConfig {

    @Bean
    RequestInterceptor forwardAuthorization() {
        return template -> {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
                String header = attributes.getRequest().getHeader(HttpHeaders.AUTHORIZATION);
                if (header != null) {
                    template.header(HttpHeaders.AUTHORIZATION, header);
                }
            }
        };
    }
}
