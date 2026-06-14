package com.juan.performanceApp.infrastructure.db.migration;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertTrue;

class V17CreateAccountVerificationsMigrationTest {

    @Test
    void migrationCreatesVerificationTableAndBackfillsPendingUsers() throws IOException {
        String migration = readMigration();

        assertAll(
                () -> assertTrue(migration.contains("CREATE TABLE IF NOT EXISTS account_verifications"), "expected account_verifications table"),
                () -> assertTrue(migration.contains("user_id UUID PRIMARY KEY"), "expected user_id primary key"),
                () -> assertTrue(migration.contains("token_hash VARCHAR(64) NOT NULL"), "expected token hash column"),
                () -> assertTrue(migration.contains("resend_available_at TIMESTAMPTZ NOT NULL"), "expected resend availability column"),
                () -> assertTrue(migration.contains("ADD CONSTRAINT fk_account_verifications_user"), "expected users foreign key"),
                () -> assertTrue(migration.contains("ON DELETE CASCADE"), "expected cascading cleanup for user deletion"),
                () -> assertTrue(migration.contains("INSERT INTO account_verifications"), "expected pending-user backfill")
        );
    }

    private String readMigration() throws IOException {
        try (InputStream inputStream = getClass().getClassLoader()
                .getResourceAsStream("db/migration/V17__create_account_verifications.sql")) {
            if (inputStream == null) {
                throw new IOException("Migration resource db/migration/V17__create_account_verifications.sql not found");
            }
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
