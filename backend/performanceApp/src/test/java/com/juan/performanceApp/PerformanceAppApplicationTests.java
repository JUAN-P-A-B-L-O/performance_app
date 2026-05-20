package com.juan.performanceApp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.juan.performanceApp.auth.infrastructure.token.JwtTokenService;
import com.juan.performanceApp.gym.infrastructure.persistence.jpa.GymSnapshotJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroGroupJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroJpaRepository;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.AccountVerificationJpaRepository;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.UserJpaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.lang.reflect.Proxy;

@SpringBootTest(classes = {
		PerformanceAppApplication.class,
		PerformanceAppApplicationTests.TestOverrides.class
}, properties = {
		"spring.autoconfigure.exclude="
				+ "org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration,"
				+ "org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration,"
				+ "org.springframework.boot.flyway.autoconfigure.FlywayAutoConfiguration,"
				+ "org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration"
})
class PerformanceAppApplicationTests {

	@Test
	void contextLoads(ApplicationContext applicationContext) {
		assertNotNull(applicationContext);
		assertNotNull(applicationContext.getBean(ObjectMapper.class));
		assertEquals(1, applicationContext.getBeansOfType(ObjectMapper.class).size());
		assertNotNull(applicationContext.getBean(JwtTokenService.class));
		assertNotNull(applicationContext.getBean(GymSnapshotJpaRepository.class));
		assertNotNull(applicationContext.getBean(PomodoroJpaRepository.class));
		assertNotNull(applicationContext.getBean(PomodoroGroupJpaRepository.class));
		assertNotNull(applicationContext.getBean(UserJpaRepository.class));
		assertNotNull(applicationContext.getBean(AccountVerificationJpaRepository.class));
	}

	@TestConfiguration
	static class TestOverrides {

		@Bean
		GymSnapshotJpaRepository gymSnapshotJpaRepository() {
			return stubRepository(GymSnapshotJpaRepository.class);
		}

		@Bean
		PomodoroJpaRepository pomodoroJpaRepository() {
			return stubRepository(PomodoroJpaRepository.class);
		}

		@Bean
		PomodoroGroupJpaRepository pomodoroGroupJpaRepository() {
			return stubRepository(PomodoroGroupJpaRepository.class);
		}

		@Bean
		UserJpaRepository userJpaRepository() {
			return stubRepository(UserJpaRepository.class);
		}

		@Bean
		AccountVerificationJpaRepository accountVerificationJpaRepository() {
			return stubRepository(AccountVerificationJpaRepository.class);
		}

		private static <T> T stubRepository(Class<T> repositoryType) {
			return repositoryType.cast(Proxy.newProxyInstance(
					repositoryType.getClassLoader(),
					new Class<?>[]{repositoryType},
					(proxy, method, args) -> switch (method.getName()) {
						case "toString" -> repositoryType.getSimpleName() + "Stub";
						case "hashCode" -> System.identityHashCode(proxy);
						case "equals" -> proxy == args[0];
						default -> defaultValue(method.getReturnType());
					}
			));
		}

		private static Object defaultValue(Class<?> returnType) {
			if (!returnType.isPrimitive()) {
				return null;
			}
			if (returnType == boolean.class) {
				return false;
			}
			if (returnType == char.class) {
				return '\0';
			}
			return 0;
		}
	}

}
