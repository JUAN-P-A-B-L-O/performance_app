package com.juan.performanceApp.auth.infrastructure.token;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.auth.application.service.auth.AuthenticatedUser;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtTokenServiceTest {

    @Test
    void accessTokenIsValidAndCanBeParsed() {
        JwtTokenService tokenService = new JwtTokenService(new ObjectMapper(), "test-secret", 300, 600);
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), List.of("USER"));

        String token = tokenService.generateAccessToken(user);

        assertTrue(tokenService.valitadeToken(token));
        assertNotNull(tokenService.parse(token));
        assertEquals(user.id(), tokenService.parse(token).id());
    }

    @Test
    void refreshTokenCannotAuthenticateProtectedRequests() {
        JwtTokenService tokenService = new JwtTokenService(new ObjectMapper(), "test-secret", 300, 600);
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), List.of("USER"));

        String token = tokenService.generateRefreshToken(user);

        assertFalse(tokenService.valitadeToken(token));
        assertNull(tokenService.parse(token));
    }

    @Test
    void refreshTokenIsValidForRefreshFlowAndCanBeParsed() {
        JwtTokenService tokenService = new JwtTokenService(new ObjectMapper(), "test-secret", 300, 600);
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), List.of("USER"));

        String token = tokenService.generateRefreshToken(user);

        assertTrue(tokenService.validateRefreshToken(token));
        assertNotNull(tokenService.parseRefreshToken(token));
        assertEquals(user.id(), tokenService.parseRefreshToken(token).id());
    }

    @Test
    void accessTokenCannotBeUsedToRefreshSession() {
        JwtTokenService tokenService = new JwtTokenService(new ObjectMapper(), "test-secret", 300, 600);
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), List.of("USER"));

        String token = tokenService.generateAccessToken(user);

        assertFalse(tokenService.validateRefreshToken(token));
        assertNull(tokenService.parseRefreshToken(token));
    }

    @Test
    void nonPositiveConfigurationFallsBackToSafeTokenLifetimes() {
        JwtTokenService tokenService = new JwtTokenService(new ObjectMapper(), " ", 0, -10);
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), List.of("USER"));

        String accessToken = tokenService.generateAccessToken(user);
        String refreshToken = tokenService.generateRefreshToken(user);

        assertEquals(3600, tokenService.getAccessTokenExpiresInSeconds());
        assertEquals(1209600, tokenService.getRefreshTokenExpiresInSeconds());
        assertTrue(tokenService.valitadeToken(accessToken));
        assertTrue(tokenService.validateRefreshToken(refreshToken));
    }
}
