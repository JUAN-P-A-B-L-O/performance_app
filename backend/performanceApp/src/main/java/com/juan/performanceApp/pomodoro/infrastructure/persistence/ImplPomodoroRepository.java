package com.juan.performanceApp.pomodoro.infrastructure.persistence;

import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroGroupJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.mapper.PomodoroEntityMapper;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.UserJpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public class ImplPomodoroRepository implements IPomodoroRepository {

    private final PomodoroJpaRepository pomodoroJpaRepository;
    private final PomodoroGroupJpaRepository pomodoroGroupJpaRepository;
    private final UserJpaRepository userJpaRepository;

    public ImplPomodoroRepository(
            PomodoroJpaRepository repository,
            PomodoroGroupJpaRepository pomodoroGroupJpaRepository,
            UserJpaRepository userJpaRepository
    ) {
        this.pomodoroJpaRepository = repository;
        this.pomodoroGroupJpaRepository = pomodoroGroupJpaRepository;
        this.userJpaRepository = userJpaRepository;
    }

    @Override
    public List<Pomodoro> findAll(UUID userId) {
        List<PomodoroEntity> pomodoroEntities = pomodoroJpaRepository.findAllByUserId(userId);

        return PomodoroEntityMapper.toDomainList(pomodoroEntities);
    }

    @Override
    @Transactional
    public Pomodoro save(Pomodoro pomodoro, UUID userId){
        UUID groupId = pomodoro.getPomodoroGroupId().value();

        PomodoroGroupEntity groupRef = pomodoroGroupJpaRepository.findByIdAndUserId(groupId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("PomodoroGroup", groupId));

        UserEntity userEntity = userJpaRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        PomodoroEntity pomodoroEntity = PomodoroEntityMapper.toEntity(pomodoro, groupRef, userEntity);
        PomodoroEntity savedPomodoroEntity = pomodoroJpaRepository.save(pomodoroEntity);

        return PomodoroEntityMapper.toDomain(savedPomodoroEntity);
    }

    @Override
    public Pomodoro findById(UUID id, UUID userId) {
        PomodoroEntity pomodoroEntity = pomodoroJpaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Pomodoro", id));

        return PomodoroEntityMapper.toDomain(pomodoroEntity);
    }

    @Override
    @Transactional
    public Pomodoro finish(UUID id, UUID userId) {
        PomodoroEntity pomodoroEntity = pomodoroJpaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Pomodoro", id));

        if (pomodoroEntity.getFinishedAt() != null) {
            return PomodoroEntityMapper.toDomain(pomodoroEntity);
        }

        Pomodoro pomodoro = PomodoroEntityMapper.toDomain(pomodoroEntity);
        pomodoro.finish(Instant.now());
        pomodoroEntity.setFinishedAt(pomodoro.get_finishedAt());
        pomodoroEntity.setElapsedSeconds(pomodoro.getElapsedSeconds());
        pomodoroEntity.setStatus(pomodoro.getStatus());

        return PomodoroEntityMapper.toDomain(pomodoroJpaRepository.save(pomodoroEntity));
    }

    @Override
    public List<Pomodoro> findHistory(
            UUID userId,
            Instant startInclusive,
            Instant endExclusive,
            UUID groupId,
            PomodoroType type,
            PomodoroStatus status
    ) {
        List<Pomodoro> pomodoros = PomodoroEntityMapper.toDomainList(
                pomodoroJpaRepository.findHistory(userId, startInclusive, endExclusive, groupId, type)
        );

        if (status == null) {
            return pomodoros;
        }

        return pomodoros.stream()
                .filter(pomodoro -> status == pomodoro.getStatusOrDerived())
                .toList();
    }

    @Override
    @Transactional
    public Pomodoro update(UUID id, UUID userId, Integer elapsedSeconds, UUID pomodoroGroupId) {
        PomodoroEntity pomodoroEntity = pomodoroJpaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Pomodoro", id));

        if (pomodoroGroupId != null) {
            PomodoroGroupEntity groupRef = pomodoroGroupJpaRepository.findByIdAndUserId(pomodoroGroupId, userId)
                    .orElseThrow(() -> new ResourceNotFoundException("PomodoroGroup", pomodoroGroupId));
            pomodoroEntity.setGroup(groupRef);
        }

        if (elapsedSeconds != null) {
            if (pomodoroEntity.getFinishedAt() == null) {
                throw new IllegalArgumentException("Only finished pomodoros can be corrected");
            }

            pomodoroEntity.setElapsedSeconds(elapsedSeconds);
            pomodoroEntity.setStatus(
                    elapsedSeconds >= pomodoroEntity.getMinutes() * 60
                            ? PomodoroStatus.COMPLETED
                            : PomodoroStatus.PARTIAL
            );
        }

        return PomodoroEntityMapper.toDomain(pomodoroJpaRepository.save(pomodoroEntity));
    }

    @Override
    @Transactional
    public void delete(UUID id, UUID userId) {
        PomodoroEntity pomodoroEntity = pomodoroJpaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Pomodoro", id));

        pomodoroJpaRepository.delete(pomodoroEntity);
    }

    @Override
    public List<Pomodoro> findAllFocusByUserIdAndCreatedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
        return PomodoroEntityMapper.toDomainList(
                pomodoroJpaRepository.findAllByUserIdAndTypeAndCreatedBetween(
                        userId,
                        PomodoroType.POMODORO,
                        startInclusive,
                        endExclusive
                )
        );
    }

    @Override
    public List<Pomodoro> findAllFocusByUserIdBefore(UUID userId, Instant endExclusive) {
        return PomodoroEntityMapper.toDomainList(
                pomodoroJpaRepository.findAllByUserIdAndTypeBefore(
                        userId,
                        PomodoroType.POMODORO,
                        endExclusive
                )
        );
    }

    @Override
    public long countCompletedFocusByUserIdAndFinishedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
        return pomodoroJpaRepository.countCompletedByUserIdAndTypeAndFinishedBetween(
                userId,
                PomodoroType.POMODORO,
                PomodoroStatus.COMPLETED,
                startInclusive,
                endExclusive
        );
    }
}
