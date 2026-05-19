package com.juan.performanceApp.infrastructure.db.migration;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertTrue;

class V13AlignSchemaWithJpaEntitiesMigrationTest {

    @Test
    void migrationCreatesAndRepairsUserAndPomodoroSchemaToMatchJpaMappings() throws IOException {
        String migration = readMigration();

        assertAll(
                () -> assertTrue(
                        migration.contains("created_at TIMESTAMPTZ NOT NULL DEFAULT now()"),
                        "expected users.created_at default timestamp"
                ),
                () -> assertTrue(
                        migration.contains("updated_at TIMESTAMPTZ NOT NULL DEFAULT now()"),
                        "expected users.updated_at default timestamp"
                ),
                () -> assertTrue(
                        migration.contains("ADD CONSTRAINT uk_users_email UNIQUE (email)"),
                        "expected users email uniqueness constraint"
                ),
                () -> assertTrue(
                        migration.contains("RENAME COLUMN _createdat TO _created_at"),
                        "expected legacy pomodoro created-at column rename"
                ),
                () -> assertTrue(
                        migration.contains("RENAME COLUMN elapsedseconds TO elapsed_seconds"),
                        "expected legacy pomodoro elapsedseconds column rename"
                ),
                () -> assertTrue(
                        migration.contains("ADD COLUMN IF NOT EXISTS _created_at TIMESTAMPTZ"),
                        "expected defensive pomodoro _created_at column add"
                ),
                () -> assertTrue(
                        migration.contains("ALTER COLUMN _created_at TYPE TIMESTAMPTZ USING _created_at::timestamptz"),
                        "expected pomodoro _created_at type repair"
                ),
                () -> assertTrue(
                        migration.contains("ADD CONSTRAINT fk_pomodoros_user"),
                        "expected pomodoros user foreign key"
                ),
                () -> assertTrue(
                        migration.contains("CREATE INDEX IF NOT EXISTS idx_pomodoros_user_created_at"),
                        "expected pomodoros user/created_at index"
                )
        );
    }

    @Test
    void migrationRepairsColumnsBeforeAddingIndexesAndBackfillingDerivedPomodoroData() throws IOException {
        String migration = readMigration();

        int renameCreatedAt = migration.indexOf("RENAME COLUMN _createdat TO _created_at");
        int renameElapsedSeconds = migration.indexOf("RENAME COLUMN elapsedseconds TO elapsed_seconds");
        int addPomodoroColumns = migration.indexOf("ADD COLUMN IF NOT EXISTS minutes INT");
        int repairPomodoroTypes = migration.indexOf("ALTER COLUMN _created_at TYPE TIMESTAMPTZ USING _created_at::timestamptz");
        int addPomodoroIndex = migration.indexOf("CREATE INDEX IF NOT EXISTS idx_pomodoros_user_created_at");
        int backfillElapsedSeconds = migration.indexOf("UPDATE pomodoros\nSET elapsed_seconds = GREATEST");
        int backfillStatus = migration.indexOf("UPDATE pomodoros\nSET status = CASE");

        assertAll(
                () -> assertTrue(renameCreatedAt >= 0, "expected _createdat rename statement"),
                () -> assertTrue(renameElapsedSeconds > renameCreatedAt, "expected elapsedseconds rename after created_at repair"),
                () -> assertTrue(addPomodoroColumns > renameElapsedSeconds, "expected defensive pomodoro columns after legacy renames"),
                () -> assertTrue(repairPomodoroTypes > addPomodoroColumns, "expected pomodoro type repair after column adds"),
                () -> assertTrue(addPomodoroIndex > repairPomodoroTypes, "expected pomodoro index after schema repair"),
                () -> assertTrue(backfillElapsedSeconds > addPomodoroIndex, "expected elapsed_seconds backfill after index creation"),
                () -> assertTrue(backfillStatus > backfillElapsedSeconds, "expected status backfill after elapsed_seconds backfill")
        );
    }

    private String readMigration() throws IOException {
        try (InputStream inputStream = getClass().getClassLoader()
                .getResourceAsStream("db/migration/V13__align_schema_with_jpa_entities.sql")) {
            if (inputStream == null) {
                throw new IOException("Migration resource db/migration/V13__align_schema_with_jpa_entities.sql not found");
            }
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
