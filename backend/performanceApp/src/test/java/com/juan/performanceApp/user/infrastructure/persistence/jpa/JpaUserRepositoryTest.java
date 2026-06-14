package com.juan.performanceApp.user.infrastructure.persistence.jpa;

import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import com.juan.performanceApp.user.infrastructure.persistence.mappers.UserEntityMapper;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import java.lang.reflect.Field;
import java.lang.reflect.Proxy;
import java.sql.SQLException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JpaUserRepositoryTest {

    private final UserEntityMapper userEntityMapper = new UserEntityMapper();

    @Test
    void findsUsersByNormalizedEmail() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        UserEntity userEntity = new UserEntity("User", "Test@Example.com ", "encoded-password");
        setField(userEntity, "id", UUID.randomUUID());
        stub.userByNormalizedEmail = Optional.of(userEntity);
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);

        User foundUser = repository.findByEmail(" TEST@example.com ");

        assertEquals(" TEST@example.com ", stub.lastNormalizedLookup);
        assertEquals(userEntity.getId(), foundUser.getId());
        assertEquals("test@example.com", foundUser.getEmail());
    }

    @Test
    void returnsNullWhenNormalizedEmailDoesNotExist() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);

        User foundUser = repository.findByEmail("missing@example.com");

        assertEquals("missing@example.com", stub.lastNormalizedLookup);
        assertNull(foundUser);
    }

    @Test
    void returnsNullWhenNormalizedEmailLookupReturnsNullOptional() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        stub.userByNormalizedEmail = null;
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);

        User foundUser = repository.findByEmail("missing@example.com");

        assertEquals("missing@example.com", stub.lastNormalizedLookup);
        assertNull(foundUser);
    }

    @Test
    void verifiesUsersByNormalizedEmail() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        UserEntity userEntity = new UserEntity("User", " Pending@Example.com ", "encoded-password", false);
        setField(userEntity, "id", UUID.randomUUID());
        stub.userByNormalizedEmail = Optional.of(userEntity);
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);

        User verifiedUser = repository.verifyByEmail(" pending@example.com ");

        assertEquals(" pending@example.com ", stub.lastNormalizedLookup);
        assertTrue(stub.lastSavedEntity.isVerified());
        assertTrue(verifiedUser.isVerified());
        assertEquals("pending@example.com", verifiedUser.getEmail());
    }

    @Test
    void wrapsEmailUniqueConstraintViolations() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        stub.saveException = new DataIntegrityViolationException(
                "duplicate email",
                new SQLException(
                        "duplicate key value violates unique constraint \"users_email_key\" Detail: Key (email)=(test@example.com) already exists.",
                        "23505"
                )
        );
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);
        User user = User.newUser("User", "test@example.com", "password123");

        assertThrows(EmailAlreadyInUseException.class, () -> repository.create(user));
    }

    @Test
    void wrapsConstraintViolationsWhenConstraintNameMentionsEmail() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        stub.saveException = new DataIntegrityViolationException(
                "constraint violation",
                new ConstraintViolationException(
                        "duplicate key value violates unique constraint",
                        new SQLException("duplicate key value violates unique constraint", "23505"),
                        "users_email_key"
                )
        );
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);
        User user = User.newUser("User", "test@example.com", "password123");

        assertThrows(EmailAlreadyInUseException.class, () -> repository.create(user));
    }

    @Test
    void wrapsGenericIntegrityViolationsWhenMessageMentionsUniqueEmail() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        stub.saveException = new DataIntegrityViolationException(
                "duplicate value for email unique constraint"
        );
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);
        User user = User.newUser("User", "test@example.com", "password123");

        assertThrows(EmailAlreadyInUseException.class, () -> repository.create(user));
    }

    @Test
    void rethrowsNonEmailIntegrityViolations() {
        StubUserJpaRepository stub = new StubUserJpaRepository();
        DataIntegrityViolationException persistenceError = new DataIntegrityViolationException(
                "non-email violation",
                new SQLException(
                        "duplicate key value violates unique constraint \"uk_other_constraint\"",
                        "23505"
                )
        );
        stub.saveException = persistenceError;
        JpaUserRepository repository = new JpaUserRepository(stub.repository(), userEntityMapper);
        User user = User.newUser("User", "test@example.com", "password123");

        DataIntegrityViolationException thrown = assertThrows(
                DataIntegrityViolationException.class,
                () -> repository.create(user)
        );

        assertSame(persistenceError, thrown);
    }

    private static final class StubUserJpaRepository {
        private Optional<UserEntity> userByNormalizedEmail = Optional.empty();
        private DataIntegrityViolationException saveException;
        private String lastNormalizedLookup;
        private UserEntity lastSavedEntity;

        private UserJpaRepository repository() {
            return (UserJpaRepository) Proxy.newProxyInstance(
                    UserJpaRepository.class.getClassLoader(),
                    new Class[]{UserJpaRepository.class},
                    (proxy, method, args) -> {
                        return switch (method.getName()) {
                            case "findByNormalizedEmail" -> {
                                lastNormalizedLookup = (String) args[0];
                                yield userByNormalizedEmail;
                            }
                            case "save" -> {
                                if (saveException != null) {
                                    throw saveException;
                                }

                                lastSavedEntity = (UserEntity) args[0];
                                yield lastSavedEntity;
                            }
                            case "findById" -> Optional.empty();
                            case "hashCode" -> System.identityHashCode(proxy);
                            case "equals" -> proxy == args[0];
                            case "toString" -> "StubUserJpaRepository";
                            default -> throw new UnsupportedOperationException(method.getName());
                        };
                    }
            );
        }
    }

    private static void setField(Object target, String fieldName, Object value) {
        try {
            Field field = target.getClass().getDeclaredField(fieldName);
            field.setAccessible(true);
            field.set(target, value);
        } catch (ReflectiveOperationException exception) {
            throw new AssertionError("Failed to set field " + fieldName, exception);
        }
    }
}
