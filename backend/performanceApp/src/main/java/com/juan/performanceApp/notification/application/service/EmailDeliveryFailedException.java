package com.juan.performanceApp.notification.application.service;

public class EmailDeliveryFailedException extends RuntimeException {
    private final boolean retryable;

    public EmailDeliveryFailedException(String message, boolean retryable, Throwable cause) {
        super(message, cause);
        this.retryable = retryable;
    }

    public EmailDeliveryFailedException(String message, boolean retryable) {
        super(message);
        this.retryable = retryable;
    }

    public boolean isRetryable() {
        return retryable;
    }
}
