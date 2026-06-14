package com.juan.performanceApp.user.infrastructure.persistence.jpa;

import com.juan.performanceApp.user.domain.model.AccountVerification;
import com.juan.performanceApp.user.domain.repository.AccountVerificationRepositoryI;
import com.juan.performanceApp.user.infrastructure.persistence.mappers.AccountVerificationEntityMapper;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JpaAccountVerificationRepository implements AccountVerificationRepositoryI {
    private final AccountVerificationJpaRepository accountVerificationJpaRepository;
    private final AccountVerificationEntityMapper accountVerificationEntityMapper;

    public JpaAccountVerificationRepository(
            AccountVerificationJpaRepository accountVerificationJpaRepository,
            AccountVerificationEntityMapper accountVerificationEntityMapper
    ) {
        this.accountVerificationJpaRepository = accountVerificationJpaRepository;
        this.accountVerificationEntityMapper = accountVerificationEntityMapper;
    }

    @Override
    public AccountVerification findByUserId(UUID userId) {
        return accountVerificationJpaRepository.findById(userId)
                .map(accountVerificationEntityMapper::toDomain)
                .orElse(null);
    }

    @Override
    public AccountVerification save(AccountVerification accountVerification) {
        return accountVerificationEntityMapper.toDomain(
                accountVerificationJpaRepository.save(
                        accountVerificationEntityMapper.toEntity(accountVerification)
                )
        );
    }
}
