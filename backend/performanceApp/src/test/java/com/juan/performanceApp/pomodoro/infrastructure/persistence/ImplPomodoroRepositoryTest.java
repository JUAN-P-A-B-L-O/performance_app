package com.juan.performanceApp.pomodoro.infrastructure.persistence;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.entity.PomodoroGroupEntity;
import com.juan.performanceApp.pomodoro.infrastructure.persistence.jpa.PomodoroJpaRepository;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ImplPomodoroRepositoryTest {

    @Test
    void finishReturnsExistingFinishedSessionWithoutSavingAgain() {
        UUID pomodoroId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
        Instant finishedAt = createdAt.plusSeconds(42);
        PomodoroGroupEntity groupEntity = new PomodoroGroupEntity(groupId, "Focus", "Deep work", null);
        PomodoroEntity finishedEntity = new PomodoroEntity(
                pomodoroId,
                25,
                PomodoroType.POMODORO,
                groupEntity,
                null,
                createdAt,
                finishedAt,
                42,
                PomodoroStatus.PARTIAL
        );
        AtomicInteger saveCalls = new AtomicInteger();

        PomodoroJpaRepository pomodoroJpaRepository = (PomodoroJpaRepository) Proxy.newProxyInstance(
                PomodoroJpaRepository.class.getClassLoader(),
                new Class[]{PomodoroJpaRepository.class},
                (proxy, method, args) -> {
                    return switch (method.getName()) {
                        case "findByIdAndUserId" -> Optional.of(finishedEntity);
                        case "save" -> {
                            saveCalls.incrementAndGet();
                            yield args[0];
                        }
                        case "hashCode" -> System.identityHashCode(proxy);
                        case "equals" -> proxy == args[0];
                        case "toString" -> "PomodoroJpaRepositoryTestProxy";
                        default -> throw new UnsupportedOperationException(method.getName());
                    };
                }
        );

        ImplPomodoroRepository repository = new ImplPomodoroRepository(
                pomodoroJpaRepository,
                null,
                null
        );

        Pomodoro pomodoro = repository.finish(pomodoroId, userId);

        assertEquals(pomodoroId, pomodoro.getId());
        assertEquals(finishedAt, pomodoro.get_finishedAt());
        assertEquals(42, pomodoro.getElapsedSeconds());
        assertEquals(PomodoroStatus.PARTIAL, pomodoro.getStatus());
        assertEquals(0, saveCalls.get());
    }

    @Test
    void updateRejectsElapsedCorrectionForUnfinishedPomodoro() {
        UUID pomodoroId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
        PomodoroGroupEntity groupEntity = new PomodoroGroupEntity(groupId, "Focus", "Deep work", null);
        PomodoroEntity unfinishedEntity = new PomodoroEntity(
                pomodoroId,
                25,
                PomodoroType.POMODORO,
                groupEntity,
                null,
                createdAt,
                null,
                null,
                null
        );
        AtomicInteger saveCalls = new AtomicInteger();

        PomodoroJpaRepository pomodoroJpaRepository = (PomodoroJpaRepository) Proxy.newProxyInstance(
                PomodoroJpaRepository.class.getClassLoader(),
                new Class[]{PomodoroJpaRepository.class},
                (proxy, method, args) -> {
                    return switch (method.getName()) {
                        case "findByIdAndUserId" -> Optional.of(unfinishedEntity);
                        case "save" -> {
                            saveCalls.incrementAndGet();
                            yield args[0];
                        }
                        case "hashCode" -> System.identityHashCode(proxy);
                        case "equals" -> proxy == args[0];
                        case "toString" -> "PomodoroJpaRepositoryTestProxy";
                        default -> throw new UnsupportedOperationException(method.getName());
                    };
                }
        );

        ImplPomodoroRepository repository = new ImplPomodoroRepository(
                pomodoroJpaRepository,
                null,
                null
        );

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> repository.update(pomodoroId, userId, 1200, null)
        );

        assertEquals("Only finished pomodoros can be corrected", error.getMessage());
        assertEquals(0, saveCalls.get());
    }

    @Test
    void updateRecomputesStatusFromPlannedDurationWhenCorrectingElapsedSeconds() {
        UUID pomodoroId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-04-28T12:00:00Z");
        Instant finishedAt = createdAt.plusSeconds(10);
        PomodoroGroupEntity groupEntity = new PomodoroGroupEntity(groupId, "Focus", "Deep work", null);
        PomodoroEntity finishedEntity = new PomodoroEntity(
                pomodoroId,
                25,
                PomodoroType.POMODORO,
                groupEntity,
                null,
                createdAt,
                finishedAt,
                10,
                PomodoroStatus.PARTIAL
        );

        PomodoroJpaRepository pomodoroJpaRepository = (PomodoroJpaRepository) Proxy.newProxyInstance(
                PomodoroJpaRepository.class.getClassLoader(),
                new Class[]{PomodoroJpaRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "findByIdAndUserId" -> Optional.of(finishedEntity);
                    case "save" -> args[0];
                    case "hashCode" -> System.identityHashCode(proxy);
                    case "equals" -> proxy == args[0];
                    case "toString" -> "PomodoroJpaRepositoryTestProxy";
                    default -> throw new UnsupportedOperationException(method.getName());
                }
        );

        ImplPomodoroRepository repository = new ImplPomodoroRepository(
                pomodoroJpaRepository,
                null,
                null
        );

        Pomodoro correctedPomodoro = repository.update(pomodoroId, userId, 25 * 60, null);

        assertEquals(25 * 60, correctedPomodoro.getElapsedSeconds());
        assertEquals(PomodoroStatus.COMPLETED, correctedPomodoro.getStatus());
    }
}
