package com.juan.performanceApp.notification.application.service;

public interface VerificationEmailLinkFactory {

    String createVerificationLink(String email, String verificationToken);
}
