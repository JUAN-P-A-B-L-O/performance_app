package com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa;

import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PomodoroGroupJpaRepository extends JpaRepository<PomodoroGroupEntity, UUID> {
    @Query("""
            select g
            from PomodoroGroupEntity g
            where (:userId is null and g.user is null) or g.user.id = :userId
            order by g.name asc
            """)
    List<PomodoroGroupEntity> findVisibleGroups(UUID userId);
}
