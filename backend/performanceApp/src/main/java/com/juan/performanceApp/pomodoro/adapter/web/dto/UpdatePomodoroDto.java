package com.juan.performanceApp.pomodoro.adapter.web.dto;

import jakarta.validation.constraints.Min;

import java.util.UUID;

public record UpdatePomodoroDto(
        @Min(value = 0, message = "elapsedSeconds must be greater than or equal to 0")
        Integer elapsedSeconds,
        UUID pomodoroGroupId
) {
}
