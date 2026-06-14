package com.juan.performanceApp.pomodoro.application.service;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroGroup;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroGroupRepository;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PomodoroOwnershipServiceTest {

    @Test
    void pomodoroServiceFindAllUsesAuthenticatedUserScope() {
        UUID userId = UUID.randomUUID();
        Pomodoro pomodoro = Pomodoro.from(
                UUID.randomUUID(),
                25,
                PomodoroType.POMODORO,
                Instant.parse("2026-04-28T12:00:00Z"),
                null,
                UUID.randomUUID(),
                null,
                null
        );
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository(List.of(pomodoro), pomodoro);
        PomodoroService service = new PomodoroService(repository);

        List<Pomodoro> result = service.findAll(userId);

        assertEquals(List.of(pomodoro), result);
        assertEquals(userId, repository.lastFindAllUserId);
    }

    @Test
    void pomodoroServiceFindByIdUsesAuthenticatedUserScope() {
        UUID pomodoroId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        Pomodoro pomodoro = Pomodoro.from(
                pomodoroId,
                25,
                PomodoroType.POMODORO,
                Instant.parse("2026-04-28T12:00:00Z"),
                null,
                UUID.randomUUID(),
                null,
                null
        );
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository(List.of(), pomodoro);
        PomodoroService service = new PomodoroService(repository);

        Pomodoro result = service.findById(pomodoroId, userId);

        assertEquals(pomodoro, result);
        assertEquals(pomodoroId, repository.lastFindById);
        assertEquals(userId, repository.lastFindByUserId);
    }

    @Test
    void pomodoroServiceFindHistoryBuildsTimezoneAwareDateRangeAndFilters() {
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository(List.of(), null);
        PomodoroService service = new PomodoroService(repository);

        List<Pomodoro> result = service.findHistory(
                userId,
                LocalDate.parse("2026-05-19"),
                LocalDate.parse("2026-05-20"),
                "America/Sao_Paulo",
                groupId,
                PomodoroType.POMODORO,
                PomodoroStatus.COMPLETED
        );

        assertEquals(List.of(), result);
        assertEquals(userId, repository.lastHistoryUserId);
        assertEquals(Instant.parse("2026-05-19T03:00:00Z"), repository.lastHistoryStartInclusive);
        assertEquals(Instant.parse("2026-05-21T03:00:00Z"), repository.lastHistoryEndExclusive);
        assertEquals(groupId, repository.lastHistoryGroupId);
        assertEquals(PomodoroType.POMODORO, repository.lastHistoryType);
        assertEquals(PomodoroStatus.COMPLETED, repository.lastHistoryStatus);
    }

    @Test
    void pomodoroServiceFindHistoryRejectsEndDateBeforeStartDate() {
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository(List.of(), null);
        PomodoroService service = new PomodoroService(repository);

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> service.findHistory(
                        UUID.randomUUID(),
                        LocalDate.parse("2026-05-20"),
                        LocalDate.parse("2026-05-19"),
                        "UTC",
                        null,
                        null,
                        null
                )
        );

        assertEquals("endDate must be on or after startDate", error.getMessage());
    }

    @Test
    void pomodoroServiceUpdateRequiresAtLeastOneCorrectionField() {
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository(List.of(), null);
        PomodoroService service = new PomodoroService(repository);

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> service.updatePomodoro(UUID.randomUUID(), UUID.randomUUID(), null, null)
        );

        assertEquals("At least one correction field is required", error.getMessage());
        assertEquals(0, repository.updateCalls);
    }

    @Test
    void pomodoroGroupServiceFindByIdUsesAuthenticatedUserScope() {
        UUID groupId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        PomodoroGroup expected = new PomodoroGroup(groupId, "Work", "Focus");
        RecordingPomodoroGroupRepository repository = new RecordingPomodoroGroupRepository(expected);
        PomodoroGroupService service = new PomodoroGroupService(repository);

        PomodoroGroup result = service.findById(groupId, userId);

        assertEquals(expected, result);
        assertEquals(groupId, repository.lastFindById);
        assertEquals(userId, repository.lastFindByUserId);
    }

    private static final class RecordingPomodoroRepository implements IPomodoroRepository {
        private final List<Pomodoro> allPomodoros;
        private final Pomodoro pomodoroById;
        private UUID lastFindAllUserId;
        private UUID lastFindById;
        private UUID lastFindByUserId;
        private UUID lastHistoryUserId;
        private Instant lastHistoryStartInclusive;
        private Instant lastHistoryEndExclusive;
        private UUID lastHistoryGroupId;
        private PomodoroType lastHistoryType;
        private PomodoroStatus lastHistoryStatus;
        private int updateCalls;

        private RecordingPomodoroRepository(List<Pomodoro> allPomodoros, Pomodoro pomodoroById) {
            this.allPomodoros = allPomodoros;
            this.pomodoroById = pomodoroById;
        }

        @Override
        public List<Pomodoro> findAll(UUID userId) {
            this.lastFindAllUserId = userId;
            return allPomodoros;
        }

        @Override
        public Pomodoro save(Pomodoro pomodoro, UUID userId) {
            return pomodoro;
        }

        @Override
        public Pomodoro findById(UUID id, UUID userId) {
            this.lastFindById = id;
            this.lastFindByUserId = userId;
            return pomodoroById;
        }

        @Override
        public Pomodoro finish(UUID id, UUID userId) {
            return null;
        }

        @Override
        public List<Pomodoro> findHistory(UUID userId, Instant startInclusive, Instant endExclusive, UUID groupId, PomodoroType type, PomodoroStatus status) {
            this.lastHistoryUserId = userId;
            this.lastHistoryStartInclusive = startInclusive;
            this.lastHistoryEndExclusive = endExclusive;
            this.lastHistoryGroupId = groupId;
            this.lastHistoryType = type;
            this.lastHistoryStatus = status;
            return List.of();
        }

        @Override
        public Pomodoro update(UUID id, UUID userId, Integer elapsedSeconds, UUID pomodoroGroupId) {
            this.updateCalls++;
            return null;
        }

        @Override
        public void delete(UUID id, UUID userId) {
        }

        @Override
        public List<Pomodoro> findAllFocusByUserIdAndCreatedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
            return List.of();
        }

        @Override
        public List<Pomodoro> findAllFocusByUserIdBefore(UUID userId, Instant endExclusive) {
            return List.of();
        }

        @Override
        public long countCompletedFocusByUserIdAndFinishedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
            return 0;
        }
    }

    private static final class RecordingPomodoroGroupRepository implements IPomodoroGroupRepository {
        private final PomodoroGroup group;
        private UUID lastFindById;
        private UUID lastFindByUserId;

        private RecordingPomodoroGroupRepository(PomodoroGroup group) {
            this.group = group;
        }

        @Override
        public List<PomodoroGroup> findAll(UUID userId) {
            return List.of();
        }

        @Override
        public PomodoroGroup save(PomodoroGroup pomodoroGroup, UUID userId) {
            return pomodoroGroup;
        }

        @Override
        public PomodoroGroup findById(UUID id, UUID userId) {
            this.lastFindById = id;
            this.lastFindByUserId = userId;
            return group;
        }
    }
}
