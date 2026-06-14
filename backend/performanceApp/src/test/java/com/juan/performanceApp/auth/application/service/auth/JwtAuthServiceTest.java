package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.auth.application.service.token.TokenService;
import com.juan.performanceApp.notification.application.service.EmailDeliveryFailedException;
import com.juan.performanceApp.notification.application.service.VerificationEmailCommand;
import com.juan.performanceApp.notification.application.service.VerificationEmailSender;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.model.AccountVerification;
import com.juan.performanceApp.user.domain.repository.AccountVerificationRepositoryI;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtAuthServiceTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final Instant now = Instant.parse("2026-05-20T12:00:00Z");

    @Test
    void signupCreatesPendingVerificationAccountWithoutIssuingTokens() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        RecordingVerificationEmailSender emailSender = new RecordingVerificationEmailSender();
        JwtAuthService authService = authService(repository, verificationRepository, emailSender);

        AccountLifecycleResult result = authService.signup("new.user@example.com", "password123");
        User createdUser = repository.findByEmail("new.user@example.com");
        AccountVerification verification = verificationRepository.findByUserId(createdUser.getId());

        assertEquals(AccountLifecycleState.PENDING_VERIFICATION, result.state());
        assertNotNull(createdUser);
        assertEquals(false, createdUser.isVerified());
        assertTrue(passwordEncoder.matches("password123", createdUser.getPasswordHash()));
        assertNotNull(verification);
        assertEquals("new.user@example.com", emailSender.lastCommand.recipientEmail());
        assertEquals(createdUser.getId(), emailSender.lastCommand.userId());
        assertEquals("generated-verification-token", emailSender.lastCommand.verificationToken());
        assertEquals(verification.getExpiresAt(), emailSender.lastCommand.expiresAt());
        assertEquals(verification.getResendAvailableAt(), emailSender.lastCommand.resendAvailableAt());
    }

    @Test
    void loginRejectsPendingVerificationUsers() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "Pending",
                "pending@example.com",
                passwordEncoder.encode("password123"),
                false
        );
        repository.store(pendingUser);
        JwtAuthService authService = authService(repository, new InMemoryAccountVerificationRepository(), new RecordingVerificationEmailSender());

        assertThrows(
                AccountPendingVerificationException.class,
                () -> authService.login("pending@example.com", "password123")
        );
    }

    @Test
    void verifyMarksPendingUserAsVerifiedSoLoginCanSucceed() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "Pending",
                "pending@example.com",
                passwordEncoder.encode("password123"),
                false
        );
        repository.store(pendingUser);
        verificationRepository.save(AccountVerification.issue(
                pendingUser.getId(),
                "verification-token",
                now.plus(AccountVerificationService.TOKEN_LIFETIME),
                now.plus(AccountVerificationService.RESEND_COOLDOWN)
        ));
        JwtAuthService authService = authService(repository, verificationRepository, new RecordingVerificationEmailSender());

        AccountLifecycleResult verification = authService.verify("pending@example.com", "verification-token");
        LoginResult loginResult = authService.login("pending@example.com", "password123");

        assertEquals(AccountLifecycleState.VERIFIED, verification.state());
        assertEquals("access-token", loginResult.accessToken());
        assertEquals("refresh-token", loginResult.refreshToken());
    }

    @Test
    void refreshRejectsPendingVerificationUsersEvenWithValidRefreshToken() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "Pending",
                "pending@example.com",
                passwordEncoder.encode("password123"),
                false
        );
        repository.store(pendingUser);
        StubTokenService tokenService = new StubTokenService(pendingUser.getId());
        JwtAuthService authService = new JwtAuthService(
                tokenService,
                new UserService(repository, passwordEncoder),
                accountVerificationService(verificationRepository),
                new RecordingVerificationEmailSender(),
                passwordEncoder
        );

        assertThrows(
                AccountPendingVerificationException.class,
                () -> authService.refresh("refresh-token")
        );
    }

    @Test
    void refreshRejectsMissingUsersInsteadOfRestoringSession() {
        JwtAuthService authService = new JwtAuthService(
                new StubTokenService(UUID.randomUUID()),
                new UserService(new InMemoryUserRepository(), passwordEncoder),
                accountVerificationService(new InMemoryAccountVerificationRepository()),
                new RecordingVerificationEmailSender(),
                passwordEncoder
        );

        assertThrows(
                InvalidRefreshTokenException.class,
                () -> authService.refresh("refresh-token")
        );
    }

    @Test
    void verifyReturnsVerifiedStateWhenUserIsAlreadyVerified() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        User verifiedUser = User.existing(
                UUID.randomUUID(),
                "Verified",
                "verified@example.com",
                passwordEncoder.encode("password123"),
                true
        );
        repository.store(verifiedUser);
        JwtAuthService authService = authService(repository, verificationRepository, new RecordingVerificationEmailSender());

        AccountLifecycleResult result = authService.verify("verified@example.com", "any-token");

        assertEquals(AccountLifecycleState.VERIFIED, result.state());
        assertEquals("verified@example.com", result.email());
    }

    @Test
    void verifyRejectsExpiredTokenForPendingUser() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "Pending",
                "pending@example.com",
                passwordEncoder.encode("password123"),
                false
        );
        repository.store(pendingUser);
        verificationRepository.save(AccountVerification.issue(
                pendingUser.getId(),
                "verification-token",
                now.minusSeconds(1),
                now.minusSeconds(1)
        ));
        JwtAuthService authService = authService(repository, verificationRepository, new RecordingVerificationEmailSender());

        assertThrows(
                ExpiredAccountVerificationTokenException.class,
                () -> authService.verify("pending@example.com", "verification-token")
        );
    }

    @Test
    void signupForExistingPendingUserKeepsPendingStateAndReusesAccount() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        RecordingVerificationEmailSender emailSender = new RecordingVerificationEmailSender();
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "Pending",
                "pending@example.com",
                passwordEncoder.encode("password123"),
                false
        );
        repository.store(pendingUser);
        verificationRepository.save(AccountVerification.issue(
                pendingUser.getId(),
                "existing-token",
                now.plus(AccountVerificationService.TOKEN_LIFETIME),
                now.plus(AccountVerificationService.RESEND_COOLDOWN)
        ));
        JwtAuthService authService = authService(repository, verificationRepository, emailSender);

        AccountLifecycleResult result = authService.signup("pending@example.com", "password123");

        assertEquals(AccountLifecycleState.PENDING_VERIFICATION, result.state());
        assertEquals(1, repository.count());
        assertEquals(null, emailSender.lastCommand);
    }

    @Test
    void signupForExistingPendingUserAfterCooldownResendsVerificationEmail() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        RecordingVerificationEmailSender emailSender = new RecordingVerificationEmailSender();
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "Pending",
                "pending@example.com",
                passwordEncoder.encode("password123"),
                false
        );
        repository.store(pendingUser);
        verificationRepository.save(AccountVerification.issue(
                pendingUser.getId(),
                "existing-token",
                now.plus(AccountVerificationService.TOKEN_LIFETIME),
                now.minusSeconds(1)
        ));
        JwtAuthService authService = authService(repository, verificationRepository, emailSender);

        AccountLifecycleResult result = authService.signup("pending@example.com", "password123");
        AccountVerification reissuedVerification = verificationRepository.findByUserId(pendingUser.getId());

        assertEquals(AccountLifecycleState.PENDING_VERIFICATION, result.state());
        assertEquals("pending@example.com", emailSender.lastCommand.recipientEmail());
        assertEquals(pendingUser.getId(), emailSender.lastCommand.userId());
        assertEquals("generated-verification-token", emailSender.lastCommand.verificationToken());
        assertEquals(reissuedVerification.getExpiresAt(), emailSender.lastCommand.expiresAt());
        assertEquals(reissuedVerification.getResendAvailableAt(), emailSender.lastCommand.resendAvailableAt());
    }

    @Test
    void signupPropagatesControlledEmailDeliveryFailures() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        InMemoryAccountVerificationRepository verificationRepository = new InMemoryAccountVerificationRepository();
        JwtAuthService authService = authService(
                repository,
                verificationRepository,
                command -> {
                    throw new EmailDeliveryFailedException("Email delivery is temporarily unavailable", true);
                }
        );

        assertThrows(
                EmailDeliveryFailedException.class,
                () -> authService.signup("new.user@example.com", "password123")
        );
    }

    private JwtAuthService authService(
            InMemoryUserRepository repository,
            InMemoryAccountVerificationRepository verificationRepository,
            VerificationEmailSender verificationEmailSender
    ) {
        return new JwtAuthService(
                new StubTokenService(UUID.randomUUID()),
                new UserService(repository, passwordEncoder),
                accountVerificationService(verificationRepository),
                verificationEmailSender,
                passwordEncoder
        );
    }

    private AccountVerificationService accountVerificationService(
            InMemoryAccountVerificationRepository verificationRepository
    ) {
        return new AccountVerificationService(
                verificationRepository,
                () -> "generated-verification-token",
                Clock.fixed(now, ZoneOffset.UTC)
        );
    }

    private static final class StubTokenService implements TokenService {
        private final UUID userId;

        private StubTokenService(UUID userId) {
            this.userId = userId;
        }

        @Override
        public String generateAccessToken(AuthenticatedUser authenticatedUser) {
            return "access-token";
        }

        @Override
        public String generateRefreshToken(AuthenticatedUser authenticatedUser) {
            return "refresh-token";
        }

        @Override
        public long getAccessTokenExpiresInSeconds() {
            return 900L;
        }

        @Override
        public long getRefreshTokenExpiresInSeconds() {
            return 3600L;
        }

        @Override
        public Boolean valitadeToken(String token) {
            return true;
        }

        @Override
        public Boolean validateRefreshToken(String token) {
            return true;
        }

        @Override
        public AuthenticatedUser parse(String token) {
            return new AuthenticatedUser(userId, java.util.List.of("USER"));
        }

        @Override
        public AuthenticatedUser parseRefreshToken(String token) {
            return new AuthenticatedUser(userId, java.util.List.of("USER"));
        }
    }

    private static final class InMemoryUserRepository implements UserRepositoryI {
        private final Map<String, User> usersByEmail = new HashMap<>();

        @Override
        public User findByEmail(String email) {
            return usersByEmail.get(email);
        }

        @Override
        public User findById(UUID id) {
            return usersByEmail.values().stream()
                    .filter(user -> id.equals(user.getId()))
                    .findFirst()
                    .orElse(null);
        }

        @Override
        public User create(User user) {
            User createdUser = User.existing(
                    UUID.randomUUID(),
                    user.getName(),
                    user.getEmail(),
                    user.getPasswordHash(),
                    user.isVerified()
            );
            usersByEmail.put(createdUser.getEmail(), createdUser);
            return createdUser;
        }

        @Override
        public User verifyByEmail(String email) {
            User user = usersByEmail.get(email);

            if (user == null) {
                return null;
            }

            User verifiedUser = User.existing(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getPasswordHash(),
                    true
            );
            usersByEmail.put(email, verifiedUser);
            return verifiedUser;
        }

        @Override
        public User verifyById(UUID id) {
            User user = findById(id);

            if (user == null) {
                return null;
            }

            User verifiedUser = User.existing(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getPasswordHash(),
                    true
            );
            usersByEmail.put(user.getEmail(), verifiedUser);
            return verifiedUser;
        }

        private void store(User user) {
            usersByEmail.put(user.getEmail(), user);
        }

        private int count() {
            return usersByEmail.size();
        }
    }

    private static final class InMemoryAccountVerificationRepository implements AccountVerificationRepositoryI {
        private final Map<UUID, AccountVerification> verificationsByUserId = new HashMap<>();

        @Override
        public AccountVerification findByUserId(UUID userId) {
            return verificationsByUserId.get(userId);
        }

        @Override
        public AccountVerification save(AccountVerification accountVerification) {
            verificationsByUserId.put(accountVerification.getUserId(), accountVerification);
            return accountVerification;
        }
    }

    private static final class RecordingVerificationEmailSender implements VerificationEmailSender {
        private VerificationEmailCommand lastCommand;

        @Override
        public void sendVerificationEmail(VerificationEmailCommand command) {
            this.lastCommand = command;
        }
    }
}
