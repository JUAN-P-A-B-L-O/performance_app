package com.juan.performanceApp.security;

import com.juan.performanceApp.PerformanceAppApplication;
import com.juan.performanceApp.auth.application.service.auth.AuthenticatedUser;
import com.juan.performanceApp.auth.infrastructure.token.JwtTokenService;
import com.juan.performanceApp.gym.infrastructure.persistence.entity.GymSnapshotEntity;
import com.juan.performanceApp.gym.infrastructure.persistence.jpa.GymSnapshotJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroGroupJpaRepository;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroJpaRepository;
import com.juan.performanceApp.user.infrastructure.persistence.entity.AccountVerificationEntity;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.AccountVerificationJpaRepository;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import com.juan.performanceApp.user.infrastructure.persistence.jpa.UserJpaRepository;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.lang.reflect.Field;
import java.lang.reflect.Proxy;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = {
        PerformanceAppApplication.class,
        SecurityConfigIntegrationTest.TestOverrides.class
}, properties = {
        "spring.autoconfigure.exclude="
                + "org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration,"
                + "org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration,"
                + "org.springframework.boot.flyway.autoconfigure.FlywayAutoConfiguration,"
                + "org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration"
})
class SecurityConfigIntegrationTest {
    private static final String FRONTEND_ORIGIN = "http://localhost:5173";
    private static final String LEGACY_FRONTEND_ORIGIN = "http://localhost:5175";

    private MockMvc mockMvc;

    @org.springframework.beans.factory.annotation.Autowired
    private WebApplicationContext webApplicationContext;

    @org.springframework.beans.factory.annotation.Autowired
    private FilterChainProxy springSecurityFilterChain;

    @org.springframework.beans.factory.annotation.Autowired
    private JwtTokenService jwtTokenService;

    @org.springframework.beans.factory.annotation.Autowired
    private StubRepositories stubRepositories;

    @BeforeEach
    void setUp() {
        stubRepositories.reset();
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilters(springSecurityFilterChain)
                .build();
    }

