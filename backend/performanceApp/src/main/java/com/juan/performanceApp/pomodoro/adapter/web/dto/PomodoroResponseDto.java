package com.juan.performanceApp.pomodoro.adapter.web.dto;

import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;

import java.time.Instant;
import java.util.UUID;

public record PomodoroResponseDto(
        UUID id,
        int minutes,
        PomodoroType type,
        Instant date,
        UUID pomodoroGroupId,
        Instant finishedAt,
        Integer elapsedSeconds,
        PomodoroStatus status
) {
}
