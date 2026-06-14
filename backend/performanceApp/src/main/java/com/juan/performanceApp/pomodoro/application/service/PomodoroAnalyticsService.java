package com.juan.performanceApp.pomodoro.application.service;

import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;

@Service
public class PomodoroAnalyticsService {
    private final PomodoroService pomodoroService;

    public PomodoroAnalyticsService(PomodoroService pomodoroService) {
        this.pomodoroService = pomodoroService;
    }

    public Result getAnalytics(
            UUID userId,
            LocalDate startDate,
            LocalDate endDate,
            Grouping grouping,
            String timezone
    ) {
        ZoneId zoneId = ZoneId.of(timezone);

        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException("startDate and endDate are required");
        }

        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("endDate must be on or after startDate");
        }

        Instant startInclusive = startDate.atStartOfDay(zoneId).toInstant();
        Instant endExclusive = endDate.plusDays(1).atStartOfDay(zoneId).toInstant();

        List<Pomodoro> rangePomodoros = pomodoroService.findAllFocusByUserIdAndCreatedBetween(
                userId,
                startInclusive,
                endExclusive
        );

        List<Pomodoro> pomodorosUntilEnd = pomodoroService.findAllFocusByUserIdBefore(userId, endExclusive);

        Map<LocalDate, DayStats> byDay = new LinkedHashMap<>();
        for (Pomodoro pomodoro : rangePomodoros) {
            if (!pomodoro.isFinished()) {
                continue;
            }
            LocalDate activityDate = pomodoro.get_createdAt().atZone(zoneId).toLocalDate();
            DayStats dayStats = byDay.computeIfAbsent(activityDate, ignored -> new DayStats());
            dayStats.focusMinutes += pomodoro.getElapsedMinutes();
            dayStats.sessions += 1;
        }

        List<Period> periods = buildPeriods(startDate, endDate, grouping, byDay);
        Summary summary = buildSummary(startDate, endDate, byDay, pomodorosUntilEnd, zoneId);
        List<WeekdayDistribution> weekdayDistribution = buildWeekdayDistribution(byDay);
        Insights insights = buildInsights(periods, summary);

        return new Result(
                timezone,
                startDate,
                endDate,
                grouping,
                summary,
                periods,
                weekdayDistribution,
                insights
        );
    }

    public CompletedTodayCount getCompletedTodayCount(UUID userId, String timezone) {
        ZoneId zoneId = ZoneId.of(timezone);
        LocalDate today = LocalDate.now(zoneId);
        Instant startInclusive = today.atStartOfDay(zoneId).toInstant();
        Instant endExclusive = today.plusDays(1).atStartOfDay(zoneId).toInstant();

        long count = pomodoroService.countCompletedFocusByUserIdAndFinishedBetween(
                userId,
                startInclusive,
                endExclusive
        );

        return new CompletedTodayCount(timezone, today, count);
    }

    public enum Grouping {
        DAY,
        WEEK,
        MONTH
    }

    public enum RangePreset {
        LAST_7_DAYS(7),
        LAST_30_DAYS(30),
        LAST_90_DAYS(90);

        private final int days;

        RangePreset(int days) {
            this.days = days;
        }

        public LocalDate startFrom(LocalDate endDate) {
            return endDate.minusDays(days - 1L);
        }
    }

    public record Result(
            String timezone,
            LocalDate startDate,
            LocalDate endDate,
            Grouping grouping,
            Summary summary,
            List<Period> periods,
            List<WeekdayDistribution> weekdayDistribution,
            Insights insights
    ) {
    }

    public record CompletedTodayCount(
            String timezone,
            LocalDate date,
            long count
    ) {
    }

    public record Summary(
            int totalFocusMinutes,
            int totalSessions,
            double averageFocusMinutes,
            int activeDays,
            int currentStreakDays,
            int longestStreakDays,
            int todayFocusMinutes,
            int thisWeekFocusMinutes,
            int thisMonthFocusMinutes
    ) {
    }

    public record Period(
            LocalDate periodStart,
            LocalDate periodEnd,
            int focusMinutes,
            int sessions,
            double averageFocusMinutes
    ) {
    }

    public record WeekdayDistribution(
            String dayOfWeek,
            int sessions,
            int focusMinutes
    ) {
    }

    public record Insights(
            double consistencyScore,
            double averageSessionsPerActiveDay,
            LocalDate peakPeriodStart,
            int peakPeriodFocusMinutes,
            LocalDate biggestDropPeriodStart,
            int biggestDropDeltaMinutes
    ) {
    }

    private List<Period> buildPeriods(
            LocalDate startDate,
            LocalDate endDate,
            Grouping grouping,
            Map<LocalDate, DayStats> byDay
    ) {
        Map<LocalDate, AggregateStats> aggregates = new LinkedHashMap<>();
        LocalDate cursor = normalizePeriodStart(startDate, grouping);

        while (!cursor.isAfter(endDate)) {
            aggregates.put(cursor, new AggregateStats());
            cursor = nextPeriodStart(cursor, grouping);
        }

        for (Map.Entry<LocalDate, DayStats> entry : byDay.entrySet()) {
            LocalDate bucketStart = normalizePeriodStart(entry.getKey(), grouping);
            AggregateStats aggregateStats = aggregates.computeIfAbsent(bucketStart, ignored -> new AggregateStats());
            aggregateStats.focusMinutes += entry.getValue().focusMinutes;
            aggregateStats.sessions += entry.getValue().sessions;
        }

        List<Period> periods = new ArrayList<>();
        for (Map.Entry<LocalDate, AggregateStats> entry : aggregates.entrySet()) {
            LocalDate periodStart = entry.getKey();
            LocalDate periodEnd = nextPeriodStart(periodStart, grouping).minusDays(1);
            int sessions = entry.getValue().sessions;
            periods.add(new Period(
                    periodStart,
                    periodEnd.isAfter(endDate) ? endDate : periodEnd,
                    entry.getValue().focusMinutes,
                    sessions,
                    sessions == 0 ? 0 : round(((double) entry.getValue().focusMinutes) / sessions)
            ));
        }

        return periods;
    }

    private Summary buildSummary(
            LocalDate startDate,
            LocalDate endDate,
            Map<LocalDate, DayStats> byDay,
            List<Pomodoro> pomodorosUntilEnd,
            ZoneId zoneId
    ) {
        int totalFocusMinutes = byDay.values().stream().mapToInt(day -> day.focusMinutes).sum();
        int totalSessions = byDay.values().stream().mapToInt(day -> day.sessions).sum();
        int activeDays = byDay.size();

        TreeSet<LocalDate> activeDates = new TreeSet<>();
        int todayFocusMinutes = 0;
        int thisWeekFocusMinutes = 0;
        int thisMonthFocusMinutes = 0;
        LocalDate weekStart = endDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate monthStart = endDate.withDayOfMonth(1);

        for (Pomodoro pomodoro : pomodorosUntilEnd) {
            if (!pomodoro.isFinished()) {
                continue;
            }
            LocalDate activityDate = pomodoro.get_createdAt().atZone(zoneId).toLocalDate();
            activeDates.add(activityDate);

            if (activityDate.isEqual(endDate)) {
                todayFocusMinutes += pomodoro.getElapsedMinutes();
            }
            if (!activityDate.isBefore(weekStart) && !activityDate.isAfter(endDate)) {
                thisWeekFocusMinutes += pomodoro.getElapsedMinutes();
            }
            if (!activityDate.isBefore(monthStart) && !activityDate.isAfter(endDate)) {
                thisMonthFocusMinutes += pomodoro.getElapsedMinutes();
            }
        }

        return new Summary(
                totalFocusMinutes,
                totalSessions,
                totalSessions == 0 ? 0 : round(((double) totalFocusMinutes) / totalSessions),
                activeDays,
                calculateCurrentStreak(activeDates, endDate),
                calculateLongestStreak(activeDates),
                todayFocusMinutes,
                thisWeekFocusMinutes,
                thisMonthFocusMinutes
        );
    }

    private List<WeekdayDistribution> buildWeekdayDistribution(Map<LocalDate, DayStats> byDay) {
        Map<DayOfWeek, AggregateStats> distribution = new EnumMap<>(DayOfWeek.class);

        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            distribution.put(dayOfWeek, new AggregateStats());
        }

        for (Map.Entry<LocalDate, DayStats> entry : byDay.entrySet()) {
            AggregateStats stats = distribution.get(entry.getKey().getDayOfWeek());
            stats.focusMinutes += entry.getValue().focusMinutes;
            stats.sessions += entry.getValue().sessions;
        }

        List<WeekdayDistribution> items = new ArrayList<>();
        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            AggregateStats stats = distribution.get(dayOfWeek);
            items.add(new WeekdayDistribution(dayOfWeek.name(), stats.sessions, stats.focusMinutes));
        }
        return items;
    }

    private Insights buildInsights(List<Period> periods, Summary summary) {
        Period peakPeriod = periods.stream()
                .max(Comparator.comparingInt(Period::focusMinutes))
                .orElse(new Period(null, null, 0, 0, 0));

        LocalDate biggestDropPeriodStart = null;
        int biggestDropDelta = 0;

        for (int index = 1; index < periods.size(); index++) {
            int delta = periods.get(index).focusMinutes() - periods.get(index - 1).focusMinutes();
            if (delta < biggestDropDelta) {
                biggestDropDelta = delta;
                biggestDropPeriodStart = periods.get(index).periodStart();
            }
        }

        long totalDays = periods.isEmpty() ? 0 : ChronoUnit.DAYS.between(
                periods.get(0).periodStart(),
                periods.get(periods.size() - 1).periodEnd().plusDays(1)
        );

        double consistencyScore = totalDays == 0 ? 0 : round((summary.activeDays() * 100.0) / totalDays);
        double averageSessionsPerActiveDay = summary.activeDays() == 0
                ? 0
                : round(((double) summary.totalSessions()) / summary.activeDays());

        return new Insights(
                consistencyScore,
                averageSessionsPerActiveDay,
                peakPeriod.periodStart(),
                peakPeriod.focusMinutes(),
                biggestDropPeriodStart,
                biggestDropDelta
        );
    }

    private int calculateCurrentStreak(TreeSet<LocalDate> activeDates, LocalDate endDate) {
        int streak = 0;
        LocalDate cursor = endDate;

        while (activeDates.contains(cursor)) {
            streak += 1;
            cursor = cursor.minusDays(1);
        }

        return streak;
    }

    private int calculateLongestStreak(TreeSet<LocalDate> activeDates) {
        int longest = 0;
        int current = 0;
        LocalDate previous = null;

        for (LocalDate date : activeDates) {
            if (previous != null && previous.plusDays(1).isEqual(date)) {
                current += 1;
            } else {
                current = 1;
            }

            if (current > longest) {
                longest = current;
            }

            previous = date;
        }

        return longest;
    }

    private LocalDate normalizePeriodStart(LocalDate date, Grouping grouping) {
        return switch (grouping) {
            case DAY -> date;
            case WEEK -> date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTH -> date.withDayOfMonth(1);
        };
    }

    private LocalDate nextPeriodStart(LocalDate date, Grouping grouping) {
        return switch (grouping) {
            case DAY -> date.plusDays(1);
            case WEEK -> date.plusWeeks(1);
            case MONTH -> date.plusMonths(1);
        };
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private static final class DayStats {
        private int focusMinutes;
        private int sessions;
    }

    private static final class AggregateStats {
        private int focusMinutes;
        private int sessions;
    }
}
