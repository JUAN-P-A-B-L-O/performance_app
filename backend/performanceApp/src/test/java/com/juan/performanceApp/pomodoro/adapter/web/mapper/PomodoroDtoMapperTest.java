package com.juan.performanceApp.pomodoro.adapter.web.mapper;

import com.juan.performanceApp.pomodoro.adapter.web.dto.CreatePomodoroDto;
import com.juan.performanceApp.pomodoro.adapter.web.dto.PomodoroResponseDto;
import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PomodoroDtoMapperTest {

    @Test
    @DisplayName("toDomain rejects a missing pomodoro group id")
    void toDomainRejectsMissingPomodoroGroupId() {
        CreatePomodoroDto dto = new CreatePomodoroDto(25, PomodoroType.POMODORO, null);

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> PomodoroDtoMapper.toDomain(dto)
        );

        assertEquals("PomodoroGroupId cannot be null", error.getMessage());
    }

    @Test
    @DisplayName("toDomain preserves the requested pomodoro fields")
    void toDomainPreservesRequestedFields() {
        UUID groupId = UUID.randomUUID();
        CreatePomodoroDto dto = new CreatePomodoroDto(5, PomodoroType.BREAK, groupId);

        Pomodoro pomodoro = PomodoroDtoMapper.toDomain(dto);

        assertEquals(5, pomodoro.getMinutes());
        assertEquals(PomodoroType.BREAK, pomodoro.getType());
        assertEquals(groupId, pomodoro.getPomodoroGroupId().value());
    }

    @Test
    @DisplayName("toDto exposes elapsed time and status for saved sessions")
    void toDtoExposesElapsedTimeAndStatus() {
        UUID pomodoroId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
        Instant finishedAt = Instant.parse("2026-04-28T12:00:37Z");
        Pomodoro pomodoro = Pomodoro.from(
                pomodoroId,
                25,
                PomodoroType.POMODORO,
                createdAt,
                finishedAt,
                groupId,
                37,
                PomodoroStatus.PARTIAL
        );

        PomodoroResponseDto dto = PomodoroDtoMapper.toDto(pomodoro);

        assertEquals(pomodoroId, dto.id());
        assertEquals(groupId, dto.pomodoroGroupId());
        assertEquals(finishedAt, dto.finishedAt());
        assertEquals(37, dto.elapsedSeconds());
        assertEquals(PomodoroStatus.PARTIAL, dto.status());
    }
}
