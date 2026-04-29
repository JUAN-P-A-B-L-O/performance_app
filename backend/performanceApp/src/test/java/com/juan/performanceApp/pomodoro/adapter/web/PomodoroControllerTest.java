package com.juan.performanceApp.pomodoro.adapter.web;

import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.pomodoro.adapter.web.dto.CreatePomodoroDto;
import com.juan.performanceApp.pomodoro.adapter.web.dto.PomodoroResponseDto;
import com.juan.performanceApp.pomodoro.application.service.PomodoroService;
import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.Instant;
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
