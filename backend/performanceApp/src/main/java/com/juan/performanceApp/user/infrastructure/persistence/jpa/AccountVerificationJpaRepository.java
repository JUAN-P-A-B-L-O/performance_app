package com.juan.performanceApp.user.infrastructure.persistence.jpa;

import com.juan.performanceApp.user.infrastructure.persistence.entity.AccountVerificationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AccountVerificationJpaRepository extends JpaRepository<AccountVerificationEntity, UUID> {
}
