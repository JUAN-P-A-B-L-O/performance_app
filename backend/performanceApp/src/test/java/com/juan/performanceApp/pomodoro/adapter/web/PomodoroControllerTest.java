package com.juan.performanceApp.pomodoro.adapter.web;

import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.pomodoro.adapter.web.dto.CreatePomodoroDto;
import com.juan.performanceApp.pomodoro.adapter.web.dto.PomodoroResponseDto;
import com.juan.performanceApp.pomodoro.adapter.web.dto.UpdatePomodoroDto;
import com.juan.performanceApp.pomodoro.application.service.PomodoroService;
import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PomodoroControllerTest {

    @Test
    void createPomodoroUsesAuthenticatedUserAndReturnsCreatedSession() {
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository();
        PomodoroController controller = new PomodoroController(
                new PomodoroService(repository),
                new StubCurrentAuthenticatedUserProvider(userId)
        );

        ResponseEntity<PomodoroResponseDto> response = controller.createPomodoro(
                new CreatePomodoroDto(25, PomodoroType.POMODORO, groupId)
        );

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertEquals(userId, repository.lastSavedUserId);
        assertEquals(25, repository.lastSavedPomodoro.getMinutes());
        assertEquals(PomodoroType.POMODORO, repository.lastSavedPomodoro.getType());
        assertEquals(groupId, repository.lastSavedPomodoro.getPomodoroGroupId().value());
        assertEquals(repository.lastSavedPomodoro.getId(), response.getBody().id());
        assertEquals(groupId, response.getBody().pomodoroGroupId());
        assertEquals(null, response.getBody().status());
    }

    @Test
    void finishPomodoroReturnsTrackedCompletionFields() {
        UUID userId = UUID.randomUUID();
        UUID pomodoroId = UUID.randomUUID();
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository();
        PomodoroController controller = new PomodoroController(
                new PomodoroService(repository),
                new StubCurrentAuthenticatedUserProvider(userId)
        );

        ResponseEntity<PomodoroResponseDto> response = controller.finishPomodoro(pomodoroId);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(pomodoroId, repository.lastFinishedPomodoroId);
        assertEquals(userId, repository.lastFinishedUserId);
        assertEquals(pomodoroId, response.getBody().id());
        assertEquals(Instant.parse("2026-04-28T12:00:37Z"), response.getBody().finishedAt());
        assertEquals(37, response.getBody().elapsedSeconds());
        assertEquals(PomodoroStatus.PARTIAL, response.getBody().status());
    }

    @Test
    void findAllAppliesHistoryFiltersForAuthenticatedUser() {
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository();
        PomodoroController controller = new PomodoroController(
                new PomodoroService(repository),
                new StubCurrentAuthenticatedUserProvider(userId)
        );

        ResponseEntity<List<PomodoroResponseDto>> response = controller.findAll(
                LocalDate.parse("2026-05-01"),
                LocalDate.parse("2026-05-19"),
                groupId,
                PomodoroType.POMODORO,
                PomodoroStatus.COMPLETED,
                "UTC"
        );

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(userId, repository.lastHistoryUserId);
        assertEquals(LocalDate.parse("2026-05-01"), repository.lastHistoryStartDate);
        assertEquals(LocalDate.parse("2026-05-19"), repository.lastHistoryEndDate);
        assertEquals(groupId, repository.lastHistoryGroupId);
        assertEquals(PomodoroType.POMODORO, repository.lastHistoryType);
        assertEquals(PomodoroStatus.COMPLETED, repository.lastHistoryStatus);
    }

    @Test
    void updatePomodoroUsesAuthenticatedUserAndReturnsCorrectedSession() {
        UUID userId = UUID.randomUUID();
        UUID pomodoroId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository();
        PomodoroController controller = new PomodoroController(
                new PomodoroService(repository),
                new StubCurrentAuthenticatedUserProvider(userId)
        );

        ResponseEntity<PomodoroResponseDto> response = controller.updatePomodoro(
                pomodoroId,
                new UpdatePomodoroDto(1500, groupId)
        );

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(pomodoroId, repository.lastUpdatedPomodoroId);
        assertEquals(userId, repository.lastUpdatedUserId);
        assertEquals(1500, repository.lastUpdatedElapsedSeconds);
        assertEquals(groupId, repository.lastUpdatedGroupId);
        assertEquals(PomodoroStatus.COMPLETED, response.getBody().status());
        assertEquals(1500, response.getBody().elapsedSeconds());
        assertEquals(groupId, response.getBody().pomodoroGroupId());
    }

    @Test
    void deletePomodoroUsesAuthenticatedUserAndReturnsNoContent() {
        UUID userId = UUID.randomUUID();
        UUID pomodoroId = UUID.randomUUID();
        RecordingPomodoroRepository repository = new RecordingPomodoroRepository();
        PomodoroController controller = new PomodoroController(
                new PomodoroService(repository),
                new StubCurrentAuthenticatedUserProvider(userId)
        );

        ResponseEntity<Void> response = controller.deletePomodoro(pomodoroId);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertEquals(pomodoroId, repository.lastDeletedPomodoroId);
        assertEquals(userId, repository.lastDeletedUserId);
    }

    private static final class StubCurrentAuthenticatedUserProvider extends CurrentAuthenticatedUserProvider {
        private final UUID userId;

        private StubCurrentAuthenticatedUserProvider(UUID userId) {
            this.userId = userId;
        }

        @Override
        public UUID requireUserId() {
            return userId;
        }
    }

    private static final class RecordingPomodoroRepository implements IPomodoroRepository {
        private UUID lastSavedUserId;
        private Pomodoro lastSavedPomodoro;
        private UUID lastFinishedPomodoroId;
        private UUID lastFinishedUserId;
        private UUID lastHistoryUserId;
        private LocalDate lastHistoryStartDate;
        private LocalDate lastHistoryEndDate;
        private UUID lastHistoryGroupId;
        private PomodoroType lastHistoryType;
        private PomodoroStatus lastHistoryStatus;
        private UUID lastUpdatedPomodoroId;
        private UUID lastUpdatedUserId;
        private Integer lastUpdatedElapsedSeconds;
        private UUID lastUpdatedGroupId;
        private UUID lastDeletedPomodoroId;
        private UUID lastDeletedUserId;

        @Override
        public List<Pomodoro> findAll(UUID userId) {
            return List.of();
        }

        @Override
        public Pomodoro save(Pomodoro pomodoro, UUID userId) {
            this.lastSavedUserId = userId;
            this.lastSavedPomodoro = pomodoro;
            return Pomodoro.from(
                    pomodoro.getId(),
                    pomodoro.getMinutes(),
                    pomodoro.getType(),
                    pomodoro.get_createdAt(),
                    pomodoro.get_finishedAt(),
                    pomodoro.getPomodoroGroupId().value(),
                    pomodoro.getElapsedSeconds(),
                    pomodoro.getStatus()
            );
        }

        @Override
        public Pomodoro findById(UUID id, UUID userId) {
            return null;
        }

        @Override
        public Pomodoro finish(UUID id, UUID userId) {
            this.lastFinishedPomodoroId = id;
            this.lastFinishedUserId = userId;
            return Pomodoro.from(
                    id,
                    25,
                    PomodoroType.POMODORO,
                    Instant.parse("2026-04-28T12:00:00Z"),
                    Instant.parse("2026-04-28T12:00:37Z"),
                    UUID.randomUUID(),
                    37,
                    PomodoroStatus.PARTIAL
            );
        }

        @Override
        public List<Pomodoro> findHistory(UUID userId, Instant startInclusive, Instant endExclusive, UUID groupId, PomodoroType type, PomodoroStatus status) {
            this.lastHistoryUserId = userId;
            this.lastHistoryStartDate = startInclusive == null ? null : startInclusive.atOffset(java.time.ZoneOffset.UTC).toLocalDate();
            this.lastHistoryEndDate = endExclusive == null ? null : endExclusive.minusSeconds(1).atOffset(java.time.ZoneOffset.UTC).toLocalDate();
            this.lastHistoryGroupId = groupId;
            this.lastHistoryType = type;
            this.lastHistoryStatus = status;
            return List.of();
        }

        @Override
        public Pomodoro update(UUID id, UUID userId, Integer elapsedSeconds, UUID pomodoroGroupId) {
            this.lastUpdatedPomodoroId = id;
            this.lastUpdatedUserId = userId;
            this.lastUpdatedElapsedSeconds = elapsedSeconds;
            this.lastUpdatedGroupId = pomodoroGroupId;
            return Pomodoro.from(
                    id,
                    25,
                    PomodoroType.POMODORO,
                    Instant.parse("2026-04-28T12:00:00Z"),
                    Instant.parse("2026-04-28T12:25:00Z"),
                    pomodoroGroupId,
                    elapsedSeconds,
                    PomodoroStatus.COMPLETED
            );
        }

        @Override
        public void delete(UUID id, UUID userId) {
            this.lastDeletedPomodoroId = id;
            this.lastDeletedUserId = userId;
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
}
