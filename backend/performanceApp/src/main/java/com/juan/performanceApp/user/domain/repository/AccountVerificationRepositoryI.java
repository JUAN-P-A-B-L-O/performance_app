package com.juan.performanceApp.user.domain.repository;

import com.juan.performanceApp.user.domain.model.AccountVerification;

import java.util.UUID;

public interface AccountVerificationRepositoryI {
    AccountVerification findByUserId(UUID userId);
    AccountVerification save(AccountVerification accountVerification);
}
