package com.juan.performanceApp.pomodoro.domain.repository;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface IPomodoroRepository {

    public List<Pomodoro> findAll(UUID userId);

    public Pomodoro save(Pomodoro pomodoro, UUID userId);

    public Pomodoro findById(UUID id, UUID userId);

    public Pomodoro finish(UUID id, UUID userId);

    public List<Pomodoro> findAllFocusByUserIdAndCreatedBetween(UUID userId, Instant startInclusive, Instant endExclusive);

    public List<Pomodoro> findAllFocusByUserIdBefore(UUID userId, Instant endExclusive);

    public long countCompletedFocusByUserIdAndFinishedBetween(UUID userId, Instant startInclusive, Instant endExclusive);
}
