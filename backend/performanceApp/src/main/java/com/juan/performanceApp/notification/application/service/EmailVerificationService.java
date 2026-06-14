package com.juan.performanceApp.notification.application.service;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class EmailVerificationService implements VerificationEmailSender {
    private static final String SUBJECT = "Verify your Performance App account";

    private final EmailDeliveryGateway emailDeliveryGateway;
    private final VerificationEmailLinkFactory verificationEmailLinkFactory;

    public EmailVerificationService(
            EmailDeliveryGateway emailDeliveryGateway,
            VerificationEmailLinkFactory verificationEmailLinkFactory
    ) {
        this.emailDeliveryGateway = emailDeliveryGateway;
        this.verificationEmailLinkFactory = verificationEmailLinkFactory;
    }

    @Override
    public void sendVerificationEmail(VerificationEmailCommand command) {
        String verificationLink = verificationEmailLinkFactory.createVerificationLink(
                command.recipientEmail(),
                command.verificationToken()
        );

        emailDeliveryGateway.send(new EmailMessage(
                command.recipientEmail(),
                SUBJECT,
                buildTextBody(verificationLink),
                buildHtmlBody(verificationLink),
                metadataFor(command)
        ));
    }

    private Map<String, String> metadataFor(VerificationEmailCommand command) {
        Map<String, String> metadata = new LinkedHashMap<>();
        metadata.put("messageType", "account-verification");
        metadata.put("userId", command.userId().toString());
        metadata.put("expiresAt", command.expiresAt().toString());
        metadata.put("resendAvailableAt", command.resendAvailableAt().toString());
        return metadata;
    }

    private String buildTextBody(String verificationLink) {
        return String.join(
                "\n\n",
                "Verify your Performance App account.",
                "Open the link below to confirm your email address:",
                verificationLink,
                "If you did not create this account, you can ignore this email."
        );
    }

    private String buildHtmlBody(String verificationLink) {
        return """
                <p>Verify your Performance App account.</p>
                <p>Open the link below to confirm your email address:</p>
                <p><a href="%s">%s</a></p>
                <p>If you did not create this account, you can ignore this email.</p>
                """.formatted(verificationLink, verificationLink);
    }
}
