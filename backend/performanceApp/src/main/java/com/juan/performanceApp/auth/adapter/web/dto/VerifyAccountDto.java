package com.juan.performanceApp.auth.adapter.web.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record VerifyAccountDto(
        @Email @NotBlank String email,
        @NotBlank String token
) {
}
