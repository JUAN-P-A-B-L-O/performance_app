package com.juan.performanceApp.user.adapter.web.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record UserDto (
    @NotBlank String name,
    @Email @NotBlank String email,
    @Min(0) int age,
    @NotBlank String password
)
{}
