package com.juan.performanceApp.pomodoro.infrastructure.persistence;

import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroGroup;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroGroupRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroGroupJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.mapper.PomodoroGroupEntityMapper;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.UserJpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Repository
public class ImplPomodoroGroupRepository implements IPomodoroGroupRepository {
    private final PomodoroGroupJpaRepository pomodoroGroupJpaRepository;
    private final UserJpaRepository userJpaRepository;

    public ImplPomodoroGroupRepository(
            PomodoroGroupJpaRepository pomodoroGroupJpaRepository,
            UserJpaRepository userJpaRepository
    ) {
        this.pomodoroGroupJpaRepository = pomodoroGroupJpaRepository;
        this.userJpaRepository = userJpaRepository;
    }

    @Override
    public List<PomodoroGroup> findAll(UUID userId) {
        return PomodoroGroupEntityMapper
                .toDomainList(pomodoroGroupJpaRepository.findAllByUserIdOrderByNameAsc(userId));
    }

    @Override
    @Transactional
    public PomodoroGroup save(PomodoroGroup pomodoroGroup, UUID userId){
        PomodoroGroupEntity groupEntity = PomodoroGroupEntityMapper.toEntity(pomodoroGroup);
        UserEntity userEntity = userJpaRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        groupEntity.setUser(userEntity);

        PomodoroGroupEntity savedPomodoroGroupEntity = pomodoroGroupJpaRepository.save(groupEntity);

        return PomodoroGroupEntityMapper.toDomain(savedPomodoroGroupEntity);
    }

    @Override
    public PomodoroGroup findById(UUID id, UUID userId) {
        PomodoroGroupEntity pomodoroGroupEntity =  pomodoroGroupJpaRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("PomodoroGroup", id));

        return PomodoroGroupEntityMapper.toDomain(pomodoroGroupEntity);
    }
}
