package com.juan.performanceApp.auth.adapter.web.controller;

import com.juan.performanceApp.auth.adapter.web.dto.AuthenticatedUserResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.AccountLifecycleResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.LoginResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.RefreshTokenRequestDto;
import com.juan.performanceApp.auth.adapter.web.dto.UserSignupDto;
import com.juan.performanceApp.auth.adapter.web.dto.VerifyAccountDto;
import com.juan.performanceApp.auth.application.service.auth.AccountLifecycleResult;
import com.juan.performanceApp.auth.application.service.auth.AccountLifecycleState;
import com.juan.performanceApp.auth.application.service.auth.AccountPendingVerificationException;
import com.juan.performanceApp.auth.application.service.auth.AuthService;
import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.auth.application.service.auth.LoginResult;
import com.juan.performanceApp.auth.application.service.auth.SignupRateLimiter;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AuthControllerTest {

    @Test
    void signupUsesForwardedClientAddressAndReturnsCreatedResponse() {
        RecordingAuthService authService = new RecordingAuthService();
        RecordingSignupRateLimiter signupRateLimiter = new RecordingSignupRateLimiter();
        AuthController controller = new AuthController(
                authService,
                signupRateLimiter,
                new StubCurrentAuthenticatedUserProvider(),
                emptyUserService()
        );
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Forwarded-For", "203.0.113.10, 70.41.3.18");
        request.setRemoteAddr("127.0.0.1");

        ResponseEntity<AccountLifecycleResponseDto> response = controller.signup(
                new UserSignupDto("user@example.com", "secret123"),
                request
        );

        assertEquals("203.0.113.10", signupRateLimiter.lastClientKey);
        assertEquals("user@example.com", authService.lastSignupEmail);
        assertEquals("secret123", authService.lastSignupPassword);
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertEquals("user@example.com", response.getBody().email());
        assertEquals(AccountLifecycleState.PENDING_VERIFICATION, response.getBody().state());
    }

    @Test
    void signupFallsBackToRemoteAddressWhenForwardedHeaderIsMissing() {
        RecordingAuthService authService = new RecordingAuthService();
        RecordingSignupRateLimiter signupRateLimiter = new RecordingSignupRateLimiter();
        AuthController controller = new AuthController(
                authService,
                signupRateLimiter,
                new StubCurrentAuthenticatedUserProvider(),
                emptyUserService()
        );
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("198.51.100.25");

        controller.signup(new UserSignupDto("user@example.com", "secret123"), request);

        assertEquals("198.51.100.25", signupRateLimiter.lastClientKey);
    }

    @Test
    void meReturnsAuthenticatedUserProfile() {
        UUID userId = UUID.randomUUID();
        RecordingUserService userService = new RecordingUserService(
                User.existing(userId, "Jane", "jane@example.com", "encoded123")
        );
        AuthController controller = new AuthController(
                new RecordingAuthService(),
                new RecordingSignupRateLimiter(),
                new StubCurrentAuthenticatedUserProvider(userId),
                userService
        );

        ResponseEntity<AuthenticatedUserResponseDto> response = controller.me();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(userId, userService.lastRequestedUserId);
        assertEquals(userId, response.getBody().id());
        assertEquals("Jane", response.getBody().name());
        assertEquals("jane@example.com", response.getBody().email());
    }

    @Test
    void meRejectsPendingVerificationUsers() {
        UUID userId = UUID.randomUUID();
        RecordingUserService userService = new RecordingUserService(
                User.existing(userId, "Jane", "jane@example.com", "encoded123", false)
        );
        AuthController controller = new AuthController(
                new RecordingAuthService(),
                new RecordingSignupRateLimiter(),
                new StubCurrentAuthenticatedUserProvider(userId),
                userService
        );

        assertThrows(AccountPendingVerificationException.class, controller::me);
    }

    @Test
    void refreshDelegatesRefreshTokenAndReturnsOkResponse() {
        RecordingAuthService authService = new RecordingAuthService();
        AuthController controller = new AuthController(
                authService,
                new RecordingSignupRateLimiter(),
                new StubCurrentAuthenticatedUserProvider(),
                emptyUserService()
        );

        ResponseEntity<LoginResponseDto> response = controller.refresh(new RefreshTokenRequestDto("refresh-token"));

        assertEquals("refresh-token", authService.lastRefreshToken);
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("access-token", response.getBody().accessToken());
        assertEquals("refresh-token", response.getBody().refreshToken());
    }

    @Test
    void verifyDelegatesEmailAndReturnsVerifiedState() {
        RecordingAuthService authService = new RecordingAuthService();
        AuthController controller = new AuthController(
                authService,
                new RecordingSignupRateLimiter(),
                new StubCurrentAuthenticatedUserProvider(),
                emptyUserService()
        );

        ResponseEntity<AccountLifecycleResponseDto> response = controller.verify(
                new VerifyAccountDto("user@example.com", "verification-token")
        );

        assertEquals("user@example.com", authService.lastVerifyEmail);
        assertEquals("verification-token", authService.lastVerifyToken);
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(AccountLifecycleState.VERIFIED, response.getBody().state());
    }

    private static UserService emptyUserService() {
        return new RecordingUserService(null);
    }

    private static final class StubCurrentAuthenticatedUserProvider extends CurrentAuthenticatedUserProvider {
        private final UUID userId;

        private StubCurrentAuthenticatedUserProvider() {
            this(UUID.randomUUID());
        }

        private StubCurrentAuthenticatedUserProvider(UUID userId) {
            this.userId = userId;
        }

        @Override
        public UUID requireUserId() {
            return userId;
        }
    }

    private static final class RecordingAuthService implements AuthService {
        private String lastSignupEmail;
        private String lastSignupPassword;
        private String lastRefreshToken;
        private String lastVerifyEmail;
        private String lastVerifyToken;

        @Override
        public LoginResult login(String email, String password) {
            return null;
        }

        @Override
        public AccountLifecycleResult signup(String email, String password) {
            this.lastSignupEmail = email;
            this.lastSignupPassword = password;
            return new AccountLifecycleResult(email, AccountLifecycleState.PENDING_VERIFICATION);
        }

        @Override
        public AccountLifecycleResult verify(String email, String token) {
            this.lastVerifyEmail = email;
            this.lastVerifyToken = token;
            return new AccountLifecycleResult(email, AccountLifecycleState.VERIFIED);
        }

        @Override
        public LoginResult refresh(String refreshToken) {
            this.lastRefreshToken = refreshToken;
            return new LoginResult("access-token", 900L, "refresh-token", 3600L);
        }
    }

    private static final class RecordingSignupRateLimiter extends SignupRateLimiter {
        private String lastClientKey;

        @Override
        public void checkLimit(String clientKey) {
            this.lastClientKey = clientKey;
        }
    }

    private static final class RecordingUserService extends UserService {
        private final User user;
        private UUID lastRequestedUserId;

        private RecordingUserService(User user) {
            super(new InMemoryUserRepository(user), NoOpPasswordEncoder.getInstance());
            this.user = user;
        }

        @Override
        public User findUserById(UUID userId) {
            this.lastRequestedUserId = userId;
            return user;
        }
    }

    private static final class InMemoryUserRepository implements com.juan.performanceApp.user.domain.repository.UserRepositoryI {
        private final User user;

        private InMemoryUserRepository(User user) {
            this.user = user;
        }

        @Override
        public User findByEmail(String email) {
            return user;
        }

        @Override
        public User findById(UUID id) {
            return user;
        }

        @Override
        public User create(User user) {
            return user;
        }

        @Override
        public User verifyByEmail(String email) {
            return user;
        }

        @Override
        public User verifyById(UUID id) {
            return user;
        }
    }
}
