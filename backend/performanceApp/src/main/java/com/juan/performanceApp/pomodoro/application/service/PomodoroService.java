package com.juan.performanceApp.pomodoro.application.service;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

@Service
public class PomodoroService {
    IPomodoroRepository pomodoroRepository;

    public PomodoroService(IPomodoroRepository pomodoroRepository) {
        this.pomodoroRepository = pomodoroRepository;
    }

    public List<Pomodoro> findAll(UUID userId){
        return pomodoroRepository.findAll(userId);
    }

    public Pomodoro findById(UUID id, UUID userId){
        return pomodoroRepository.findById(id, userId);
    }

    public Pomodoro createPomodoro(Pomodoro pomodoro, UUID userId){
        return pomodoroRepository.save(pomodoro, userId);
    }

    public Pomodoro finishPomodoro(UUID id, UUID userId) {
        return pomodoroRepository.finish(id, userId);
    }

    public List<Pomodoro> findHistory(
            UUID userId,
            LocalDate startDate,
            LocalDate endDate,
            String timezone,
            UUID groupId,
            PomodoroType type,
            PomodoroStatus status
    ) {
        Instant startInclusive = null;
        Instant endExclusive = null;

        if (startDate != null || endDate != null) {
            ZoneId zoneId;
            try {
                zoneId = ZoneId.of(timezone);
            } catch (RuntimeException ex) {
                throw new IllegalArgumentException("Invalid timezone: " + timezone);
            }

            if (startDate != null) {
                startInclusive = startDate.atStartOfDay(zoneId).toInstant();
            }

            if (endDate != null) {
                endExclusive = endDate.plusDays(1).atStartOfDay(zoneId).toInstant();
            }

            if (startDate != null && endDate != null && endDate.isBefore(startDate)) {
                throw new IllegalArgumentException("endDate must be on or after startDate");
            }
        }

        return pomodoroRepository.findHistory(userId, startInclusive, endExclusive, groupId, type, status);
    }

    public Pomodoro updatePomodoro(
            UUID id,
            UUID userId,
            Integer elapsedSeconds,
            UUID pomodoroGroupId
    ) {
        if (elapsedSeconds == null && pomodoroGroupId == null) {
            throw new IllegalArgumentException("At least one correction field is required");
        }

        return pomodoroRepository.update(id, userId, elapsedSeconds, pomodoroGroupId);
    }

    public void deletePomodoro(UUID id, UUID userId) {
        pomodoroRepository.delete(id, userId);
    }

    public List<Pomodoro> findAllFocusByUserIdAndCreatedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
        return pomodoroRepository.findAllFocusByUserIdAndCreatedBetween(userId, startInclusive, endExclusive);
    }

    public List<Pomodoro> findAllFocusByUserIdBefore(UUID userId, Instant endExclusive) {
        return pomodoroRepository.findAllFocusByUserIdBefore(userId, endExclusive);
    }

    public long countCompletedFocusByUserIdAndFinishedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
        return pomodoroRepository.countCompletedFocusByUserIdAndFinishedBetween(userId, startInclusive, endExclusive);
    }
}
