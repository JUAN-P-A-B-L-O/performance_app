package com.juan.performanceApp.user.domain.exception;

public class EmailAlreadyInUseException extends RuntimeException {

    public EmailAlreadyInUseException() {
        super("An account with this email already exists");
    }

    public EmailAlreadyInUseException(Throwable cause) {
        super("An account with this email already exists", cause);
    }
}
