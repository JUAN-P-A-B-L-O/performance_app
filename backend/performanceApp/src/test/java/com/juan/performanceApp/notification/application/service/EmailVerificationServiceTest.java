package com.juan.performanceApp.notification.application.service;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class EmailVerificationServiceTest {

    @Test
    void buildsVerificationEmailWithLinkAndMetadata() {
        RecordingEmailDeliveryGateway gateway = new RecordingEmailDeliveryGateway();
        EmailVerificationService service = new EmailVerificationService(
                gateway,
                (email, token) -> "https://app.example.com/verify?email=" + email + "&token=" + token
        );

        service.sendVerificationEmail(new VerificationEmailCommand(
                UUID.fromString("6c16314b-e588-4b7b-b9f6-95fca0ef94da"),
                "user@example.com",
                "verification-token",
                Instant.parse("2026-05-21T12:00:00Z"),
                Instant.parse("2026-05-20T12:15:00Z")
        ));

        assertEquals("user@example.com", gateway.lastMessage.to());
        assertEquals("Verify your Performance App account", gateway.lastMessage.subject());
        assertTrue(gateway.lastMessage.textBody().contains("verification-token"));
        assertTrue(gateway.lastMessage.htmlBody().contains("https://app.example.com/verify"));
        assertEquals("account-verification", gateway.lastMessage.metadata().get("messageType"));
        assertEquals("2026-05-21T12:00:00Z", gateway.lastMessage.metadata().get("expiresAt"));
    }

    private static final class RecordingEmailDeliveryGateway implements EmailDeliveryGateway {
        private EmailMessage lastMessage;

        @Override
        public void send(EmailMessage message) {
            this.lastMessage = message;
        }
    }
}
