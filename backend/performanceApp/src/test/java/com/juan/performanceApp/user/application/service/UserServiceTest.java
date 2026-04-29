package com.juan.performanceApp.user.application.service;

import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserServiceTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void hashesPasswordBeforePersistingUser() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);

        User createdUser = userService.createUser(User.newUser("User", "user@example.com", "password123"));

        assertNotEquals("password123", createdUser.getPasswordHash());
        assertTrue(passwordEncoder.matches("password123", createdUser.getPasswordHash()));
    }

    @Test
    void rejectsDuplicateEmailsBeforePersisting() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);

        userService.createUser(User.newUser("User", "user@example.com", "password123"));

        assertThrows(
                EmailAlreadyInUseException.class,
                () -> userService.createUser(User.newUser("Another", "USER@example.com", "password123"))
        );
    }

    private static final class InMemoryUserRepository implements UserRepositoryI {
        private final Map<String, User> usersByEmail = new HashMap<>();

        @Override
        public User findByEmail(String email) {
            return usersByEmail.get(email);
        }

        @Override
        public User create(User user) {
            usersByEmail.put(user.getEmail(), user);
            return user;
        }
    }
}
