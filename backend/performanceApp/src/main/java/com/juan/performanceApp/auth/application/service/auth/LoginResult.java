package com.juan.performanceApp.auth.application.service.auth;

import java.util.UUID;

public record LoginResult(
        String accessToken,
        long accessTokenExpiresInSeconds,
        String refreshToken,
        long refreshTokenExpiresInSeconds,
        UUID userId,
        String userName,
        String userEmail
) {}
