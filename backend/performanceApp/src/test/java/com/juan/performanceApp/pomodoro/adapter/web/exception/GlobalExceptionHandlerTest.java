package com.juan.performanceApp.pomodoro.adapter.web.exception;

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
    }
}
