package com.juan.performanceApp.pomodoro.application.service;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.time.Instant;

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
