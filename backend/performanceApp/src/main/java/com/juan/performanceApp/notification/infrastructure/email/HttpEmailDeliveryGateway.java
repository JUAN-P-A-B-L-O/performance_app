package com.juan.performanceApp.notification.infrastructure.email;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.notification.application.service.EmailDeliveryFailedException;
import com.juan.performanceApp.notification.application.service.EmailDeliveryGateway;
import com.juan.performanceApp.notification.application.service.EmailMessage;
import com.juan.performanceApp.notification.infrastructure.config.EmailDeliveryProperties;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class HttpEmailDeliveryGateway implements EmailDeliveryGateway {
    private final ObjectMapper objectMapper;
    private final EmailDeliveryProperties properties;
    private final HttpClient httpClient;

    public HttpEmailDeliveryGateway(
            ObjectMapper objectMapper,
            EmailDeliveryProperties properties
    ) {
        this.objectMapper = objectMapper;
        this.properties = properties;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(properties.httpConnectTimeoutSeconds()))
                .build();
    }

    @Override
    public void send(EmailMessage message) {
        ensureConfigured();

        try {
            HttpRequest.Builder requestBuilder = HttpRequest.newBuilder()
                    .uri(URI.create(properties.httpEndpointUrl()))
                    .timeout(Duration.ofSeconds(properties.httpConnectTimeoutSeconds()))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(writePayload(message)));

            if (!properties.httpAuthToken().isBlank()) {
                requestBuilder.header(properties.httpAuthHeader(), properties.httpAuthToken());
            }

            HttpResponse<String> response = httpClient.send(requestBuilder.build(), HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return;
            }

            boolean retryable = response.statusCode() == 429 || response.statusCode() >= 500;
            throw new EmailDeliveryFailedException(
                    "Email provider returned HTTP " + response.statusCode(),
                    retryable
            );
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new EmailDeliveryFailedException("Email delivery was interrupted", true, exception);
        } catch (IOException exception) {
            throw new EmailDeliveryFailedException("Email delivery is temporarily unavailable", true, exception);
        }
    }

    private void ensureConfigured() {
        if (properties.httpEndpointUrl().isBlank()) {
            throw new EmailDeliveryFailedException("Email HTTP endpoint is not configured", false);
        }
    }

    private String writePayload(EmailMessage message) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("from", Map.of(
                "name", properties.senderName(),
                "email", properties.senderAddress()
        ));
        payload.put("to", List.of(Map.of("email", message.to())));
        payload.put("subject", message.subject());
        payload.put("textBody", message.textBody());
        payload.put("htmlBody", message.htmlBody());
        payload.put("metadata", message.metadata());

        try {
            return objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException exception) {
            throw new EmailDeliveryFailedException("Email payload could not be prepared", false, exception);
        }
    }
}
