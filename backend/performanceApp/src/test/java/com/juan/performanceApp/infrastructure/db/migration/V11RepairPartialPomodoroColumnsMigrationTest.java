package com.juan.performanceApp.infrastructure.db.migration;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertTrue;

class V11RepairPartialPomodoroColumnsMigrationTest {

    @Test
    void migrationRepairsLegacyElapsedSecondsColumnAndBackfillsMissingValues() throws IOException {
        String migration = readMigration();

        assertAll(
                () -> assertTrue(
                        migration.contains("RENAME COLUMN elapsedseconds TO elapsed_seconds"),
                        "expected legacy elapsedseconds column to be renamed"
                ),
                () -> assertTrue(
                        migration.contains("ADD COLUMN IF NOT EXISTS elapsed_seconds INT"),
                        "expected elapsed_seconds column to be added defensively"
                ),
                () -> assertTrue(
                        migration.contains("ALTER COLUMN elapsed_seconds TYPE INT"),
                        "expected elapsed_seconds type repair"
                ),
                () -> assertTrue(
                        migration.contains("USING elapsed_seconds::integer"),
                        "expected elapsed_seconds values to be cast during repair"
                ),
                () -> assertTrue(
                        migration.contains("ADD COLUMN IF NOT EXISTS status VARCHAR(20)"),
                        "expected status column to be added defensively"
                ),
                () -> assertTrue(
                        migration.contains("SET elapsed_seconds = GREATEST(0, CAST(EXTRACT(EPOCH FROM (finished_at - _created_at)) AS INT))"),
                        "expected elapsed_seconds backfill from finished and created timestamps"
                ),
                () -> assertTrue(
                        migration.contains("AND elapsed_seconds IS NULL;"),
                        "expected elapsed_seconds backfill to preserve existing values"
                ),
                () -> assertTrue(
                        migration.contains("THEN 'COMPLETED'"),
                        "expected completed status backfill"
                ),
                () -> assertTrue(
                        migration.contains("ELSE 'PARTIAL'"),
                        "expected partial status backfill"
                ),
                () -> assertTrue(
                        migration.contains("AND status IS NULL;"),
                        "expected status backfill to preserve existing values"
                )
        );
    }

    @Test
    void migrationExecutesRepairBeforeBackfillStatements() throws IOException {
        String migration = readMigration();

        int renameColumn = migration.indexOf("RENAME COLUMN elapsedseconds TO elapsed_seconds");
        int addElapsedSeconds = migration.indexOf("ADD COLUMN IF NOT EXISTS elapsed_seconds INT");
        int repairType = migration.indexOf("ALTER COLUMN elapsed_seconds TYPE INT");
        int addStatus = migration.indexOf("ADD COLUMN IF NOT EXISTS status VARCHAR(20)");
        int backfillElapsedSeconds = migration.indexOf("UPDATE pomodoros\nSET elapsed_seconds = GREATEST");
        int backfillStatus = migration.indexOf("UPDATE pomodoros\nSET status = CASE");

        assertAll(
                () -> assertTrue(renameColumn >= 0, "expected rename statement"),
                () -> assertTrue(addElapsedSeconds > renameColumn, "expected elapsed_seconds add after rename repair"),
                () -> assertTrue(repairType > addElapsedSeconds, "expected elapsed_seconds type repair after column add"),
                () -> assertTrue(addStatus > repairType, "expected status add before backfills"),
                () -> assertTrue(backfillElapsedSeconds > addStatus, "expected elapsed_seconds backfill after schema repair"),
                () -> assertTrue(backfillStatus > backfillElapsedSeconds, "expected status backfill after elapsed_seconds backfill")
        );
    }

    private String readMigration() throws IOException {
        try (InputStream inputStream = getClass().getClassLoader()
                .getResourceAsStream("db/migration/V11__repair_partial_pomodoro_columns.sql")) {
            if (inputStream == null) {
                throw new IOException("Migration resource db/migration/V11__repair_partial_pomodoro_columns.sql not found");
            }
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
