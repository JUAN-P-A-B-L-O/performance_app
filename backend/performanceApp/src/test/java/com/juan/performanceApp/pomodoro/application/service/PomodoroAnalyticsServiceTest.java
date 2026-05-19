package com.juan.performanceApp.pomodoro.application.service;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroStatus;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroType;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PomodoroAnalyticsServiceTest {

    @Test
    @DisplayName("analytics aggregates totals, streaks, and grouped periods for the authenticated user")
    void getAnalyticsBuildsExpectedSummary() {
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();

        Pomodoro rangeOne = Pomodoro.from(
                UUID.randomUUID(),
                25,
                PomodoroType.POMODORO,
                Instant.parse("2026-04-26T12:00:00Z"),
                Instant.parse("2026-04-26T12:25:00Z"),
                groupId,
                null,
                null
        );
        Pomodoro rangeTwo = Pomodoro.from(
                UUID.randomUUID(),
                30,
                PomodoroType.POMODORO,
                Instant.parse("2026-04-27T12:00:00Z"),
                Instant.parse("2026-04-27T12:30:00Z"),
                groupId,
                null,
                null
        );
        Pomodoro rangeThree = Pomodoro.from(
                UUID.randomUUID(),
                20,
                PomodoroType.POMODORO,
                Instant.parse("2026-04-28T12:00:00Z"),
                Instant.parse("2026-04-28T12:20:00Z"),
                groupId,
                null,
                null
        );

        PomodoroService pomodoroService = new PomodoroService(new StubPomodoroRepository(
                List.of(rangeOne, rangeTwo, rangeThree),
                List.of(rangeOne, rangeTwo, rangeThree)
        ));
        PomodoroAnalyticsService analyticsService = new PomodoroAnalyticsService(pomodoroService);

        PomodoroAnalyticsService.Result result = analyticsService.getAnalytics(
                userId,
                LocalDate.parse("2026-04-26"),
                LocalDate.parse("2026-04-28"),
                PomodoroAnalyticsService.Grouping.DAY,
                "UTC"
        );

        assertEquals(75, result.summary().totalFocusMinutes());
        assertEquals(3, result.summary().totalSessions());
        assertEquals(25.0, result.summary().averageFocusMinutes());
        assertEquals(3, result.summary().activeDays());
        assertEquals(3, result.summary().currentStreakDays());
        assertEquals(3, result.summary().longestStreakDays());
        assertEquals(20, result.summary().todayFocusMinutes());
        assertEquals(3, result.periods().size());
        assertEquals(30, result.insights().peakPeriodFocusMinutes());
    }

    @Test
    @DisplayName("completed today count uses the requested timezone day boundaries")
    void getCompletedTodayCountUsesRequestedTimezone() {
        UUID userId = UUID.randomUUID();
        String timezone = "America/Sao_Paulo";
        ZoneId zoneId = ZoneId.of(timezone);
        LocalDate expectedDate = LocalDate.now(zoneId);

        StubPomodoroRepository repository = new StubPomodoroRepository(List.of(), List.of(), 4L);
        PomodoroAnalyticsService analyticsService = new PomodoroAnalyticsService(new PomodoroService(repository));

        PomodoroAnalyticsService.CompletedTodayCount result = analyticsService.getCompletedTodayCount(userId, timezone);

        assertEquals(timezone, result.timezone());
        assertEquals(expectedDate, result.date());
        assertEquals(4L, result.count());
        assertEquals(expectedDate.atStartOfDay(zoneId).toInstant(), repository.lastCompletedCountStartInclusive);
        assertEquals(expectedDate.plusDays(1).atStartOfDay(zoneId).toInstant(), repository.lastCompletedCountEndExclusive);
    }

    @Test
    @DisplayName("analytics uses elapsed minutes for partial sessions and ignores unfinished ones")
    void getAnalyticsUsesElapsedMinutesForFinishedSessionsOnly() {
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();

        Pomodoro partialSession = Pomodoro.from(
                UUID.randomUUID(),
                25,
                PomodoroType.POMODORO,
                Instant.parse("2026-04-28T12:00:00Z"),
                Instant.parse("2026-04-28T12:05:00Z"),
                groupId,
                null,
                null
        );
        Pomodoro unfinishedSession = Pomodoro.from(
                UUID.randomUUID(),
                25,
                PomodoroType.POMODORO,
                Instant.parse("2026-04-28T13:00:00Z"),
                null,
                groupId,
                null,
                null
        );

        PomodoroService pomodoroService = new PomodoroService(new StubPomodoroRepository(
                List.of(partialSession, unfinishedSession),
                List.of(partialSession, unfinishedSession)
        ));
        PomodoroAnalyticsService analyticsService = new PomodoroAnalyticsService(pomodoroService);

        PomodoroAnalyticsService.Result result = analyticsService.getAnalytics(
                userId,
                LocalDate.parse("2026-04-28"),
                LocalDate.parse("2026-04-28"),
                PomodoroAnalyticsService.Grouping.DAY,
                "UTC"
        );

        assertEquals(5, result.summary().totalFocusMinutes());
        assertEquals(1, result.summary().totalSessions());
        assertEquals(5, result.summary().todayFocusMinutes());
        assertEquals(1, result.periods().size());
        assertEquals(5, result.periods().get(0).focusMinutes());
        assertEquals(1, result.periods().get(0).sessions());
    }

    private static final class StubPomodoroRepository implements IPomodoroRepository {
        private final List<Pomodoro> rangePomodoros;
        private final List<Pomodoro> pomodorosUntilEnd;
        private final long completedCount;
        private Instant lastCompletedCountStartInclusive;
        private Instant lastCompletedCountEndExclusive;

        private StubPomodoroRepository(List<Pomodoro> rangePomodoros, List<Pomodoro> pomodorosUntilEnd) {
            this(rangePomodoros, pomodorosUntilEnd, 0L);
        }

        private StubPomodoroRepository(List<Pomodoro> rangePomodoros, List<Pomodoro> pomodorosUntilEnd, long completedCount) {
            this.rangePomodoros = rangePomodoros;
            this.pomodorosUntilEnd = pomodorosUntilEnd;
            this.completedCount = completedCount;
        }

        @Override
        public List<Pomodoro> findAll(UUID userId) {
            return List.of();
        }

        @Override
        public Pomodoro save(Pomodoro pomodoro, UUID userId) {
            return pomodoro;
        }

        @Override
        public Pomodoro findById(UUID id, UUID userId) {
            return null;
        }

        @Override
        public Pomodoro finish(UUID id, UUID userId) {
            return null;
        }

        @Override
        public List<Pomodoro> findHistory(UUID userId, Instant startInclusive, Instant endExclusive, UUID groupId, PomodoroType type, PomodoroStatus status) {
            return List.of();
        }

        @Override
        public Pomodoro update(UUID id, UUID userId, Integer elapsedSeconds, UUID pomodoroGroupId) {
            return null;
        }

        @Override
        public void delete(UUID id, UUID userId) {
        }

        @Override
        public List<Pomodoro> findAllFocusByUserIdAndCreatedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
            return rangePomodoros;
        }

        @Override
        public List<Pomodoro> findAllFocusByUserIdBefore(UUID userId, Instant endExclusive) {
            return pomodorosUntilEnd;
        }

        @Override
        public long countCompletedFocusByUserIdAndFinishedBetween(UUID userId, Instant startInclusive, Instant endExclusive) {
            this.lastCompletedCountStartInclusive = startInclusive;
            this.lastCompletedCountEndExclusive = endExclusive;
            return completedCount;
        }
    }
}
