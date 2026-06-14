package com.juan.performanceApp.gym.infrastructure.persistence.entity;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GymSnapshotEntityTest {

    @Test
    void reportsAssignedIdEntityAsNewUntilItIsPersisted() throws Exception {
        UUID userId = UUID.randomUUID();
        UserEntity user = new UserEntity("Jane", "jane@example.com", "encoded-password");
        Field idField = UserEntity.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(user, userId);

        GymSnapshotEntity entity = new GymSnapshotEntity(
                user,
                new ObjectMapper().createObjectNode()
        );

        assertEquals(userId, entity.getId());
        assertTrue(entity.isNew());
        assertNotNull(entity.getCreatedAt());
        assertNotNull(entity.getUpdatedAt());

        entity.markPersisted();

        assertFalse(entity.isNew());
    }
}