    @Test
    void preflightAllowsAuthorizationHeaderForProtectedPomodoroStart() throws Exception {
        mockMvc.perform(options("/pomodoros/start")
                        .header("Origin", FRONTEND_ORIGIN)
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "authorization,content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", FRONTEND_ORIGIN))
                .andExpect(header().string("Access-Control-Allow-Methods", Matchers.containsString("POST")))
                .andExpect(header().string("Access-Control-Allow-Headers", Matchers.containsStringIgnoringCase("authorization")));
    }

    @Test
    void authPreflightReturnsCorsHeadersForAllowedFrontendOrigin() throws Exception {
        mockMvc.perform(options("/auth")
                        .header("Origin", FRONTEND_ORIGIN)
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", FRONTEND_ORIGIN))
                .andExpect(header().string("Access-Control-Allow-Methods", Matchers.containsString("POST")))
                .andExpect(header().string("Access-Control-Allow-Headers", Matchers.containsStringIgnoringCase("content-type")));
    }

    @Test
    void authEndpointReturnsCorsHeadersForAllowedFrontendOrigin() throws Exception {
        mockMvc.perform(post("/auth")
                        .header("Origin", FRONTEND_ORIGIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "invalid-email",
                                  "password": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("Access-Control-Allow-Origin", FRONTEND_ORIGIN));
    }

    @Test
    void preflightRejectsLegacyFrontendOrigin() throws Exception {
        mockMvc.perform(options("/pomodoros/start")
                        .header("Origin", LEGACY_FRONTEND_ORIGIN)
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "authorization,content-type"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void nonPreflightOptionsRequestStillRequiresAuthentication() throws Exception {
        mockMvc.perform(options("/gym/user"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("AUTHENTICATION_REQUIRED"))
                .andExpect(jsonPath("$.action").value("LOGIN"));
    }

    @Test
    void validBearerTokenAllowsStartingPomodoro() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        UserEntity userEntity = userEntity(userId);
        PomodoroGroupEntity groupEntity = new PomodoroGroupEntity(groupId, "Deep Work", "Deep Work", userEntity);
        String accessToken = jwtTokenService.generateAccessToken(new AuthenticatedUser(userId, List.of("USER")));

        stubRepositories.users.put(userId, userEntity);
        stubRepositories.groups.put(groupId, groupEntity);

        mockMvc.perform(post("/pomodoros/start")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "minutes": 25,
                                  "type": "POMODORO",
                                  "pomodoroGroupId": "%s"
                                }
                                """.formatted(groupId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.pomodoroGroupId").value(groupId.toString()))
                .andExpect(jsonPath("$.type").value("POMODORO"))
                .andExpect(jsonPath("$.date").isNotEmpty());
    }

    @Test
    void missingPomodoroGroupIdReturnsValidationErrorInsteadOfServerError() throws Exception {
        UUID userId = UUID.randomUUID();
        String accessToken = jwtTokenService.generateAccessToken(new AuthenticatedUser(userId, List.of("USER")));

        mockMvc.perform(post("/pomodoros/start")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "minutes": 25,
                                  "type": "POMODORO"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("pomodoroGroupId"));
    }

    @Test
    void refreshEndpointAllowsAnonymousValidationAndReturnsBadRequestForBlankToken() throws Exception {
        mockMvc.perform(post("/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refreshToken": "   "
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("refreshToken"));
    }

    @Test
    void verifyEndpointAllowsAnonymousValidationAndReturnsBadRequestForBlankEmail() throws Exception {
        mockMvc.perform(post("/auth/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "   ",
                                  "token": "   "
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors[*].field", Matchers.hasItems("email", "token")));
    }

    @Test
    void missingAuthenticationReturnsStructuredLoginRequiredResponse() throws Exception {
        mockMvc.perform(get("/gym/user"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("AUTHENTICATION_REQUIRED"))
                .andExpect(jsonPath("$.message").value("Authentication is required"))
                .andExpect(jsonPath("$.action").value("LOGIN"));
    }

    @Test
    void invalidBearerTokenReturnsStructuredReauthenticationResponse() throws Exception {
        mockMvc.perform(get("/gym/user")
                        .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("INVALID_TOKEN"))
                .andExpect(jsonPath("$.message").value(JwtAuthenticationFilter.INVALID_TOKEN_MESSAGE))
                .andExpect(jsonPath("$.action").value("REAUTHENTICATE"));
    }

    @Test
    void validBearerTokenAllowsFetchingSeededGymProfile() throws Exception {
        UUID userId = UUID.randomUUID();
        String accessToken = jwtTokenService.generateAccessToken(new AuthenticatedUser(userId, List.of("USER")));
        stubRepositories.users.put(userId, userEntity(userId));

        mockMvc.perform(get("/gym/user")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(userId.toString()))
                .andExpect(jsonPath("$.name").value("Jane"))
                .andExpect(jsonPath("$.settings.calorieTarget").value(2600));
    }

    @Test
    void mismatchedGymGoalIdReturnsBadRequestInsteadOfServerError() throws Exception {
        UUID userId = UUID.randomUUID();
        String accessToken = jwtTokenService.generateAccessToken(new AuthenticatedUser(userId, List.of("USER")));

        mockMvc.perform(put("/gym/goals/goal-path-id")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "id": "goal-body-id",
                                  "label": "Bench press 100kg x 5",
                                  "deadline": "2026-06-01",
                                  "rule": "Add 2.5kg when reps are met",
                                  "status": "active"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.message").value("goal.id must match the resource identifier"));
    }

    private static UserEntity userEntity(UUID userId) throws ReflectiveOperationException {
        UserEntity userEntity = new UserEntity("Jane", "jane@example.com", "encoded-password");
        Field idField = UserEntity.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(userEntity, userId);
        return userEntity;
    }

    @TestConfiguration
    static class TestOverrides {

        @Bean
        StubRepositories stubRepositories() {
            return new StubRepositories();
        }

        @Bean
        GymSnapshotJpaRepository gymSnapshotJpaRepository(StubRepositories stubRepositories) {
            return stubRepositories.gymSnapshotJpaRepository();
        }

        @Bean
        PomodoroJpaRepository pomodoroJpaRepository(StubRepositories stubRepositories) {
            return stubRepositories.pomodoroJpaRepository();
        }

        @Bean
        PomodoroGroupJpaRepository pomodoroGroupJpaRepository(StubRepositories stubRepositories) {
            return stubRepositories.pomodoroGroupJpaRepository();
        }

        @Bean
        UserJpaRepository userJpaRepository(StubRepositories stubRepositories) {
            return stubRepositories.userJpaRepository();
        }

        @Bean
        AccountVerificationJpaRepository accountVerificationJpaRepository(StubRepositories stubRepositories) {
            return stubRepositories.accountVerificationJpaRepository();
        }
    }

    static final class StubRepositories {
        private final Map<UUID, UserEntity> users = new HashMap<>();
        private final Map<UUID, GymSnapshotEntity> gymSnapshots = new HashMap<>();
        private final Map<UUID, PomodoroGroupEntity> groups = new HashMap<>();
        private final Map<UUID, PomodoroEntity> pomodoros = new HashMap<>();
        private final Map<UUID, AccountVerificationEntity> accountVerifications = new HashMap<>();

        void reset() {
            users.clear();
            gymSnapshots.clear();
            groups.clear();
            pomodoros.clear();
            accountVerifications.clear();
        }

        GymSnapshotJpaRepository gymSnapshotJpaRepository() {
            return repositoryProxy(GymSnapshotJpaRepository.class, (methodName, args) -> switch (methodName) {
                case "findById" -> Optional.ofNullable(gymSnapshots.get((UUID) args[0]));
                case "save" -> {
                    GymSnapshotEntity entity = (GymSnapshotEntity) args[0];
                    gymSnapshots.put(entity.getUserId(), entity);
                    yield entity;
                }
                default -> defaultValue(args, methodName);
            });
        }

        PomodoroJpaRepository pomodoroJpaRepository() {
            return repositoryProxy(PomodoroJpaRepository.class, (methodName, args) -> switch (methodName) {
                case "save" -> {
                    PomodoroEntity entity = (PomodoroEntity) args[0];
                    if (entity.get_createdAt() == null) {
                        entity.set_createdAt(Instant.parse("2026-04-29T12:00:00Z"));
                    }
                    pomodoros.put(entity.getId(), entity);
                    yield entity;
                }
                case "findByIdAndUserId" -> {
                    UUID pomodoroId = (UUID) args[0];
                    UUID userId = (UUID) args[1];
                    PomodoroEntity pomodoro = pomodoros.get(pomodoroId);
                    yield pomodoro != null && pomodoro.getUser() != null && userId.equals(pomodoro.getUser().getId())
                            ? Optional.of(pomodoro)
                            : Optional.empty();
                }
                case "findAllByUserId", "findAllByUserIdAndTypeAndCreatedBetween", "findAllByUserIdAndTypeBefore" -> List.of();
                case "countCompletedByUserIdAndTypeAndFinishedBetween" -> 0L;
                default -> defaultValue(args, methodName);
            });
        }

        PomodoroGroupJpaRepository pomodoroGroupJpaRepository() {
            return repositoryProxy(PomodoroGroupJpaRepository.class, (methodName, args) -> switch (methodName) {
                case "findByIdAndUserId" -> {
                    UUID groupId = (UUID) args[0];
                    UUID userId = (UUID) args[1];
                    PomodoroGroupEntity group = groups.get(groupId);
                    yield group != null && group.getUser() != null && userId.equals(group.getUser().getId())
                            ? Optional.of(group)
                            : Optional.empty();
                }
                case "findAllByUserIdOrderByNameAsc" -> groups.values().stream()
                        .filter(group -> group.getUser() != null && args[0].equals(group.getUser().getId()))
                        .toList();
                default -> defaultValue(args, methodName);
            });
        }

        UserJpaRepository userJpaRepository() {
            return repositoryProxy(UserJpaRepository.class, (methodName, args) -> switch (methodName) {
                case "findById" -> Optional.ofNullable(users.get((UUID) args[0]));
                case "findByEmail" -> users.values().stream()
                        .filter(user -> user.getEmail().equals(args[0]))
                        .findFirst();
                default -> defaultValue(args, methodName);
            });
        }

        AccountVerificationJpaRepository accountVerificationJpaRepository() {
            return repositoryProxy(AccountVerificationJpaRepository.class, (methodName, args) -> switch (methodName) {
                case "findById" -> Optional.ofNullable(accountVerifications.get((UUID) args[0]));
                case "save" -> {
                    AccountVerificationEntity entity = (AccountVerificationEntity) args[0];
                    accountVerifications.put(entity.getUserId(), entity);
                    yield entity;
                }
                default -> defaultValue(args, methodName);
            });
        }

        private <T> T repositoryProxy(Class<T> repositoryType, RepositoryHandler handler) {
            return repositoryType.cast(Proxy.newProxyInstance(
                    repositoryType.getClassLoader(),
                    new Class<?>[]{repositoryType},
                    (proxy, method, args) -> {
                        String methodName = method.getName();

                        return switch (methodName) {
                            case "toString" -> repositoryType.getSimpleName() + "Stub";
                            case "hashCode" -> System.identityHashCode(proxy);
                            case "equals" -> proxy == args[0];
                            default -> handler.handle(methodName, args == null ? new Object[0] : args);
                        };
                    }
            ));
        }

        private Object defaultValue(Object[] args, String methodName) {
            return switch (methodName) {
                case "saveAndFlush", "saveAll" -> args[0];
                default -> null;
            };
        }

        @FunctionalInterface
        private interface RepositoryHandler {
            Object handle(String methodName, Object[] args);
        }
    }
}
