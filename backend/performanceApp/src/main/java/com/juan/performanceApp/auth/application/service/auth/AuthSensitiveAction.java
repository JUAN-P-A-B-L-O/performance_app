package com.juan.performanceApp.auth.application.service.auth;

public enum AuthSensitiveAction {
    LOGIN("LOGIN_RATE_LIMITED", "Too many login attempts. Please try again later."),
    SIGNUP("SIGNUP_RATE_LIMITED", "Too many signup attempts. Please try again later."),
    VERIFY("VERIFICATION_RATE_LIMITED", "Too many verification attempts. Please try again later."),
    REFRESH("REFRESH_RATE_LIMITED", "Too many session refresh attempts. Please try again later.");

    private final String errorCode;
    private final String defaultMessage;

    AuthSensitiveAction(String errorCode, String defaultMessage) {
        this.errorCode = errorCode;
        this.defaultMessage = defaultMessage;
    }

    public String errorCode() {
        return errorCode;
    }

    public String defaultMessage() {
        return defaultMessage;
    }
}
