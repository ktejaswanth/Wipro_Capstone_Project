package com.stockpilot.gateway;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LoginRateLimitFilterTest {

    private final LoginRateLimitFilter filter = new LoginRateLimitFilter(3);

    @Test
    void blocksTheClientAfterTheLimit() {
        assertThat(filter.tryAcquire("10.0.0.1", 1_000)).isTrue();
        assertThat(filter.tryAcquire("10.0.0.1", 1_001)).isTrue();
        assertThat(filter.tryAcquire("10.0.0.1", 1_002)).isTrue();
        assertThat(filter.tryAcquire("10.0.0.1", 1_003)).isFalse();
    }

    @Test
    void startsAFreshWindowAfterAMinute() {
        for (int i = 0; i < 4; i++) {
            filter.tryAcquire("10.0.0.2", 1_000);
        }
        assertThat(filter.tryAcquire("10.0.0.2", 61_001)).isTrue();
    }

    @Test
    void countsEachClientSeparately() {
        for (int i = 0; i < 4; i++) {
            filter.tryAcquire("10.0.0.3", 1_000);
        }
        assertThat(filter.tryAcquire("10.0.0.4", 1_000)).isTrue();
    }
}
