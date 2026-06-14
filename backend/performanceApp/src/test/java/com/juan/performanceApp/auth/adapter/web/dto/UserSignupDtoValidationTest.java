package com.juan.performanceApp.auth.adapter.web.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserSignupDtoValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void acceptsValidEmailAndStrongPassword() {
        UserSignupDto dto = new UserSignupDto("user@example.com", "secret123");

        assertTrue(validator.validate(dto).isEmpty());
    }

    @Test
    void rejectsInvalidEmailAndWeakPassword() {
        UserSignupDto dto = new UserSignupDto("not-an-email", "short");

        Set<String> invalidFields = validator.validate(dto)
                .stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(java.util.stream.Collectors.toSet());

        assertEquals(Set.of("email", "password"), invalidFields);
    }

    @Test
    void rejectsPasswordWithoutLetterOrNumber() {
        UserSignupDto lettersOnlyDto = new UserSignupDto("user@example.com", "password");
        UserSignupDto digitsOnlyDto = new UserSignupDto("user@example.com", "12345678");

        Set<String> lettersOnlyInvalidFields = validator.validate(lettersOnlyDto)
                .stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(java.util.stream.Collectors.toSet());

        Set<String> digitsOnlyInvalidFields = validator.validate(digitsOnlyDto)
                .stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(java.util.stream.Collectors.toSet());

        assertEquals(Set.of("password"), lettersOnlyInvalidFields);
        assertEquals(Set.of("password"), digitsOnlyInvalidFields);
    }
}
