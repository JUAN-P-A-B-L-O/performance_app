package com.juan.performanceApp.auth.infrastructure.token;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.auth.application.service.auth.AuthenticatedUser;
import com.juan.performanceApp.auth.application.service.token.TokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
public class JwtTokenService implements TokenService {
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {};

    private final ObjectMapper objectMapper;
    private final byte[] secretBytes;
    private final long accessTokenTtlSeconds;
    private final long refreshTokenTtlSeconds;

    public JwtTokenService(
            ObjectMapper objectMapper,
            @Value("${app.auth.token-secret:performance-app-dev-secret}") String tokenSecret,
            @Value("${app.auth.access-token-ttl-seconds:3600}") long accessTokenTtlSeconds,
            @Value("${app.auth.refresh-token-ttl-seconds:1209600}") long refreshTokenTtlSeconds
    ) {
        this.objectMapper = objectMapper;
        this.secretBytes = tokenSecret.getBytes(StandardCharsets.UTF_8);
        this.accessTokenTtlSeconds = accessTokenTtlSeconds;
        this.refreshTokenTtlSeconds = refreshTokenTtlSeconds;
    }

    @Override
    public String generateAccessToken(AuthenticatedUser authenticatedUser) {
        return generateToken(authenticatedUser, accessTokenTtlSeconds, "access");
    }

    @Override
    public String generateRefreshToken(AuthenticatedUser authenticatedUser) {
        return generateToken(authenticatedUser, refreshTokenTtlSeconds, "refresh");
    }

    @Override
    public long getAccessTokenExpiresInSeconds() {
        return accessTokenTtlSeconds;
    }

    @Override
    public long getRefreshTokenExpiresInSeconds() {
        return refreshTokenTtlSeconds;
    }

    @Override
    public Boolean valitadeToken(String token) {
        try {
            TokenPayload payload = readPayload(token);
            return payload.exp() > Instant.now().getEpochSecond()
                    && "access".equals(payload.type());
        } catch (Exception error) {
            return false;
        }
    }

    @Override
    public Boolean validateRefreshToken(String token) {
        try {
            TokenPayload payload = readPayload(token);
            return payload.exp() > Instant.now().getEpochSecond()
                    && "refresh".equals(payload.type());
        } catch (Exception error) {
            return false;
        }
    }

    @Override
    public AuthenticatedUser parse(String token) {
        try {
            TokenPayload payload = readPayload(token);

            if (!"access".equals(payload.type())) {
                return null;
            }

            return new AuthenticatedUser(UUID.fromString(payload.sub()), payload.roles());
        } catch (Exception error) {
            return null;
        }
    }

    @Override
    public AuthenticatedUser parseRefreshToken(String token) {
        try {
            TokenPayload payload = readPayload(token);

            if (!"refresh".equals(payload.type())) {
                return null;
            }

            return new AuthenticatedUser(UUID.fromString(payload.sub()), payload.roles());
        } catch (Exception error) {
            return null;
        }
    }

    private String generateToken(AuthenticatedUser authenticatedUser, long ttlSeconds, String tokenType) {
        try {
            String header = encodeJson(Map.of("alg", "HS256", "typ", "JWT"));
            String payload = encodeJson(Map.of(
                    "sub", authenticatedUser.id().toString(),
                    "roles", authenticatedUser.roles(),
                    "type", tokenType,
                    "exp", Instant.now().plusSeconds(ttlSeconds).getEpochSecond()
            ));

            String signature = sign(header + "." + payload);
            return header + "." + payload + "." + signature;
        } catch (Exception error) {
            throw new IllegalStateException("Unable to generate token", error);
        }
    }

    private TokenPayload readPayload(String token) throws Exception {
        String[] parts = token.split("\\.");

        if (parts.length != 3) {
            throw new IllegalArgumentException("Malformed token");
        }

        String signedContent = parts[0] + "." + parts[1];
        String expectedSignature = sign(signedContent);

        if (!expectedSignature.equals(parts[2])) {
            throw new IllegalArgumentException("Invalid token signature");
        }

        byte[] payloadBytes = URL_DECODER.decode(parts[1]);
        Map<String, Object> payload = objectMapper.readValue(payloadBytes, MAP_TYPE);

        String sub = String.valueOf(payload.get("sub"));
        Number exp = (Number) payload.get("exp");
        String type = String.valueOf(payload.get("type"));
        @SuppressWarnings("unchecked")
        List<String> roles = (List<String>) payload.getOrDefault("roles", List.of());

        return new TokenPayload(sub, roles, type, exp.longValue());
    }

    private String encodeJson(Map<String, Object> payload) throws Exception {
        return URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
    }

    private String sign(String value) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
        return URL_ENCODER.encodeToString(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
    }

    private record TokenPayload(String sub, List<String> roles, String type, long exp) {
    }
}
