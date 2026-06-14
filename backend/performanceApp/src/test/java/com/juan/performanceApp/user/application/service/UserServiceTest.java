package com.juan.performanceApp.user.application.service;

import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;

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

    @Test
    void createsPendingUsersWithoutMarkingThemVerified() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);

        User createdUser = userService.createPendingUser(
                User.newPendingUser("User", "pending@example.com", "password123")
        );

        assertEquals(false, createdUser.isVerified());
        assertTrue(passwordEncoder.matches("password123", createdUser.getPasswordHash()));
    }

    @Test
    void verifiesExistingUserByEmail() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);
        User pendingUser = User.existing(
                UUID.randomUUID(),
                "User",
                "pending@example.com",
                "encoded-password",
                false
        );
        repository.store(pendingUser);

        User verifiedUser = userService.verifyUserByEmail("pending@example.com");

        assertTrue(verifiedUser.isVerified());
    }

    @Test
    void rejectsShortPasswordsBeforePersisting() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> userService.createUser(User.newUser("User", "user@example.com", "short1"))
        );

        assertEquals("Password must be at least 8 characters long", error.getMessage());
        assertEquals(0, repository.count());
    }

    @Test
    void rejectsPasswordsWithoutLetterOrDigitBeforePersisting() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);

        IllegalArgumentException lettersOnlyError = assertThrows(
                IllegalArgumentException.class,
                () -> userService.createUser(User.newUser("User", "letters@example.com", "password"))
        );

        IllegalArgumentException digitsOnlyError = assertThrows(
                IllegalArgumentException.class,
                () -> userService.createUser(User.newUser("User", "digits@example.com", "12345678"))
        );

        assertEquals("Password must contain at least one letter and one number", lettersOnlyError.getMessage());
        assertEquals("Password must contain at least one letter and one number", digitsOnlyError.getMessage());
        assertEquals(0, repository.count());
    }

    @Test
    void findsUsersByIdFromRepository() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);
        User existingUser = User.existing(
                UUID.randomUUID(),
                "User",
                "user@example.com",
                "encoded-password"
        );
        repository.store(existingUser);

        User foundUser = userService.findUserById(existingUser.getId());

        assertSame(existingUser, foundUser);
    }

    @Test
    void throwsWhenUserIdDoesNotExist() {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);
        UUID missingUserId = UUID.randomUUID();

        ResourceNotFoundException error = assertThrows(
                ResourceNotFoundException.class,
                () -> userService.findUserById(missingUserId)
        );

        assertEquals("User", error.getResource());
        assertEquals(missingUserId, error.getIdentifier());
    }

    private static final class InMemoryUserRepository implements UserRepositoryI {
        private final Map<String, User> usersByEmail = new HashMap<>();

        @Override
        public User findByEmail(String email) {
            return usersByEmail.get(email);
        }

        @Override
        public User findById(UUID id) {
            return usersByEmail.values().stream()
                    .filter(user -> id.equals(user.getId()))
                    .findFirst()
                    .orElse(null);
        }

        @Override
        public User create(User user) {
            usersByEmail.put(user.getEmail(), user);
            return user;
        }

        @Override
        public User verifyByEmail(String email) {
            User user = usersByEmail.get(email);

            if (user == null) {
                return null;
            }

            User verifiedUser = User.existing(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getPasswordHash(),
                    true
            );
            usersByEmail.put(email, verifiedUser);
            return verifiedUser;
        }

        @Override
        public User verifyById(UUID id) {
            User user = findById(id);

            if (user == null) {
                return null;
            }

            User verifiedUser = User.existing(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getPasswordHash(),
                    true
            );
            usersByEmail.put(user.getEmail(), verifiedUser);
            return verifiedUser;
        }

        private void store(User user) {
            usersByEmail.put(user.getEmail(), user);
        }

        private int count() {
            return usersByEmail.size();
        }
    }
}
