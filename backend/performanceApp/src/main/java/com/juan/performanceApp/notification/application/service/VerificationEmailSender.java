package com.juan.performanceApp.notification.application.service;

public interface VerificationEmailSender {

    void sendVerificationEmail(VerificationEmailCommand command);
}
