package com.juan.performanceApp.notification.infrastructure.email;

import com.juan.performanceApp.notification.application.service.VerificationEmailLinkFactory;
import org.springframework.web.util.UriComponentsBuilder;

public class PropertyBackedVerificationEmailLinkFactory implements VerificationEmailLinkFactory {
    private final String verificationBaseUrl;

    public PropertyBackedVerificationEmailLinkFactory(String verificationBaseUrl) {
        this.verificationBaseUrl = verificationBaseUrl;
    }

    @Override
    public String createVerificationLink(String email, String verificationToken) {
        return UriComponentsBuilder.fromUriString(verificationBaseUrl)
                .queryParam("email", email)
                .queryParam("token", verificationToken)
                .build()
                .toUriString();
    }
}
