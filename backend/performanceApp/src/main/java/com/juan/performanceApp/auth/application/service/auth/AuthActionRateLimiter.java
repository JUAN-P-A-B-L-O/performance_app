package com.juan.performanceApp.auth.application.service.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumMap;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class AuthActionRateLimiter {
    private static final Logger log = LoggerFactory.getLogger(AuthActionRateLimiter.class);
    private static final String UNKNOWN = "unknown";
    private static final int TOKEN_FINGERPRINT_LENGTH = 12;

    private final Map<AuthSensitiveAction, RateLimitPolicy> policies = new EnumMap<>(AuthSensitiveAction.class);
    private final Map<String, AttemptWindow> attemptsByScope = new ConcurrentHashMap<>();

    public AuthActionRateLimiter() {
        policies.put(AuthSensitiveAction.LOGIN, new RateLimitPolicy(8, Duration.ofMinutes(10)));
        policies.put(AuthSensitiveAction.SIGNUP, new RateLimitPolicy(5, Duration.ofMinutes(10)));
        policies.put(AuthSensitiveAction.VERIFY, new RateLimitPolicy(10, Duration.ofMinutes(15)));
        policies.put(AuthSensitiveAction.REFRESH, new RateLimitPolicy(12, Duration.ofMinutes(5)));
    }

    public void checkLoginLimit(String clientKey, String email) {
        checkLimit(AuthSensitiveAction.LOGIN, clientKey, normalizeEmail(email));
    }

    public void checkSignupLimit(String clientKey, String email) {
        checkLimit(AuthSensitiveAction.SIGNUP, clientKey, normalizeEmail(email));
    }

    public void checkVerificationLimit(String clientKey, String email) {
        checkLimit(AuthSensitiveAction.VERIFY, clientKey, normalizeEmail(email));
    }

    public void checkRefreshLimit(String clientKey, String refreshToken) {
        checkLimit(AuthSensitiveAction.REFRESH, clientKey, fingerprint(refreshToken));
    }

    private void checkLimit(AuthSensitiveAction action, String clientKey, String subjectKey) {
        Instant now = Instant.now();
        RateLimitPolicy policy = policies.get(action);
        String scope = action.name() + ":" + normalizeClientKey(clientKey) + ":" + normalizeSubjectKey(subjectKey);

        AttemptWindow attemptWindow = attemptsByScope.compute(scope, (ignored, currentWindow) -> {
            if (currentWindow == null || now.isAfter(currentWindow.windowEndsAt())) {
                return new AttemptWindow(1, now.plus(policy.windowDuration()));
            }

            return new AttemptWindow(currentWindow.attempts() + 1, currentWindow.windowEndsAt());
        });

        if (attemptWindow.attempts() > policy.maxAttempts()) {
            long retryAfterSeconds = Math.max(Duration.between(now, attemptWindow.windowEndsAt()).toSeconds(), 1);
            log.warn(
                    "auth.guardrail.blocked action={} client={} subject={} retryAfterSeconds={}",
                    action.name(),
                    normalizeClientKey(clientKey),
                    normalizeSubjectKey(subjectKey),
                    retryAfterSeconds
            );
            throw new AuthRateLimitExceededException(action, retryAfterSeconds);
        }
    }

    private String normalizeClientKey(String clientKey) {
        if (clientKey == null || clientKey.isBlank()) {
            return UNKNOWN;
        }

        return clientKey.trim();
    }

    private String normalizeSubjectKey(String subjectKey) {
        if (subjectKey == null || subjectKey.isBlank()) {
            return UNKNOWN;
        }

        return subjectKey.trim().toLowerCase();
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            return UNKNOWN;
        }

        return email.trim().toLowerCase();
    }

    private String fingerprint(String rawValue) {
        if (rawValue == null || rawValue.isBlank()) {
            return UNKNOWN;
        }

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawValue.trim().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, TOKEN_FINGERPRINT_LENGTH);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("Unable to fingerprint auth input", exception);
        }
    }

    private record RateLimitPolicy(int maxAttempts, Duration windowDuration) {
    }

    private record AttemptWindow(int attempts, Instant windowEndsAt) {
    }
}
