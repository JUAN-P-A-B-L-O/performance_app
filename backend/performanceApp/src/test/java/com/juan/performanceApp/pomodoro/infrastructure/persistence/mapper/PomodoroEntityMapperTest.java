package com.juan.performanceApp.pomodoro.infrastructure.persistence.mapper;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PomodoroEntityMapperTest {

    @Test
    @DisplayName("toDomain keeps the pomodoro id instead of replacing it with the group id")
    void toDomainKeepsPomodoroId() {
        UUID pomodoroId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
        Instant finishedAt = Instant.parse("2026-04-28T12:25:00Z");

        PomodoroGroupEntity groupEntity = new PomodoroGroupEntity(groupId, "Focus", "Deep work", null);
        PomodoroEntity entity = new PomodoroEntity(
                pomodoroId,
                25,
                PomodoroType.POMODORO,
                groupEntity,
                null,
                createdAt,
                finishedAt,
                1500,
                PomodoroStatus.COMPLETED
        );
        entity.set_createdAt(createdAt);
        entity.setFinishedAt(finishedAt);

        Pomodoro pomodoro = PomodoroEntityMapper.toDomain(entity);

        assertEquals(pomodoroId, pomodoro.getId());
        assertEquals(groupId, pomodoro.getPomodoroGroupId().value());
        assertEquals(createdAt, pomodoro.get_createdAt());
        assertEquals(finishedAt, pomodoro.get_finishedAt());
        assertEquals(1500, pomodoro.getElapsedSeconds());
        assertEquals(PomodoroStatus.COMPLETED, pomodoro.getStatus());
    }

    @Test
    @DisplayName("toEntity preserves pomodoro ownership-independent fields before flush")
    void toEntityPreservesPomodoroFields() {
        UUID pomodoroId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-04-28T14:00:00Z");
        Instant finishedAt = Instant.parse("2026-04-28T14:15:00Z");
        Pomodoro domain = Pomodoro.from(
                pomodoroId,
                15,
                PomodoroType.BREAK,
                createdAt,
                finishedAt,
                groupId,
                900,
                PomodoroStatus.COMPLETED
        );

        PomodoroGroupEntity groupEntity = new PomodoroGroupEntity(groupId, "Break", "Quick reset", null);

        PomodoroEntity entity = PomodoroEntityMapper.toEntity(domain, groupEntity, null);

        assertEquals(pomodoroId, entity.getId());
        assertEquals(15, entity.getMinutes());
        assertEquals(PomodoroType.BREAK, entity.getType());
        assertEquals(groupId, entity.getGroup().getId());
        assertEquals(createdAt, entity.get_createdAt());
        assertEquals(finishedAt, entity.getFinishedAt());
        assertEquals(900, entity.getElapsedSeconds());
        assertEquals(PomodoroStatus.COMPLETED, entity.getStatus());
    }
}
