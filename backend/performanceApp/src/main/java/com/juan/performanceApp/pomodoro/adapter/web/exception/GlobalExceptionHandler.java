package com.juan.performanceApp.pomodoro.adapter.web.exception;

import com.juan.performanceApp.auth.application.service.auth.InvalidCredentialsException;
import com.juan.performanceApp.auth.application.service.auth.InvalidAccountVerificationTokenException;
import com.juan.performanceApp.auth.application.service.auth.InvalidRefreshTokenException;
import com.juan.performanceApp.auth.application.service.auth.AccountPendingVerificationException;
import com.juan.performanceApp.auth.application.service.auth.AuthRateLimitExceededException;
import com.juan.performanceApp.auth.application.service.auth.ExpiredAccountVerificationTokenException;
import com.juan.performanceApp.auth.application.service.auth.SignupRateLimitExceededException;
import com.juan.performanceApp.notification.application.service.EmailDeliveryFailedException;
import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import jakarta.validation.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<?> handle(ResourceNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "RESOURCE_NOT_FOUND",
                "message", ex.getResource() + " not found",
                "resource", ex.getResource(),
                "id", ex.getIdentifier()
        ));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handle(MethodArgumentNotValidException ex) {
        List<Map<String, String>> fieldErrors = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(this::toFieldError)
                .toList();

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "VALIDATION_ERROR",
                "message", "Request validation failed",
                "fieldErrors", fieldErrors
        ));
    }

    @ExceptionHandler({IllegalArgumentException.class, ConstraintViolationException.class})
    public ResponseEntity<?> handleBadRequest(RuntimeException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "BAD_REQUEST",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<?> handle(InvalidCredentialsException ex) {
        return authErrorResponse(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", ex.getMessage(), "RETRY_LOGIN");
    }

    @ExceptionHandler(InvalidRefreshTokenException.class)
    public ResponseEntity<?> handle(InvalidRefreshTokenException ex) {
        return authErrorResponse(HttpStatus.UNAUTHORIZED, "REFRESH_TOKEN_INVALID", ex.getMessage(), "REAUTHENTICATE");
    }

    @ExceptionHandler(AccountPendingVerificationException.class)
    public ResponseEntity<?> handle(AccountPendingVerificationException ex) {
        return authErrorResponse(
                HttpStatus.FORBIDDEN,
                "ACCOUNT_PENDING_VERIFICATION",
                ex.getMessage(),
                "VERIFY_ACCOUNT"
        );
    }

    @ExceptionHandler(InvalidAccountVerificationTokenException.class)
    public ResponseEntity<?> handle(InvalidAccountVerificationTokenException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "VERIFICATION_TOKEN_INVALID",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(ExpiredAccountVerificationTokenException.class)
    public ResponseEntity<?> handle(ExpiredAccountVerificationTokenException ex) {
        return ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "VERIFICATION_TOKEN_EXPIRED",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(EmailAlreadyInUseException.class)
    public ResponseEntity<?> handle(EmailAlreadyInUseException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "EMAIL_ALREADY_IN_USE",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(SignupRateLimitExceededException.class)
    public ResponseEntity<?> handle(SignupRateLimitExceededException ex) {
        return errorResponse(HttpStatus.TOO_MANY_REQUESTS, "SIGNUP_RATE_LIMITED", ex.getMessage());
    }

    @ExceptionHandler(AuthRateLimitExceededException.class)
    public ResponseEntity<?> handle(AuthRateLimitExceededException ex) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header("Retry-After", String.valueOf(ex.retryAfterSeconds()))
                .body(Map.of(
                        "timestamp", Instant.now().toString(),
                        "errorCode", ex.action().errorCode(),
                        "category", "AUTH_RATE_LIMITED",
                        "action", ex.action().name(),
                        "retryAfterSeconds", ex.retryAfterSeconds(),
                        "message", ex.getMessage()
                ));
    }

    @ExceptionHandler(AuthenticationCredentialsNotFoundException.class)
    public ResponseEntity<?> handle(AuthenticationCredentialsNotFoundException ex) {
        return authErrorResponse(
                HttpStatus.UNAUTHORIZED,
                "AUTHENTICATION_REQUIRED",
                ex.getMessage(),
                "LOGIN"
        );
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> handle(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "ACCESS_DENIED",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> handle(DataIntegrityViolationException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "DATA_INTEGRITY_VIOLATION",
                "message", "The submitted data conflicts with an existing record"
        ));
    }

    @ExceptionHandler(EmailDeliveryFailedException.class)
    public ResponseEntity<?> handle(EmailDeliveryFailedException ex) {
        HttpStatus status = ex.isRetryable() ? HttpStatus.SERVICE_UNAVAILABLE : HttpStatus.BAD_GATEWAY;
        String errorCode = ex.isRetryable() ? "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE" : "EMAIL_DELIVERY_FAILED";

        return ResponseEntity.status(status).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", errorCode,
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleUnexpected(Exception ex) {
        log.error("request.failed reason=unexpected_error", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", "INTERNAL_SERVER_ERROR",
                "message", "An unexpected error occurred"
        ));
    }

    private Map<String, String> toFieldError(FieldError fieldError) {
        Map<String, String> item = new LinkedHashMap<>();
        item.put("field", fieldError.getField());
        item.put("message", fieldError.getDefaultMessage());
        return item;
    }

    private ResponseEntity<Map<String, Object>> errorResponse(HttpStatus status, String errorCode, String message) {
        return ResponseEntity.status(status).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", errorCode,
                "message", message
        ));
    }

    private ResponseEntity<Map<String, Object>> authErrorResponse(
            HttpStatus status,
            String errorCode,
            String message,
            String action
    ) {
        return ResponseEntity.status(status).body(Map.of(
                "timestamp", Instant.now().toString(),
                "errorCode", errorCode,
                "message", message,
                "action", action
        ));
    }
}
