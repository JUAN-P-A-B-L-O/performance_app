package com.juan.performanceApp.pomodoro.infrastructure.persistence.entity;

import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "pomodoro_groups")
public class PomodoroGroupEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    UUID id;

    @Column(nullable = false)
    String name;

    @Column(nullable = false)
    String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    UserEntity user;

    public PomodoroGroupEntity(){

    }

    public PomodoroGroupEntity(UUID id, String name, String description, UserEntity user) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.user = user;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public UserEntity getUser() {
        return user;
    }

    public void setUser(UserEntity user) {
        this.user = user;
    }
}
