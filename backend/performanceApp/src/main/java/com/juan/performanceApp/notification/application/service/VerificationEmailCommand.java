package com.juan.performanceApp.notification.application.service;

import java.time.Instant;
import java.util.UUID;

public record VerificationEmailCommand(
        UUID userId,
        String recipientEmail,
        String verificationToken,
        Instant expiresAt,
        Instant resendAvailableAt
) {
}
