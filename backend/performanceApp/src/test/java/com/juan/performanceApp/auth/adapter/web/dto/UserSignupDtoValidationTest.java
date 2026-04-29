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
}
