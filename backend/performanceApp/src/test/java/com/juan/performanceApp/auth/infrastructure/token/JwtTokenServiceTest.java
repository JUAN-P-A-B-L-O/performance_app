package com.juan.performanceApp.auth.infrastructure.token;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.auth.application.service.auth.AuthenticatedUser;
import org.junit.jupiter.api.Test;

import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtTokenServiceTest {
    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {};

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
    void nonPositiveConfigurationFallsBackToSafeTokenLifetimesAndDefaultSecret() throws Exception {
        ObjectMapper objectMapper = new ObjectMapper();
        JwtTokenService tokenService = new JwtTokenService(objectMapper, " ", 0, -10);
        JwtTokenService defaultConfigurationTokenService =
                new JwtTokenService(objectMapper, "performance-app-dev-secret", 3600, 1209600);
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), List.of("USER"));

        String accessToken = tokenService.generateAccessToken(user);
        String refreshToken = tokenService.generateRefreshToken(user);

        assertEquals(3600, tokenService.getAccessTokenExpiresInSeconds());
        assertEquals(1209600, tokenService.getRefreshTokenExpiresInSeconds());
        assertTrue(defaultConfigurationTokenService.valitadeToken(accessToken));
        assertTrue(defaultConfigurationTokenService.validateRefreshToken(refreshToken));
    }

    @Test
    void generatedTokensExposeIssuedAtAndExpirationUsingTheSameReferenceTime() throws Exception {
        ObjectMapper objectMapper = new ObjectMapper();
        JwtTokenService tokenService = new JwtTokenService(objectMapper, "test-secret", 300, 600);
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), List.of("USER"));

        String accessToken = tokenService.generateAccessToken(user);
        String refreshToken = tokenService.generateRefreshToken(user);

        Map<String, Object> accessPayload = readPayload(accessToken, objectMapper);
        Map<String, Object> refreshPayload = readPayload(refreshToken, objectMapper);

        assertEquals(300L, longClaim(accessPayload, "exp") - longClaim(accessPayload, "iat"));
        assertEquals(600L, longClaim(refreshPayload, "exp") - longClaim(refreshPayload, "iat"));
    }

    private static Map<String, Object> readPayload(String token, ObjectMapper objectMapper) throws Exception {
        String[] tokenParts = token.split("\\.");
        byte[] payloadBytes = Base64.getUrlDecoder().decode(tokenParts[1]);

        return objectMapper.readValue(payloadBytes, MAP_TYPE);
    }

    private static long longClaim(Map<String, Object> payload, String claimName) {
        Object claimValue = payload.get(claimName);
        Number numericClaim = assertInstanceOf(Number.class, claimValue);
        return numericClaim.longValue();
    }
}
