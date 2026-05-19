package com.juan.performanceApp.pomodoro.infrastructure.persistence.entity;

import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "pomodoros")
public class PomodoroEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private int minutes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PomodoroType type;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = true)
    private PomodoroGroupEntity group;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private UserEntity user;

    @CreationTimestamp
    @Column(name = "_created_at", updatable = false)
    private Instant _createdAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    @Column(name = "elapsed_seconds")
    private Integer elapsedSeconds;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private PomodoroStatus status;


    // JPA only
    protected PomodoroEntity() {}

    public PomodoroEntity(
            UUID id,
            int minutes,
            PomodoroType type,
            PomodoroGroupEntity pomodoroGroupEntity,
            UserEntity user,
            Instant createdAt,
            Instant finishedAt,
            Integer elapsedSeconds,
            PomodoroStatus status
    ) {
        this.id = id;
        this.minutes = minutes;
        this.type = type;
        this.group = pomodoroGroupEntity;
        this.user = user;
        this._createdAt = createdAt;
        this.finishedAt = finishedAt;
        this.elapsedSeconds = elapsedSeconds;
        this.status = status;
    }

    // getters and setters

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public int getMinutes() {
        return minutes;
    }

    public void setMinutes(int minutes) {
        this.minutes = minutes;
    }

    public PomodoroType getType() {
        return type;
    }

    public void setType(PomodoroType type) {
        this.type = type;
    }

    public PomodoroGroupEntity getGroup() {
        return group;
    }

    public void setGroup(PomodoroGroupEntity group) {
        this.group = group;
    }

    public UserEntity getUser() {
        return user;
    }

    public void setUser(UserEntity user) {
        this.user = user;
    }

    public Instant get_createdAt() {
        return _createdAt;
    }

    public void set_createdAt(Instant _createdAt) {
        this._createdAt = _createdAt;
    }

    public Instant getFinishedAt() {
        return finishedAt;
    }

    public void setFinishedAt(Instant finishedAt) {
        this.finishedAt = finishedAt;
    }

    public Integer getElapsedSeconds() {
        return elapsedSeconds;
    }

    public void setElapsedSeconds(Integer elapsedSeconds) {
        this.elapsedSeconds = elapsedSeconds;
    }

    public PomodoroStatus getStatus() {
        return status;
    }

    public void setStatus(PomodoroStatus status) {
        this.status = status;
    }

}
