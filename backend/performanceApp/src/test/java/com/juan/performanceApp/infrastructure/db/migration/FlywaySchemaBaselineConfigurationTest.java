package com.juan.performanceApp.infrastructure.db.migration;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;

class FlywaySchemaBaselineConfigurationTest {

    @Test
    void applicationPropertiesBaselinesAtLastPreElapsedSecondsMigration() throws IOException {
        Properties properties = readApplicationProperties();

        assertAll(
                () -> assertEquals(
                        "true",
                        properties.getProperty("spring.flyway.baseline-on-migrate"),
                        "expected Flyway baseline-on-migrate to remain enabled for legacy databases"
                ),
                () -> assertEquals(
                        "9",
                        properties.getProperty("spring.flyway.baseline-version"),
                        "expected Flyway baseline version to match the last schema before elapsed_seconds"
                )
        );
    }

    private Properties readApplicationProperties() throws IOException {
        try (InputStream inputStream = getClass().getClassLoader()
                .getResourceAsStream("application.properties")) {
            if (inputStream == null) {
                throw new IOException("Resource application.properties not found");
            }
            Properties properties = new Properties();
            properties.load(inputStream);
            return properties;
        }
    }
}
