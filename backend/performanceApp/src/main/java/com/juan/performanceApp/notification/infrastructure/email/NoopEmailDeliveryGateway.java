package com.juan.performanceApp.notification.infrastructure.email;

import com.juan.performanceApp.notification.application.service.EmailDeliveryGateway;
import com.juan.performanceApp.notification.application.service.EmailMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class NoopEmailDeliveryGateway implements EmailDeliveryGateway {
    private static final Logger LOGGER = LoggerFactory.getLogger(NoopEmailDeliveryGateway.class);

    private final String provider;

    public NoopEmailDeliveryGateway(String provider) {
        this.provider = provider;
    }

    @Override
    public void send(EmailMessage message) {
        LOGGER.info("Skipping email delivery because app.email.provider is configured as [{}] for recipient [{}]", provider, message.to());
    }
}
