package com.juan.performanceApp.user.application.service;

import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DefaultAdminUserInitializerTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void createsDefaultAdminWhenMissing() throws Exception {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService userService = new UserService(repository, passwordEncoder);
        DefaultAdminUserInitializer initializer = new DefaultAdminUserInitializer(userService);

        initializer.run(new DefaultApplicationArguments(new String[0]));

        User adminUser = repository.findByEmail(" adm@gmail.com ");

        assertNotNull(adminUser);
        assertEquals("Admin", adminUser.getName());
        assertEquals("adm@gmail.com", adminUser.getEmail());
        assertTrue(adminUser.isVerified());
        assertNotEquals("admin123", adminUser.getPasswordHash());
        assertTrue(passwordEncoder.matches("admin123", adminUser.getPasswordHash()));
    }

    @Test
    void doesNotCreateDuplicateAdminWhenOneAlreadyExists() throws Exception {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        User existingAdmin = User.existing(
                UUID.randomUUID(),
                "Existing admin",
                "adm@gmail.com",
                "stored-password"
        );
        repository.store(existingAdmin);
        UserService userService = new UserService(repository, passwordEncoder);
        DefaultAdminUserInitializer initializer = new DefaultAdminUserInitializer(userService);

        initializer.run(new DefaultApplicationArguments(new String[0]));

        assertEquals(1, repository.count());
        assertEquals(existingAdmin, repository.findByEmail("adm@gmail.com"));
    }

    @Test
    void ignoresEmailConflictWhenAdminIsCreatedConcurrently() throws Exception {
        DefaultAdminUserInitializer initializer = new DefaultAdminUserInitializer(new ConcurrentConflictUserService());

        initializer.run(new DefaultApplicationArguments(new String[0]));
    }

    private static final class InMemoryUserRepository implements UserRepositoryI {
        private final Map<String, User> usersByEmail = new HashMap<>();

        @Override
        public User findByEmail(String email) {
            if (email == null) {
                return null;
            }

            return usersByEmail.get(email.trim().toLowerCase());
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
            UUID userId = user.getId() == null ? UUID.randomUUID() : user.getId();
            User storedUser = User.existing(
                    userId,
                    user.getName(),
                    user.getEmail(),
                    user.getPasswordHash(),
                    user.isVerified()
            );
            usersByEmail.put(storedUser.getEmail(), storedUser);
            return storedUser;
        }

        @Override
        public User verifyByEmail(String email) {
            throw new UnsupportedOperationException();
        }

        @Override
        public User verifyById(UUID id) {
            throw new UnsupportedOperationException();
        }

        private void store(User user) {
            usersByEmail.put(user.getEmail(), user);
        }

        private int count() {
            return usersByEmail.size();
        }
    }

    private static final class ConcurrentConflictUserService extends UserService {
        private ConcurrentConflictUserService() {
            super(new InMemoryUserRepository(), new BCryptPasswordEncoder());
        }

        @Override
        public User findUserByEmail(String email) {
            return null;
        }

        @Override
        public User createUser(User user) {
            throw new EmailAlreadyInUseException();
        }
    }
}
