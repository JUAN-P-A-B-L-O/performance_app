package com.juan.performanceApp.pomodoro.infrastructure.persistence;

import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroGroupJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.mapper.PomodoroEntityMapper;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.UserJpaRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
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
    public List<Pomodoro> findAll() {
        List<PomodoroEntity> pomodoroEntities = pomodoroJpaRepository.findAll();

        return PomodoroEntityMapper.toDomainList(pomodoroEntities);
    }

    @Override
    public Pomodoro save(Pomodoro pomodoro, UUID userId){
        UUID groupId = pomodoro.getPomodoroGroupId().value();

        PomodoroGroupEntity groupRef = pomodoroGroupJpaRepository.findById(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("PomodoroGroup", groupId));

        if (groupRef.getUser() != null && !Objects.equals(groupRef.getUser().getId(), userId)) {
            throw new AccessDeniedException("PomodoroGroup does not belong to the authenticated user");
        }

        UserEntity userEntity = userId == null ? null : userJpaRepository.getReferenceById(userId);
        PomodoroEntity pomodoroEntity = PomodoroEntityMapper.toEntity(pomodoro, groupRef, userEntity);
        PomodoroEntity savedPomodoroEntity = pomodoroJpaRepository.save(pomodoroEntity);

        return PomodoroEntityMapper.toDomain(savedPomodoroEntity);
    }

    @Override
    public Pomodoro findById(UUID id) {
        PomodoroEntity pomodoroEntity = pomodoroJpaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pomodoro", id));

        return PomodoroEntityMapper.toDomain(pomodoroEntity);
    }

    @Override
    public Pomodoro finish(UUID id, UUID userId) {
        PomodoroEntity pomodoroEntity = pomodoroJpaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pomodoro", id));

        if (pomodoroEntity.getUser() != null && !Objects.equals(pomodoroEntity.getUser().getId(), userId)) {
            throw new AccessDeniedException("Pomodoro does not belong to the authenticated user");
        }

        pomodoroEntity.setFinishedAt(Instant.now());

        return PomodoroEntityMapper.toDomain(pomodoroJpaRepository.save(pomodoroEntity));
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
}
