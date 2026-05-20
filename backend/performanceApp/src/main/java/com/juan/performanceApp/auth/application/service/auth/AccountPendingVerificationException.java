package com.juan.performanceApp.auth.application.service.auth;

public class AccountPendingVerificationException extends RuntimeException {

    public AccountPendingVerificationException() {
        super("Account verification is required before signing in");
    }
}
