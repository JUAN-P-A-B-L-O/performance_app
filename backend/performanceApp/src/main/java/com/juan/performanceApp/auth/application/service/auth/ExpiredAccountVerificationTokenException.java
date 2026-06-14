package com.juan.performanceApp.auth.application.service.auth;

public class ExpiredAccountVerificationTokenException extends RuntimeException {

    public ExpiredAccountVerificationTokenException() {
        super("Verification token has expired");
    }
}
