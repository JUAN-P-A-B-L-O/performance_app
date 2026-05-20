package com.juan.performanceApp.user.domain.model;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Objects;
import java.util.UUID;

public final class AccountVerification {
    private final UUID userId;
    private final String tokenHash;
    private final Instant expiresAt;
    private final Instant consumedAt;
    private final Instant resendAvailableAt;

    private AccountVerification(
            UUID userId,
            String tokenHash,
            Instant expiresAt,
            Instant consumedAt,
            Instant resendAvailableAt
    ) {
        this.userId = Objects.requireNonNull(userId, "userId");
        this.tokenHash = requireNotBlank(tokenHash, "tokenHash");
        this.expiresAt = Objects.requireNonNull(expiresAt, "expiresAt");
        this.consumedAt = consumedAt;
        this.resendAvailableAt = Objects.requireNonNull(resendAvailableAt, "resendAvailableAt");
    }

    public static AccountVerification issue(
            UUID userId,
            String rawToken,
            Instant expiresAt,
            Instant resendAvailableAt
    ) {
        return new AccountVerification(
                userId,
                hashToken(rawToken),
                expiresAt,
                null,
                resendAvailableAt
        );
    }

    public static AccountVerification existing(
            UUID userId,
            String tokenHash,
            Instant expiresAt,
            Instant consumedAt,
            Instant resendAvailableAt
    ) {
        return new AccountVerification(userId, tokenHash, expiresAt, consumedAt, resendAvailableAt);
    }

    public UUID getUserId() {
        return userId;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getConsumedAt() {
        return consumedAt;
    }

    public Instant getResendAvailableAt() {
        return resendAvailableAt;
    }

    public boolean isConsumed() {
        return consumedAt != null;
    }

    public boolean isExpiredAt(Instant now) {
        return !expiresAt.isAfter(Objects.requireNonNull(now, "now"));
    }

    public boolean canBeReissuedAt(Instant now) {
        Instant timestamp = Objects.requireNonNull(now, "now");
        return isConsumed() || isExpiredAt(timestamp) || !timestamp.isBefore(resendAvailableAt);
    }

    public boolean matches(String rawToken) {
        return tokenHash.equals(hashToken(rawToken));
    }

    public AccountVerification reissue(
            String rawToken,
            Instant expiresAt,
            Instant resendAvailableAt
    ) {
        return issue(userId, rawToken, expiresAt, resendAvailableAt);
    }

    public AccountVerification consume(Instant consumedAt) {
        return new AccountVerification(
                userId,
                tokenHash,
                expiresAt,
                Objects.requireNonNull(consumedAt, "consumedAt"),
                resendAvailableAt
        );
    }

    private static String hashToken(String rawToken) {
        String normalizedToken = requireNotBlank(rawToken, "token");

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashedBytes = digest.digest(normalizedToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashedBytes);
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 algorithm is required", error);
        }
    }

    private static String requireNotBlank(String value, String field) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(field + " must not be blank");
        }

        return value;
    }
}
