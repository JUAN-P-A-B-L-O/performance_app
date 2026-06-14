package com.juan.performanceApp.pomodoro.domain.model;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

public class PomodoroTest {


    @Test
    @DisplayName("finish marks a full pomodoro as completed")
    void finishMarksSessionAsCompleted() {
            UUID groupId = UUID.randomUUID();
            Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
            Instant finishedAt = createdAt.plusSeconds(25 * 60L);
            Pomodoro pomodoro = Pomodoro.from(
                    UUID.randomUUID(),
                    25,
                    PomodoroType.POMODORO,
                    createdAt,
                    null,
                    groupId,
                    null,
                    null
            );

            pomodoro.finish(finishedAt);

            assertTrue(pomodoro.isFinished());
            assertEquals(finishedAt, pomodoro.get_finishedAt());
            assertEquals(25 * 60, pomodoro.getElapsedSeconds());
            assertEquals(PomodoroStatus.COMPLETED, pomodoro.getStatus());
    }

    @Test
    @DisplayName("finish marks a short session as partial")
    void finishMarksSessionAsPartial() {
            UUID groupId = UUID.randomUUID();
            Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
            Instant finishedAt = createdAt.plusSeconds(37);
            Pomodoro pomodoro = Pomodoro.from(
                    UUID.randomUUID(),
                    25,
                    PomodoroType.POMODORO,
                    createdAt,
                    null,
                    groupId,
                    null,
                    null
            );

            pomodoro.finish(finishedAt);

            assertTrue(pomodoro.isFinished());
            assertEquals(37, pomodoro.getElapsedSeconds());
            assertEquals(PomodoroStatus.PARTIAL, pomodoro.getStatus());
    }

    @Test
    @DisplayName("legacy finished sessions derive tracking data when persisted fields are missing")
    void legacyFinishedSessionDerivesTrackingData() {
            UUID groupId = UUID.randomUUID();
            Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
            Instant finishedAt = createdAt.plusSeconds(5 * 60L);
            Pomodoro pomodoro = Pomodoro.from(
                    UUID.randomUUID(),
                    25,
                    PomodoroType.POMODORO,
                    createdAt,
                    finishedAt,
                    groupId,
                    null,
                    null
            );

            assertTrue(pomodoro.isFinished());
            assertEquals(5 * 60, pomodoro.getElapsedSecondsOrZero());
            assertEquals(5, pomodoro.getElapsedMinutes());
            assertEquals(PomodoroStatus.PARTIAL, pomodoro.getStatusOrDerived());
    }

    @Test
    @DisplayName("resolveStatus keeps completion and partial correction rules aligned")
    void resolveStatusUsesPlannedDurationBoundary() {
            UUID groupId = UUID.randomUUID();
            Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
            Pomodoro pomodoro = Pomodoro.from(
                    UUID.randomUUID(),
                    25,
                    PomodoroType.POMODORO,
                    createdAt,
                    null,
                    groupId,
                    null,
                    null
            );

            assertEquals(PomodoroStatus.PARTIAL, pomodoro.resolveStatus((25 * 60) - 1));
            assertEquals(PomodoroStatus.COMPLETED, pomodoro.resolveStatus(25 * 60));
            assertEquals(PomodoroStatus.COMPLETED, pomodoro.resolveStatus((25 * 60) + 15));
    }

}
