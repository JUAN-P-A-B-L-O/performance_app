package com.juan.performanceApp.infrastructure.db.migration;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FlywaySchemaBaselineConfigurationTest {

    @Test
    void applicationPropertiesBaselinesAtLastPreElapsedSecondsMigration() throws IOException {
        String properties = readApplicationProperties();

        assertAll(
                () -> assertTrue(
                        properties.contains("spring.flyway.baseline-on-migrate=true"),
                        "expected Flyway baseline-on-migrate to remain enabled for legacy databases"
                ),
                () -> assertTrue(
                        properties.contains("spring.flyway.baseline-version=9"),
                        "expected Flyway baseline version to match the last schema before elapsed_seconds"
                )
        );
    }

    private String readApplicationProperties() throws IOException {
        try (InputStream inputStream = getClass().getClassLoader()
                .getResourceAsStream("application.properties")) {
            if (inputStream == null) {
                throw new IOException("Resource application.properties not found");
            }
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
