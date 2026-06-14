package com.juan.performanceApp.user.infrastructure.persistence.jpa;

import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserJpaRepository extends JpaRepository<UserEntity, UUID> {
    @Query("select user from UserEntity user where lower(trim(user.email)) = lower(trim(:email))")
    Optional<UserEntity> findByNormalizedEmail(@Param("email") String email);
}
