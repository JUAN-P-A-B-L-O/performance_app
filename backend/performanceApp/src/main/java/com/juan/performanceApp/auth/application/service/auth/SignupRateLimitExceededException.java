package com.juan.performanceApp.auth.application.service.auth;

public class SignupRateLimitExceededException extends RuntimeException {

    public SignupRateLimitExceededException() {
        super("Too many signup attempts. Please try again later.");
    }
}
