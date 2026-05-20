package com.juan.performanceApp.auth.application.service.auth;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AuthActionRateLimiterTest {

    @Test
    void loginLimiterRejectsAttemptsAfterPolicyThreshold() {
        AuthActionRateLimiter rateLimiter = new AuthActionRateLimiter();

        for (int attempt = 0; attempt < 8; attempt++) {
            rateLimiter.checkLoginLimit("203.0.113.10", "user@example.com");
        }

        AuthRateLimitExceededException exception = assertThrows(
                AuthRateLimitExceededException.class,
                () -> rateLimiter.checkLoginLimit("203.0.113.10", "user@example.com")
        );

        assertEquals(AuthSensitiveAction.LOGIN, exception.action());
        assertTrue(exception.retryAfterSeconds() > 0);
    }
}
