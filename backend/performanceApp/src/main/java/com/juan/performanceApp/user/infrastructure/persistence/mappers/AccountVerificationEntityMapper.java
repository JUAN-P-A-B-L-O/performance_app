package com.juan.performanceApp.user.infrastructure.persistence.mappers;

import com.juan.performanceApp.user.domain.model.AccountVerification;
import com.juan.performanceApp.user.infrastructure.persistence.entity.AccountVerificationEntity;
import org.springframework.stereotype.Component;

@Component
public class AccountVerificationEntityMapper {

    public AccountVerificationEntity toEntity(AccountVerification accountVerification) {
        if (accountVerification == null) {
            return null;
        }

        return new AccountVerificationEntity(
                accountVerification.getUserId(),
                accountVerification.getTokenHash(),
                accountVerification.getExpiresAt(),
                accountVerification.getConsumedAt(),
                accountVerification.getResendAvailableAt()
        );
    }

    public AccountVerification toDomain(AccountVerificationEntity entity) {
        if (entity == null) {
            return null;
        }

        return AccountVerification.existing(
                entity.getUserId(),
                entity.getTokenHash(),
                entity.getExpiresAt(),
                entity.getConsumedAt(),
                entity.getResendAvailableAt()
        );
    }
}
