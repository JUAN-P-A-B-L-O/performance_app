package com.juan.performanceApp.gym.infrastructure.persistence;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.gym.domain.model.GymSnapshot;
import com.juan.performanceApp.gym.domain.repository.GymSnapshotRepository;
import com.juan.performanceApp.gym.infrastructure.persistence.entity.GymSnapshotEntity;
import com.juan.performanceApp.gym.infrastructure.persistence.jpa.GymSnapshotJpaRepository;
import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.UserJpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JpaGymSnapshotRepository implements GymSnapshotRepository {
    private final GymSnapshotJpaRepository gymSnapshotJpaRepository;
    private final UserJpaRepository userJpaRepository;
    private final ObjectMapper objectMapper;

    public JpaGymSnapshotRepository(
            GymSnapshotJpaRepository gymSnapshotJpaRepository,
            UserJpaRepository userJpaRepository,
            ObjectMapper objectMapper
    ) {
        this.gymSnapshotJpaRepository = gymSnapshotJpaRepository;
        this.userJpaRepository = userJpaRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public GymSnapshot findByUserId(UUID userId) {
        return gymSnapshotJpaRepository.findById(userId)
                .map(entity -> objectMapper.convertValue(entity.getSnapshotData(), GymSnapshot.class))
                .orElse(null);
    }

    @Override
    public GymSnapshot save(UUID userId, GymSnapshot snapshot) {
        UserEntity user = userJpaRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        JsonNode snapshotJson = objectMapper.valueToTree(snapshot);

        GymSnapshotEntity entity = gymSnapshotJpaRepository.findById(userId)
                .map(existing -> {
                    existing.setSnapshotData(snapshotJson);
                    return existing;
                })
                .orElseGet(() -> new GymSnapshotEntity(user, snapshotJson));

        GymSnapshotEntity savedEntity = gymSnapshotJpaRepository.save(entity);
        return objectMapper.convertValue(savedEntity.getSnapshotData(), GymSnapshot.class);
    }
}
