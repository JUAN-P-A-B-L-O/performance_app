package com.juan.performanceApp.pomodoro.adapter.web.exception;

import com.juan.performanceApp.auth.application.service.auth.SignupRateLimitExceededException;
import com.juan.performanceApp.auth.application.service.auth.AccountPendingVerificationException;
import com.juan.performanceApp.auth.application.service.auth.AuthRateLimitExceededException;
import com.juan.performanceApp.auth.application.service.auth.AuthSensitiveAction;
import com.juan.performanceApp.auth.application.service.auth.ExpiredAccountVerificationTokenException;
import com.juan.performanceApp.auth.application.service.auth.InvalidCredentialsException;
import com.juan.performanceApp.auth.application.service.auth.InvalidAccountVerificationTokenException;
import com.juan.performanceApp.auth.application.service.auth.InvalidRefreshTokenException;
import com.juan.performanceApp.notification.application.service.EmailDeliveryFailedException;
import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapsMissingAuthenticationToUnauthorizedResponse() {
        ResponseEntity<?> response = handler.handle(
                new AuthenticationCredentialsNotFoundException("Authentication is required")
        );

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("AUTHENTICATION_REQUIRED", body.get("errorCode"));
        assertEquals("Authentication is required", body.get("message"));
        assertEquals("LOGIN", body.get("action"));
    }

    @Test
    void mapsInvalidCredentialsToUnauthorizedResponse() {
        ResponseEntity<?> response = handler.handle(new InvalidCredentialsException());

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("INVALID_CREDENTIALS", body.get("errorCode"));
        assertEquals("Invalid credentials", body.get("message"));
        assertEquals("RETRY_LOGIN", body.get("action"));
    }

    @Test
    void mapsDuplicateEmailToConflictResponse() {
        ResponseEntity<?> response = handler.handle(new EmailAlreadyInUseException());

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("EMAIL_ALREADY_IN_USE", body.get("errorCode"));
    }

    @Test
    void mapsSignupRateLimitToTooManyRequestsResponse() {
        ResponseEntity<?> response = handler.handle(new SignupRateLimitExceededException());

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("SIGNUP_RATE_LIMITED", body.get("errorCode"));
    }

    @Test
    void mapsPendingVerificationToForbiddenResponse() {
        ResponseEntity<?> response = handler.handle(new AccountPendingVerificationException());

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("ACCOUNT_PENDING_VERIFICATION", body.get("errorCode"));
        assertEquals("Account verification is required before signing in", body.get("message"));
        assertEquals("VERIFY_ACCOUNT", body.get("action"));
    }

    @Test
    void mapsInvalidVerificationTokenToBadRequestResponse() {
        ResponseEntity<?> response = handler.handle(new InvalidAccountVerificationTokenException());

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("VERIFICATION_TOKEN_INVALID", body.get("errorCode"));
        assertEquals("Verification token is invalid", body.get("message"));
    }

    @Test
    void mapsExpiredVerificationTokenToGoneResponse() {
        ResponseEntity<?> response = handler.handle(new ExpiredAccountVerificationTokenException());

        assertEquals(HttpStatus.GONE, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("VERIFICATION_TOKEN_EXPIRED", body.get("errorCode"));
        assertEquals("Verification token has expired", body.get("message"));
    }

    @Test
    void mapsInvalidRefreshTokenToUnauthorizedResponse() {
        ResponseEntity<?> response = handler.handle(new InvalidRefreshTokenException());

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("REFRESH_TOKEN_INVALID", body.get("errorCode"));
        assertEquals("Refresh token is invalid or expired", body.get("message"));
        assertEquals("REAUTHENTICATE", body.get("action"));
    }

    @Test
    void mapsGenericAuthRateLimitToRetryableResponse() {
        ResponseEntity<?> response = handler.handle(new AuthRateLimitExceededException(AuthSensitiveAction.LOGIN, 42));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, response.getStatusCode());
        assertEquals("42", response.getHeaders().getFirst("Retry-After"));

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("LOGIN_RATE_LIMITED", body.get("errorCode"));
        assertEquals("AUTH_RATE_LIMITED", body.get("category"));
        assertEquals("LOGIN", body.get("action"));
        assertEquals(42L, body.get("retryAfterSeconds"));
    }

    @Test
    void mapsIllegalArgumentExceptionsToBadRequestResponse() {
        ResponseEntity<?> response = handler.handleBadRequest(
                new IllegalArgumentException("PomodoroGroupId cannot be null")
        );

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("BAD_REQUEST", body.get("errorCode"));
        assertEquals("PomodoroGroupId cannot be null", body.get("message"));
    }

    @Test
    void mapsRetryableEmailDeliveryFailureToServiceUnavailable() {
        ResponseEntity<?> response = handler.handle(
                new EmailDeliveryFailedException("Email delivery is temporarily unavailable", true)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE", body.get("errorCode"));
    }

    @Test
    void mapsNonRetryableEmailDeliveryFailureToBadGateway() {
        ResponseEntity<?> response = handler.handle(
                new EmailDeliveryFailedException("Email provider authentication failed", false)
        );

        assertEquals(HttpStatus.BAD_GATEWAY, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("EMAIL_DELIVERY_FAILED", body.get("errorCode"));
    }

    @Test
    void mapsUnexpectedFailuresToInternalServerErrorWithoutAuthenticationSemantics() {
        ResponseEntity<?> response = handler.handleUnexpected(new RuntimeException("database failure"));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertEquals("INTERNAL_SERVER_ERROR", body.get("errorCode"));
        assertEquals("An unexpected error occurred", body.get("message"));
    }
}
