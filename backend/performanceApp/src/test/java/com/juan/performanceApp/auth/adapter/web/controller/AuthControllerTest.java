package com.juan.performanceApp.auth.adapter.web.controller;

import com.juan.performanceApp.auth.adapter.web.dto.LoginResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.UserSignupDto;
import com.juan.performanceApp.auth.application.service.auth.AuthService;
import com.juan.performanceApp.auth.application.service.auth.LoginResult;
import com.juan.performanceApp.auth.application.service.auth.SignupRateLimiter;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AuthControllerTest {

    @Test
    void signupUsesForwardedClientAddressAndReturnsCreatedResponse() {
        RecordingAuthService authService = new RecordingAuthService();
        RecordingSignupRateLimiter signupRateLimiter = new RecordingSignupRateLimiter();
        AuthController controller = new AuthController(authService, signupRateLimiter);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Forwarded-For", "203.0.113.10, 70.41.3.18");
        request.setRemoteAddr("127.0.0.1");

        ResponseEntity<LoginResponseDto> response = controller.signup(
                new UserSignupDto("user@example.com", "secret123"),
                request
        );

        assertEquals("203.0.113.10", signupRateLimiter.lastClientKey);
        assertEquals("user@example.com", authService.lastSignupEmail);
        assertEquals("secret123", authService.lastSignupPassword);
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertEquals("access-token", response.getBody().accessToken());
        assertEquals("refresh-token", response.getBody().refreshToken());
    }

    @Test
    void signupFallsBackToRemoteAddressWhenForwardedHeaderIsMissing() {
        RecordingAuthService authService = new RecordingAuthService();
        RecordingSignupRateLimiter signupRateLimiter = new RecordingSignupRateLimiter();
        AuthController controller = new AuthController(authService, signupRateLimiter);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("198.51.100.25");

        controller.signup(new UserSignupDto("user@example.com", "secret123"), request);

        assertEquals("198.51.100.25", signupRateLimiter.lastClientKey);
    }

    private static final class RecordingAuthService implements AuthService {
        private String lastSignupEmail;
        private String lastSignupPassword;

        @Override
        public LoginResult login(String email, String password) {
            return null;
        }

        @Override
        public LoginResult signup(String email, String password) {
            this.lastSignupEmail = email;
            this.lastSignupPassword = password;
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
}
