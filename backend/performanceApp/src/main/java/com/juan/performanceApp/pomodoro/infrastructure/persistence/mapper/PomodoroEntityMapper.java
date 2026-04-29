package com.juan.performanceApp.pomodoro.infrastructure.persistence.mapper;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

public class PomodoroEntityMapper {

    private PomodoroEntityMapper() {
        // utility class
    }

    /* =========================
       Entity -> Domain
       ========================= */

    public static Pomodoro toDomain(PomodoroEntity entity) {
        if (entity == null) {
            return null;
        }

        return  Pomodoro.from(
                entity.getId(),
                entity.getMinutes(),
                entity.getType(),
                entity.get_createdAt(),
                entity.getFinishedAt(),
                entity.getGroup().getId(),
                entity.getElapsedSeconds(),
                entity.getStatus()
        );
    }

    public static List<Pomodoro> toDomainList(List<PomodoroEntity> entities) {
        if (entities == null || entities.isEmpty()) {
            return Collections.emptyList();
        }

        return entities.stream()
                .map(PomodoroEntityMapper::toDomain)
                .collect(Collectors.toList());
    }

    /* =========================
       Domain -> Entity
       ========================= */

    public static PomodoroEntity toEntity(
            Pomodoro domain,
            PomodoroGroupEntity groupEntity,
            UserEntity userEntity
    ) {
        if (domain == null) {
            return null;
        }

        PomodoroEntity entity = new PomodoroEntity(
               domain.getId(),
               domain.getMinutes(),
               domain.getType(),
               groupEntity,
               userEntity,
               domain.get_createdAt(),
               domain.get_finishedAt(),
               domain.getElapsedSeconds(),
               domain.getStatus()
        );

        return entity;
    }

}
