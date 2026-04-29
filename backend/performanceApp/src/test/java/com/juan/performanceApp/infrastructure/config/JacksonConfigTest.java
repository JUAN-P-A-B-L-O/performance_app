package com.juan.performanceApp.infrastructure.config;

import com.fasterxml.jackson.databind.MapperFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;

import static org.assertj.core.api.Assertions.assertThat;

class JacksonConfigTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withUserConfiguration(JacksonConfig.class);

    @Test
    void createsObjectMapperFromConfiguredBuilderWhenNoMapperBeanExists() {
        contextRunner
                .withUserConfiguration(BuilderConfiguration.class)
                .run(context -> {
                    assertThat(context).hasSingleBean(ObjectMapper.class);

                    ObjectMapper objectMapper = context.getBean(ObjectMapper.class);

                    assertThat(objectMapper.isEnabled(MapperFeature.ACCEPT_CASE_INSENSITIVE_PROPERTIES)).isTrue();
                });
    }

    @Test
    void backsOffWhenObjectMapperBeanAlreadyExists() {
        contextRunner
                .withUserConfiguration(ExistingObjectMapperConfiguration.class)
                .run(context -> {
                    assertThat(context).hasSingleBean(ObjectMapper.class);
                    assertThat(context.getBean(ObjectMapper.class))
                            .isSameAs(context.getBean("customObjectMapper", ObjectMapper.class));
                });
    }

    @Configuration(proxyBeanMethods = false)
    static class BuilderConfiguration {

        @Bean
        Jackson2ObjectMapperBuilder jackson2ObjectMapperBuilder() {
            return new Jackson2ObjectMapperBuilder()
                    .featuresToEnable(MapperFeature.ACCEPT_CASE_INSENSITIVE_PROPERTIES);
        }
    }

    @Configuration(proxyBeanMethods = false)
    static class ExistingObjectMapperConfiguration {

        @Bean
        ObjectMapper customObjectMapper() {
            return new ObjectMapper();
        }
    }
}
