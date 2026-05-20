package com.juan.performanceApp.user.infrastructure.persistence.jpa;

import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import com.juan.performanceApp.user.infrastructure.persistence.mappers.UserEntityMapper;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public class JpaUserRepository implements UserRepositoryI {
    final private UserJpaRepository userJpaRepository;
    final private UserEntityMapper userEntityMapper;

    public JpaUserRepository(UserJpaRepository userJpaRepository, UserEntityMapper userEntityMapper){
        this.userJpaRepository = userJpaRepository;
        this.userEntityMapper = userEntityMapper;
    }

    @Override
    public User findByEmail(String email) {
        return findByNormalizedEmail(email)
                .map(userEntityMapper::toDomain)
                .orElse(null);
    }

    @Override
    public User findById(UUID id) {
        return userJpaRepository.findById(id)
                .map(userEntityMapper::toDomain)
                .orElse(null);
    }

    @Override
    public User create(User user) {
        UserEntity userEntity = this.userEntityMapper.toEntity(user);

        try {
            UserEntity savedUser = this.userJpaRepository.save(userEntity);

            return this.userEntityMapper
                    .toDomain(savedUser);
        } catch (DataIntegrityViolationException error) {
            if (isEmailConflict(error)) {
                throw new EmailAlreadyInUseException(error);
            }

            throw error;
        }
    }

    @Override
    public User verifyByEmail(String email) {
        UserEntity userEntity = findByNormalizedEmail(email).orElse(null);

        if (userEntity == null) {
            return null;
        }

        userEntity.setVerified(true);
        return userEntityMapper.toDomain(userJpaRepository.save(userEntity));
    }

    @Override
    public User verifyById(UUID id) {
        UserEntity userEntity = userJpaRepository.findById(id).orElse(null);

        if (userEntity == null) {
            return null;
        }

        userEntity.setVerified(true);
        return userEntityMapper.toDomain(userJpaRepository.save(userEntity));
    }

    private boolean isEmailConflict(DataIntegrityViolationException error) {
        Throwable current = error;

        while (current != null) {
            String message = current.getMessage();

            if (message != null) {
                String normalizedMessage = message.toLowerCase();

                if (normalizedMessage.contains("uk_users_email")) {
                    return true;
                }

                if (normalizedMessage.contains("email")
                        && (normalizedMessage.contains("duplicate")
                        || normalizedMessage.contains("unique"))) {
                    return true;
                }
            }

            if (current instanceof org.hibernate.exception.ConstraintViolationException constraintViolationException) {
                String constraintName = constraintViolationException.getConstraintName();

                if (constraintName != null && constraintName.toLowerCase().contains("email")) {
                    return true;
                }
            }

            if (current instanceof java.sql.SQLException sqlException) {
                if ("23505".equals(sqlException.getSQLState()) && messageContainsEmail(sqlException.getMessage())) {
                    return true;
                }
            }

            current = current.getCause();
        }

        return false;
    }

    private boolean messageContainsEmail(String message) {
        if (message == null) {
            return false;
        }

        String normalizedMessage = message.toLowerCase();

        if (normalizedMessage.contains("uk_users_email")) {
                return true;
        }

        return normalizedMessage.contains("email");
    }

    private Optional<UserEntity> findByNormalizedEmail(String email) {
        return Optional.ofNullable(userJpaRepository.findByNormalizedEmail(email))
                .orElse(Optional.empty());
    }
}
