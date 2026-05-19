package com.juan.performanceApp.infrastructure.db.migration;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertTrue;

class V15RepairPomodorosElapsedSecondsSchemaDriftMigrationTest {

    @Test
    void migrationRepairsMissingElapsedSecondsColumnForDriftedDatabases() throws IOException {
        String migration = readMigration();

        assertAll(
                () -> assertTrue(
                        migration.contains("RENAME COLUMN elapsedseconds TO elapsed_seconds"),
                        "expected legacy elapsedseconds column to be normalized"
                ),
                () -> assertTrue(
                        migration.contains("ADD COLUMN IF NOT EXISTS elapsed_seconds INT"),
                        "expected elapsed_seconds column to be created defensively"
                ),
                () -> assertTrue(
                        migration.contains("ALTER COLUMN elapsed_seconds TYPE INT"),
                        "expected elapsed_seconds type repair"
                ),
                () -> assertTrue(
                        migration.contains("USING elapsed_seconds::integer"),
                        "expected elapsed_seconds values to be cast during type repair"
                ),
                () -> assertTrue(
                        migration.contains("column_name = 'elapsed_seconds'\n    ) AND EXISTS (\n        SELECT 1\n        FROM information_schema.columns\n        WHERE table_schema = 'public'\n          AND table_name = 'pomodoros'\n          AND column_name = 'elapsedseconds'"),
                        "expected rename repair to run only for drifted schemas that still have elapsedseconds"
                ),
                () -> assertTrue(
                        migration.contains("column_name = 'elapsed_seconds'\n          AND data_type <> 'integer'"),
                        "expected type repair to be gated to non-integer elapsed_seconds columns"
                )
        );
    }

    @Test
    void migrationRunsRenameBeforeColumnCreationAndTypeRepair() throws IOException {
        String migration = readMigration();

        int renameColumn = migration.indexOf("RENAME COLUMN elapsedseconds TO elapsed_seconds");
        int addElapsedSeconds = migration.indexOf("ADD COLUMN IF NOT EXISTS elapsed_seconds INT");
        int repairType = migration.indexOf("ALTER COLUMN elapsed_seconds TYPE INT");

        assertAll(
                () -> assertTrue(renameColumn >= 0, "expected rename statement"),
                () -> assertTrue(addElapsedSeconds > renameColumn, "expected add after legacy rename repair"),
                () -> assertTrue(repairType > addElapsedSeconds, "expected type repair after defensive column add")
        );
    }

    private String readMigration() throws IOException {
        try (InputStream inputStream = getClass().getClassLoader()
                .getResourceAsStream("db/migration/V15__repair_pomodoros_elapsed_seconds_schema_drift.sql")) {
            if (inputStream == null) {
                throw new IOException("Migration resource db/migration/V15__repair_pomodoros_elapsed_seconds_schema_drift.sql not found");
            }
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
