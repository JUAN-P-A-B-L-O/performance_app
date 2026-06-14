package com.juan.performanceApp.auth.application.service.auth;

public class AuthRateLimitExceededException extends RuntimeException {
    private final AuthSensitiveAction action;
    private final long retryAfterSeconds;

    public AuthRateLimitExceededException(AuthSensitiveAction action, long retryAfterSeconds) {
        super(action.defaultMessage());
        this.action = action;
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public AuthSensitiveAction action() {
        return action;
    }

    public long retryAfterSeconds() {
        return retryAfterSeconds;
    }
}
