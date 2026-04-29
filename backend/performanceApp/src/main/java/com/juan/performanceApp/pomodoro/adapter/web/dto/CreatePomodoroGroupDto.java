package com.juan.performanceApp.pomodoro.adapter.web.dto;

import jakarta.validation.constraints.NotBlank;

public record CreatePomodoroGroupDto(
        @NotBlank String name,
        @NotBlank String description
) {
}
