package com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa;

import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PomodoroJpaRepository extends JpaRepository<PomodoroEntity, UUID> {
    @Query("""
            select p
            from PomodoroEntity p
            where p.user.id = :userId
            order by p._createdAt desc
            """)
    List<PomodoroEntity> findAllByUserId(UUID userId);

    @Query("""
            select p
            from PomodoroEntity p
            where p.id = :id
              and p.user.id = :userId
            """)
    Optional<PomodoroEntity> findByIdAndUserId(UUID id, UUID userId);

    @Query("""
            select p
            from PomodoroEntity p
            where p.user.id = :userId
              and (:groupId is null or p.group.id = :groupId)
              and (:type is null or p.type = :type)
              and (:startInclusive is null or p._createdAt >= :startInclusive)
              and (:endExclusive is null or p._createdAt < :endExclusive)
            order by p._createdAt desc
            """)
    List<PomodoroEntity> findHistory(
            UUID userId,
            Instant startInclusive,
            Instant endExclusive,
            UUID groupId,
            PomodoroType type
    );

    @Query("""
            select p
            from PomodoroEntity p
            where p.user.id = :userId
              and p.type = :type
              and p._createdAt >= :startInclusive
              and p._createdAt < :endExclusive
            order by p._createdAt asc
            """)
    List<PomodoroEntity> findAllByUserIdAndTypeAndCreatedBetween(
            UUID userId,
            PomodoroType type,
            Instant startInclusive,
            Instant endExclusive
    );

    @Query("""
            select p
            from PomodoroEntity p
            where p.user.id = :userId
              and p.type = :type
              and p._createdAt < :endExclusive
            order by p._createdAt asc
            """)
    List<PomodoroEntity> findAllByUserIdAndTypeBefore(
            UUID userId,
            PomodoroType type,
            Instant endExclusive
    );

    @Query("""
            select count(p)
            from PomodoroEntity p
            where p.user.id = :userId
              and p.type = :type
              and p.status = :status
              and p.finishedAt >= :startInclusive
              and p.finishedAt < :endExclusive
            """)
    long countCompletedByUserIdAndTypeAndFinishedBetween(
            UUID userId,
            PomodoroType type,
            PomodoroStatus status,
            Instant startInclusive,
            Instant endExclusive
    );
}
