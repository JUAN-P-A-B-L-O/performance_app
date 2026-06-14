package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.user.domain.model.AccountVerification;

public record IssuedAccountVerification(
        AccountVerification verification,
        String rawToken,
        boolean deliveryRequired
) {
    public IssuedAccountVerification {
        if (verification == null) {
            throw new IllegalArgumentException("verification must not be null");
        }
    }

    public static IssuedAccountVerification issued(AccountVerification verification, String rawToken) {
        return new IssuedAccountVerification(verification, rawToken, true);
    }

    public static IssuedAccountVerification existing(AccountVerification verification) {
        return new IssuedAccountVerification(verification, null, false);
    }
}
