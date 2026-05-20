package com.juan.performanceApp.auth.application.service.auth;

public class InvalidAccountVerificationTokenException extends RuntimeException {

    public InvalidAccountVerificationTokenException() {
        super("Verification token is invalid");
    }
}
