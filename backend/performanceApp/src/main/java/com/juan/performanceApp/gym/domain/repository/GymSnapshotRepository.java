package com.juan.performanceApp.gym.domain.repository;

import com.juan.performanceApp.gym.domain.model.GymSnapshot;

import java.util.UUID;

public interface GymSnapshotRepository {
    GymSnapshot findByUserId(UUID userId);
    GymSnapshot save(UUID userId, GymSnapshot snapshot);
}
