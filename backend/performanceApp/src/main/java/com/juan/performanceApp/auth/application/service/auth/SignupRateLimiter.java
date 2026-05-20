package com.juan.performanceApp.auth.application.service.auth;

import org.springframework.stereotype.Component;

@Component
public class SignupRateLimiter {
    private final AuthActionRateLimiter authActionRateLimiter;

    public SignupRateLimiter(AuthActionRateLimiter authActionRateLimiter) {
        this.authActionRateLimiter = authActionRateLimiter;
    }

    public void checkLimit(String clientKey) {
        checkLimit(clientKey, null);
    }

    public void checkLimit(String clientKey, String email) {
        authActionRateLimiter.checkSignupLimit(clientKey, email);
    }
}
