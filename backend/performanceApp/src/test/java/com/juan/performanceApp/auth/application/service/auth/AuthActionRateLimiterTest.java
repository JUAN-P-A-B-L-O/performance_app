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

    @Test
    void signupLimiterTracksAttemptsPerNormalizedEmail() {
        AuthActionRateLimiter rateLimiter = new AuthActionRateLimiter();

        for (int attempt = 0; attempt < 5; attempt++) {
            rateLimiter.checkSignupLimit("203.0.113.10", "user@example.com");
        }

        rateLimiter.checkSignupLimit("203.0.113.10", "other@example.com");

        AuthRateLimitExceededException exception = assertThrows(
                AuthRateLimitExceededException.class,
                () -> rateLimiter.checkSignupLimit("203.0.113.10", " USER@EXAMPLE.COM ")
        );

        assertEquals(AuthSensitiveAction.SIGNUP, exception.action());
        assertTrue(exception.retryAfterSeconds() > 0);
    }

    @Test
    void refreshLimiterUsesTrimmedTokenFingerprintForScope() {
        AuthActionRateLimiter rateLimiter = new AuthActionRateLimiter();

        for (int attempt = 0; attempt < 12; attempt++) {
            rateLimiter.checkRefreshLimit("198.51.100.2", " refresh-token ");
        }

        AuthRateLimitExceededException exception = assertThrows(
                AuthRateLimitExceededException.class,
                () -> rateLimiter.checkRefreshLimit("198.51.100.2", "refresh-token")
        );

        assertEquals(AuthSensitiveAction.REFRESH, exception.action());
        assertTrue(exception.retryAfterSeconds() > 0);
    }
}
