package com.juan.performanceApp.notification.infrastructure.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.notification.application.service.EmailDeliveryGateway;
import com.juan.performanceApp.notification.application.service.VerificationEmailLinkFactory;
import com.juan.performanceApp.notification.infrastructure.email.HttpEmailDeliveryGateway;
import com.juan.performanceApp.notification.infrastructure.email.NoopEmailDeliveryGateway;
import com.juan.performanceApp.notification.infrastructure.email.PropertyBackedVerificationEmailLinkFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class EmailDeliveryConfiguration {

    @Bean
    VerificationEmailLinkFactory verificationEmailLinkFactory(EmailDeliveryProperties properties) {
        return new PropertyBackedVerificationEmailLinkFactory(properties.verificationBaseUrl());
    }

    @Bean
    @ConditionalOnProperty(name = "app.email.provider", havingValue = "http")
    EmailDeliveryGateway httpEmailDeliveryGateway(
            ObjectMapper objectMapper,
            EmailDeliveryProperties properties
    ) {
        return new HttpEmailDeliveryGateway(objectMapper, properties);
    }

    @Bean
    @ConditionalOnMissingBean(EmailDeliveryGateway.class)
    EmailDeliveryGateway noopEmailDeliveryGateway(EmailDeliveryProperties properties) {
        return new NoopEmailDeliveryGateway(properties.provider());
    }
}
