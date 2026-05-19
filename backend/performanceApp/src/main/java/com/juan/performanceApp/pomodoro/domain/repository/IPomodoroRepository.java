package com.juan.performanceApp.pomodoro.domain.repository;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface IPomodoroRepository {

    public List<Pomodoro> findAll(UUID userId);

    public Pomodoro save(Pomodoro pomodoro, UUID userId);

    public Pomodoro findById(UUID id, UUID userId);

    public Pomodoro finish(UUID id, UUID userId);

    public List<Pomodoro> findHistory(
            UUID userId,
            Instant startInclusive,
            Instant endExclusive,
            UUID groupId,
            PomodoroType type,
            PomodoroStatus status
    );

    public Pomodoro update(
            UUID id,
            UUID userId,
            Integer elapsedSeconds,
            UUID pomodoroGroupId
    );

    public void delete(UUID id, UUID userId);

    public List<Pomodoro> findAllFocusByUserIdAndCreatedBetween(UUID userId, Instant startInclusive, Instant endExclusive);

    public List<Pomodoro> findAllFocusByUserIdBefore(UUID userId, Instant endExclusive);

    public long countCompletedFocusByUserIdAndFinishedBetween(UUID userId, Instant startInclusive, Instant endExclusive);
}
