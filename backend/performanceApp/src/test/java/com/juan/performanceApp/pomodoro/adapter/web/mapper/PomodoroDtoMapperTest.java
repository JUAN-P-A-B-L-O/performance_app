package com.juan.performanceApp.pomodoro.adapter.web.mapper;

import com.juan.performanceApp.pomodoro.adapter.web.dto.CreatePomodoroDto;
import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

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
}
