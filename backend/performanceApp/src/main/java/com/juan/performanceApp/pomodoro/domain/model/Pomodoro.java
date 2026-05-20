package com.juan.performanceApp.pomodoro.domain.model;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

public class Pomodoro {
    private final UUID id;
    private final int minutes;
    private final PomodoroType type;
    private final Instant _createdAt;
    private Instant _finishedAt;
    private Integer elapsedSeconds;
    private PomodoroStatus status;

    PomodoroGroupId pomodoroGroupId;

    private Pomodoro(UUID id, int minutes, PomodoroType type, PomodoroGroupId groupId,
                     Instant createdAt, Instant finishedAt, Integer elapsedSeconds, PomodoroStatus status) {
        this.id = id;
        this.minutes = minutes;
        this.type = type;
        this.pomodoroGroupId = groupId;
        this._createdAt = createdAt;
        this._finishedAt = finishedAt;
        this.elapsedSeconds = elapsedSeconds;
        this.status = status;
    }
    public static Pomodoro start(UUID groupId, PomodoroType type, int minutes) {
        return new Pomodoro(UUID.randomUUID(),minutes, type,  new PomodoroGroupId(groupId) , Instant.now(), null, null, null);
    }

    public void finish(){
        this.finish(Instant.now());
    }

    public void finish(Instant finishedAt){
        if(this.isFinished()) {
            throw new IllegalStateException("Pomodoro is already finished");
        }
        this._finishedAt = finishedAt;
        this.elapsedSeconds = calculateElapsedSeconds(finishedAt);
        this.status = resolveStatus(this.elapsedSeconds);
    }

    public boolean isFinished() {
        return this._finishedAt != null;
    }

    public static Pomodoro from (
            UUID id,
            int minutes,
            PomodoroType type,
            Instant _createdAt,
            Instant _finishedAt,
            UUID groupId,
            Integer elapsedSeconds,
            PomodoroStatus status
    ){
        return new Pomodoro(id, minutes, type, new PomodoroGroupId(groupId), _createdAt, _finishedAt, elapsedSeconds, status);
    }

    public int getPlannedDurationSeconds() {
        return Math.max(0, minutes) * 60;
    }

    public int getElapsedSecondsOrZero() {
        if (elapsedSeconds != null) {
            return Math.max(0, elapsedSeconds);
        }
        if (_finishedAt == null) {
            return 0;
        }
        return calculateElapsedSeconds(_finishedAt);
    }

    public int getElapsedMinutes() {
        return getElapsedSecondsOrZero() / 60;
    }

    public PomodoroStatus getStatusOrDerived() {
        if (status != null) {
            return status;
        }
        if (_finishedAt == null) {
            return null;
        }
        return resolveStatus(getElapsedSecondsOrZero());
    }

    public PomodoroStatus resolveStatus(int elapsedSeconds) {
        return elapsedSeconds >= getPlannedDurationSeconds()
                ? PomodoroStatus.COMPLETED
                : PomodoroStatus.PARTIAL;
    }

    public UUID getId() {
        return id;
    }




    ///  getters and setters
    ///


    public int getMinutes() {
        return minutes;
    }
    public PomodoroType getType() {
        return type;
    }
    public Instant get_createdAt() {
        return _createdAt;
    }
    public Instant get_finishedAt() {
        return _finishedAt;
    }

    public Integer getElapsedSeconds() {
        return elapsedSeconds;
    }

    public PomodoroStatus getStatus() {
        return status;
    }

    public PomodoroGroupId getPomodoroGroupId() {
        return pomodoroGroupId;
    }

    public void setPomodoroGroupId(PomodoroGroupId pomodoroGroupId) {
        this.pomodoroGroupId = pomodoroGroupId;
    }

    private int calculateElapsedSeconds(Instant finishedAt) {
        return (int) Math.max(0, ChronoUnit.SECONDS.between(this._createdAt, finishedAt));
    }
}
