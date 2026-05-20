package com.juan.performanceApp.notification.infrastructure.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class EmailDeliveryProperties {
    private final String provider;
    private final String senderName;
    private final String senderAddress;
    private final String verificationBaseUrl;
    private final String httpEndpointUrl;
    private final String httpAuthHeader;
    private final String httpAuthToken;
    private final long httpConnectTimeoutSeconds;

    public EmailDeliveryProperties(
            @Value("${app.email.provider:noop}") String provider,
            @Value("${app.email.sender-name:Performance App}") String senderName,
            @Value("${app.email.sender-address:no-reply@performance-app.local}") String senderAddress,
            @Value("${app.email.verification-base-url:http://localhost:5173/verify-account}") String verificationBaseUrl,
            @Value("${app.email.http.endpoint-url:}") String httpEndpointUrl,
            @Value("${app.email.http.auth-header:Authorization}") String httpAuthHeader,
            @Value("${app.email.http.auth-token:}") String httpAuthToken,
            @Value("${app.email.http.connect-timeout-seconds:5}") long httpConnectTimeoutSeconds
    ) {
        this.provider = provider;
        this.senderName = senderName;
        this.senderAddress = senderAddress;
        this.verificationBaseUrl = verificationBaseUrl;
        this.httpEndpointUrl = httpEndpointUrl;
        this.httpAuthHeader = httpAuthHeader;
        this.httpAuthToken = httpAuthToken;
        this.httpConnectTimeoutSeconds = httpConnectTimeoutSeconds;
    }

    public String provider() {
        return provider;
    }

    public String senderName() {
        return senderName;
    }

    public String senderAddress() {
        return senderAddress;
    }

    public String verificationBaseUrl() {
        return verificationBaseUrl;
    }

    public String httpEndpointUrl() {
        return httpEndpointUrl;
    }

    public String httpAuthHeader() {
        return httpAuthHeader;
    }

    public String httpAuthToken() {
        return httpAuthToken;
    }

    public long httpConnectTimeoutSeconds() {
        return httpConnectTimeoutSeconds;
    }
}
