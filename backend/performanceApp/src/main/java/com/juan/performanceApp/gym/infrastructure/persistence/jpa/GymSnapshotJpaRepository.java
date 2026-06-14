package com.juan.performanceApp.gym.infrastructure.persistence.jpa;

import com.juan.performanceApp.gym.infrastructure.persistence.entity.GymSnapshotEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface GymSnapshotJpaRepository extends JpaRepository<GymSnapshotEntity, UUID> {
}
