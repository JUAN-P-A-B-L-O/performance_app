package com.juan.performanceApp.notification.application.service;

public interface EmailDeliveryGateway {

    void send(EmailMessage message);
}
