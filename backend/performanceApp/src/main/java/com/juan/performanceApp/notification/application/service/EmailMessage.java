package com.juan.performanceApp.notification.application.service;

import java.util.Map;

public record EmailMessage(
        String to,
        String subject,
        String textBody,
        String htmlBody,
        Map<String, String> metadata
) {
    public EmailMessage {
        to = requireNotBlank(to, "to");
        subject = requireNotBlank(subject, "subject");
        textBody = requireNotBlank(textBody, "textBody");
        htmlBody = requireNotBlank(htmlBody, "htmlBody");
        metadata = metadata == null ? Map.of() : Map.copyOf(metadata);
    }

    private static String requireNotBlank(String value, String field) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(field + " must not be blank");
        }

        return value;
    }
}
