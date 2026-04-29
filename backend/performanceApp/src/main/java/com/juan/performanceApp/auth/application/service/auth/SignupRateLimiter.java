package com.juan.performanceApp.auth.application.service.auth;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class SignupRateLimiter {
    private static final int MAX_ATTEMPTS_PER_WINDOW = 5;
    private static final Duration WINDOW_DURATION = Duration.ofMinutes(10);

    private final Map<String, AttemptWindow> attemptsByClient = new ConcurrentHashMap<>();

    public void checkLimit(String clientKey) {
        Instant now = Instant.now();
        String normalizedClientKey = normalizeClientKey(clientKey);

        AttemptWindow attemptWindow = attemptsByClient.compute(normalizedClientKey, (ignored, currentWindow) -> {
            if (currentWindow == null || now.isAfter(currentWindow.windowEndsAt())) {
                return new AttemptWindow(1, now.plus(WINDOW_DURATION));
            }

            return new AttemptWindow(currentWindow.attempts() + 1, currentWindow.windowEndsAt());
        });

        if (attemptWindow.attempts() > MAX_ATTEMPTS_PER_WINDOW) {
            throw new SignupRateLimitExceededException();
        }
    }

    private String normalizeClientKey(String clientKey) {
        if (clientKey == null || clientKey.isBlank()) {
            return "unknown";
        }

        return clientKey.trim();
    }

    private record AttemptWindow(int attempts, Instant windowEndsAt) {
    }
}
