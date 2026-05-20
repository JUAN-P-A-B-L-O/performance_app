package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.auth.application.service.token.TokenService;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtAuthServiceTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void signupCreatesPendingVerificationAccountWithoutIssuingTokens() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        JwtAuthService authService = authService(repository);

        AccountLifecycleResult result = authService.signup("new.user@example.com", "password123");
        User createdUser = repository.findByEmail("new.user@example.com");

        assertEquals(AccountLifecycleState.PENDING_VERIFICATION, result.state());
        assertNotNull(createdUser);
        assertEquals(false, createdUser.isVerified());
        assertTrue(passwordEncoder.matches("password123", createdUser.getPasswordHash()));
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
        JwtAuthService authService = authService(repository);

        assertThrows(
                AccountPendingVerificationException.class,
                () -> authService.login("pending@example.com", "password123")
        );
    }

    @Test
    void verifyMarksPendingUserAsVerifiedSoLoginCanSucceed() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "Pending",
                "pending@example.com",
                passwordEncoder.encode("password123"),
                false
        );
        repository.store(pendingUser);
        JwtAuthService authService = authService(repository);

        AccountLifecycleResult verification = authService.verify("pending@example.com");
        LoginResult loginResult = authService.login("pending@example.com", "password123");

        assertEquals(AccountLifecycleState.VERIFIED, verification.state());
        assertEquals("access-token", loginResult.accessToken());
        assertEquals("refresh-token", loginResult.refreshToken());
    }

    @Test
    void refreshRejectsPendingVerificationUsersEvenWithValidRefreshToken() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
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
                passwordEncoder
        );

        assertThrows(
                AccountPendingVerificationException.class,
                () -> authService.refresh("refresh-token")
        );
    }

    private JwtAuthService authService(InMemoryUserRepository repository) {
        return new JwtAuthService(
                new StubTokenService(UUID.randomUUID()),
                new UserService(repository, passwordEncoder),
                passwordEncoder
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

        private void store(User user) {
            usersByEmail.put(user.getEmail(), user);
        }
    }
}
