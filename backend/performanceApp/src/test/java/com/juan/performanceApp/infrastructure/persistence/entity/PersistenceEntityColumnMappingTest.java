package com.juan.performanceApp.infrastructure.persistence.entity;

import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import org.hibernate.annotations.CreationTimestamp;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.time.Instant;
import java.lang.reflect.Field;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PersistenceEntityColumnMappingTest {

    @Test
    void userTimestampColumnsAreManagedByEntityLifecycle() throws NoSuchFieldException, NoSuchMethodException {
        Field createdAtField = UserEntity.class.getDeclaredField("createdAt");
        Field updatedAtField = UserEntity.class.getDeclaredField("updatedAt");
        Column createdAtColumn = createdAtField.getAnnotation(Column.class);
        Column updatedAtColumn = updatedAtField.getAnnotation(Column.class);
        Method prePersistMethod = UserEntity.class.getDeclaredMethod("prePersist");
        Method preUpdateMethod = UserEntity.class.getDeclaredMethod("preUpdate");

        assertAll(
                () -> assertNotNull(createdAtColumn, "expected createdAt column mapping"),
                () -> assertEquals("created_at", createdAtColumn.name()),
                () -> assertTrue(createdAtColumn.insertable(), "expected createdAt to be set before insert"),
                () -> assertFalse(createdAtColumn.updatable(), "expected createdAt to remain immutable after insert"),
                () -> assertNotNull(updatedAtColumn, "expected updatedAt column mapping"),
                () -> assertEquals("updated_at", updatedAtColumn.name()),
                () -> assertTrue(updatedAtColumn.insertable(), "expected updatedAt to be set before insert"),
                () -> assertTrue(updatedAtColumn.updatable(), "expected updatedAt to refresh on update"),
                () -> assertNotNull(prePersistMethod.getAnnotation(PrePersist.class), "expected prePersist lifecycle hook"),
                () -> assertNotNull(preUpdateMethod.getAnnotation(PreUpdate.class), "expected preUpdate lifecycle hook")
        );
    }

    @Test
    void userPrePersistPopulatesMissingTimestamps() throws Exception {
        UserEntity userEntity = new UserEntity("User", "user@example.com", "encoded-password");
        Method prePersistMethod = UserEntity.class.getDeclaredMethod("prePersist");
        prePersistMethod.setAccessible(true);

        prePersistMethod.invoke(userEntity);

        assertAll(
                () -> assertNotNull(userEntity.getCreatedAt(), "expected createdAt to be assigned before insert"),
                () -> assertNotNull(userEntity.getUpdatedAt(), "expected updatedAt to be assigned before insert"),
                () -> assertEquals(userEntity.getCreatedAt(), userEntity.getUpdatedAt())
        );
    }

    @Test
    void userPrePersistPreservesExistingTimestamps() throws Exception {
        UserEntity userEntity = new UserEntity("User", "user@example.com", "encoded-password");
        Method prePersistMethod = UserEntity.class.getDeclaredMethod("prePersist");
        Field createdAtField = UserEntity.class.getDeclaredField("createdAt");
        Field updatedAtField = UserEntity.class.getDeclaredField("updatedAt");
        Instant createdAt = Instant.parse("2026-01-01T10:15:30Z");
        Instant updatedAt = Instant.parse("2026-01-02T10:15:30Z");
        prePersistMethod.setAccessible(true);
        createdAtField.setAccessible(true);
        updatedAtField.setAccessible(true);
        createdAtField.set(userEntity, createdAt);
        updatedAtField.set(userEntity, updatedAt);

        prePersistMethod.invoke(userEntity);

        assertAll(
                () -> assertEquals(createdAt, userEntity.getCreatedAt(), "expected prePersist not to overwrite createdAt"),
                () -> assertEquals(updatedAt, userEntity.getUpdatedAt(), "expected prePersist not to overwrite updatedAt")
        );
    }

    @Test
    void userPreUpdateRefreshesUpdatedAt() throws Exception {
        UserEntity userEntity = new UserEntity("User", "user@example.com", "encoded-password");
        Method prePersistMethod = UserEntity.class.getDeclaredMethod("prePersist");
        Method preUpdateMethod = UserEntity.class.getDeclaredMethod("preUpdate");
        prePersistMethod.setAccessible(true);
        preUpdateMethod.setAccessible(true);
        prePersistMethod.invoke(userEntity);
        Instant createdUpdatedAt = userEntity.getUpdatedAt();

        preUpdateMethod.invoke(userEntity);

        assertAll(
                () -> assertNotNull(userEntity.getUpdatedAt(), "expected updatedAt to remain populated"),
                () -> assertTrue(!userEntity.getUpdatedAt().isBefore(createdUpdatedAt), "expected updatedAt not to move backwards")
        );
    }

    @Test
    void pomodoroCreatedAtMapsToUnderscoredColumnAndRemainsCreationTimestampManaged() throws NoSuchFieldException {
        Field createdAtField = PomodoroEntity.class.getDeclaredField("_createdAt");
        Column column = createdAtField.getAnnotation(Column.class);
        CreationTimestamp creationTimestamp = createdAtField.getAnnotation(CreationTimestamp.class);

        assertAll(
                () -> assertNotNull(column, "expected _createdAt column mapping"),
                () -> assertEquals("_created_at", column.name()),
                () -> assertFalse(column.updatable(), "expected _createdAt to remain immutable after insert"),
                () -> assertNotNull(creationTimestamp, "expected _createdAt to remain creation-timestamp managed")
        );
    }

    @Test
    void pomodoroIdRemainsApplicationAssigned() throws NoSuchFieldException {
        Field idField = PomodoroEntity.class.getDeclaredField("id");

        assertNull(
                idField.getAnnotation(GeneratedValue.class),
                "expected the domain-generated pomodoro id to be persisted without JPA generating another id"
        );
    }
}
