package com.juan.performanceApp.infrastructure.persistence.entity;

import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import jakarta.persistence.Column;
import org.hibernate.annotations.CreationTimestamp;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class PersistenceEntityColumnMappingTest {

    @Test
    void userTimestampColumnsAreDatabaseManagedAndReadOnlyInJpa() throws NoSuchFieldException {
        Field createdAtField = UserEntity.class.getDeclaredField("createdAt");
        Field updatedAtField = UserEntity.class.getDeclaredField("updatedAt");
        Column createdAtColumn = createdAtField.getAnnotation(Column.class);
        Column updatedAtColumn = updatedAtField.getAnnotation(Column.class);

        assertAll(
                () -> assertNotNull(createdAtColumn, "expected createdAt column mapping"),
                () -> assertEquals("created_at", createdAtColumn.name()),
                () -> assertFalse(createdAtColumn.insertable(), "expected createdAt to be database-managed on insert"),
                () -> assertFalse(createdAtColumn.updatable(), "expected createdAt to be read-only after insert"),
                () -> assertNotNull(updatedAtColumn, "expected updatedAt column mapping"),
                () -> assertEquals("updated_at", updatedAtColumn.name()),
                () -> assertFalse(updatedAtColumn.insertable(), "expected updatedAt to be database-managed on insert"),
                () -> assertFalse(updatedAtColumn.updatable(), "expected updatedAt to be read-only after insert")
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
}
