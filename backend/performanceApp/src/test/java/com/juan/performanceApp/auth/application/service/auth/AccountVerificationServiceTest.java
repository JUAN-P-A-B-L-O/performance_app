package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.user.domain.model.AccountVerification;
import com.juan.performanceApp.user.domain.repository.AccountVerificationRepositoryI;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AccountVerificationServiceTest {

    @Test
    void issuesPendingVerificationWithLifetimeAndCooldown() {
        InMemoryAccountVerificationRepository repository = new InMemoryAccountVerificationRepository();
        AccountVerificationService service = serviceAt(repository, Instant.parse("2026-05-20T12:00:00Z"), "token-1");
        UUID userId = UUID.randomUUID();

        IssuedAccountVerification issuedVerification = service.issueForNewUser(userId);
        AccountVerification verification = issuedVerification.verification();

        assertEquals(userId, verification.getUserId());
        assertEquals("token-1", issuedVerification.rawToken());
        assertTrue(issuedVerification.deliveryRequired());
        assertNotEquals("token-1", verification.getTokenHash());
        assertEquals(Instant.parse("2026-05-21T12:00:00Z"), verification.getExpiresAt());
        assertEquals(Instant.parse("2026-05-20T12:15:00Z"), verification.getResendAvailableAt());
        assertEquals(verification, repository.findByUserId(userId));
    }

    @Test
    void doesNotReissueVerificationBeforeCooldownOrExpiry() {
        InMemoryAccountVerificationRepository repository = new InMemoryAccountVerificationRepository();
        UUID userId = UUID.randomUUID();
        AccountVerificationService initialService = serviceAt(repository, Instant.parse("2026-05-20T12:00:00Z"), "token-1");
        AccountVerification firstVerification = initialService.issueForNewUser(userId).verification();

        AccountVerificationService secondService = serviceAt(repository, Instant.parse("2026-05-20T12:10:00Z"), "token-2");
        IssuedAccountVerification reusedVerification = secondService.ensureVerificationForPendingUser(userId);

        assertEquals(firstVerification.getTokenHash(), reusedVerification.verification().getTokenHash());
        assertEquals(firstVerification.getExpiresAt(), reusedVerification.verification().getExpiresAt());
        assertEquals(null, reusedVerification.rawToken());
        assertEquals(false, reusedVerification.deliveryRequired());
    }

    @Test
    void reissuesVerificationAfterCooldown() {
        InMemoryAccountVerificationRepository repository = new InMemoryAccountVerificationRepository();
        UUID userId = UUID.randomUUID();
        AccountVerification firstVerification = serviceAt(repository, Instant.parse("2026-05-20T12:00:00Z"), "token-1")
                .issueForNewUser(userId)
                .verification();

        IssuedAccountVerification reissuedVerification = serviceAt(repository, Instant.parse("2026-05-20T12:16:00Z"), "token-2")
                .ensureVerificationForPendingUser(userId);

        assertNotEquals(firstVerification.getTokenHash(), reissuedVerification.verification().getTokenHash());
        assertEquals("token-2", reissuedVerification.rawToken());
        assertTrue(reissuedVerification.deliveryRequired());
        assertEquals(Instant.parse("2026-05-21T12:16:00Z"), reissuedVerification.verification().getExpiresAt());
        assertEquals(Instant.parse("2026-05-20T12:31:00Z"), reissuedVerification.verification().getResendAvailableAt());
    }

    @Test
    void consumesValidTokenOnce() {
        InMemoryAccountVerificationRepository repository = new InMemoryAccountVerificationRepository();
        UUID userId = UUID.randomUUID();
        serviceAt(repository, Instant.parse("2026-05-20T12:00:00Z"), "token-1").issueForNewUser(userId);

        AccountVerification consumedVerification = serviceAt(repository, Instant.parse("2026-05-20T12:05:00Z"), "unused")
                .consume(userId, "token-1");

        assertNotNull(consumedVerification.getConsumedAt());
        assertEquals(Instant.parse("2026-05-20T12:05:00Z"), consumedVerification.getConsumedAt());
    }

    @Test
    void rejectsExpiredToken() {
        InMemoryAccountVerificationRepository repository = new InMemoryAccountVerificationRepository();
        UUID userId = UUID.randomUUID();
        serviceAt(repository, Instant.parse("2026-05-20T12:00:00Z"), "token-1").issueForNewUser(userId);

        assertThrows(
                ExpiredAccountVerificationTokenException.class,
                () -> serviceAt(repository, Instant.parse("2026-05-21T12:00:00Z"), "unused").consume(userId, "token-1")
        );
    }

    @Test
    void rejectsInvalidToken() {
        InMemoryAccountVerificationRepository repository = new InMemoryAccountVerificationRepository();
        UUID userId = UUID.randomUUID();
        serviceAt(repository, Instant.parse("2026-05-20T12:00:00Z"), "token-1").issueForNewUser(userId);

        assertThrows(
                InvalidAccountVerificationTokenException.class,
                () -> serviceAt(repository, Instant.parse("2026-05-20T12:01:00Z"), "unused").consume(userId, "wrong-token")
        );
    }

    @Test
    void consumedVerificationCanBeReissuedImmediately() {
        InMemoryAccountVerificationRepository repository = new InMemoryAccountVerificationRepository();
        UUID userId = UUID.randomUUID();
        serviceAt(repository, Instant.parse("2026-05-20T12:00:00Z"), "token-1").issueForNewUser(userId);
        serviceAt(repository, Instant.parse("2026-05-20T12:01:00Z"), "unused").consume(userId, "token-1");

        IssuedAccountVerification reissued = serviceAt(repository, Instant.parse("2026-05-20T12:02:00Z"), "token-2")
                .ensureVerificationForPendingUser(userId);

        assertTrue(reissued.verification().matches("token-2"));
    }

    private static AccountVerificationService serviceAt(
            InMemoryAccountVerificationRepository repository,
            Instant now,
            String nextToken
    ) {
        return new AccountVerificationService(
                repository,
                () -> nextToken,
                Clock.fixed(now, ZoneOffset.UTC)
        );
    }

    private static final class InMemoryAccountVerificationRepository implements AccountVerificationRepositoryI {
        private final Map<UUID, AccountVerification> verifications = new HashMap<>();

        @Override
        public AccountVerification findByUserId(UUID userId) {
            return verifications.get(userId);
        }

        @Override
        public AccountVerification save(AccountVerification accountVerification) {
            verifications.put(accountVerification.getUserId(), accountVerification);
            return accountVerification;
        }
    }
}
