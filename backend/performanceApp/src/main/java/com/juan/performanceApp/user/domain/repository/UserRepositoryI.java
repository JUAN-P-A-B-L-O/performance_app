package com.juan.performanceApp.user.domain.repository;

import com.juan.performanceApp.user.domain.model.User;

import java.util.UUID;

public interface UserRepositoryI {
    User findByEmail(String email);
    User findById(UUID id);
    User create(User user);
    User verifyByEmail(String email);
    User verifyById(UUID id);
}
