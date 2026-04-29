package com.juan.performanceApp.pomodoro.adapter.web;

import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.pomodoro.application.service.PomodoroAnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/pomodoros/analytics")
public class PomodoroAnalyticsController {
    private final PomodoroAnalyticsService pomodoroAnalyticsService;
    private final CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider;

    public PomodoroAnalyticsController(
            PomodoroAnalyticsService pomodoroAnalyticsService,
            CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider
    ) {
        this.pomodoroAnalyticsService = pomodoroAnalyticsService;
        this.currentAuthenticatedUserProvider = currentAuthenticatedUserProvider;
    }

    @GetMapping
    public ResponseEntity<PomodoroAnalyticsService.Result> getAnalytics(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate,
            @RequestParam(defaultValue = "LAST_30_DAYS") PomodoroAnalyticsService.RangePreset preset,
            @RequestParam(defaultValue = "DAY") PomodoroAnalyticsService.Grouping grouping,
            @RequestParam(defaultValue = "UTC") String timezone
    ) {
        LocalDate effectiveEndDate = endDate == null ? LocalDate.now() : endDate;
        LocalDate effectiveStartDate = startDate == null ? preset.startFrom(effectiveEndDate) : startDate;

        PomodoroAnalyticsService.Result analytics = pomodoroAnalyticsService.getAnalytics(
                currentAuthenticatedUserProvider.requireUserId(),
                effectiveStartDate,
                effectiveEndDate,
                grouping,
                timezone
        );

        return ResponseEntity.ok(analytics);
    }

    @GetMapping("/completed-today-count")
    public ResponseEntity<PomodoroAnalyticsService.CompletedTodayCount> getCompletedTodayCount(
            @RequestParam(defaultValue = "UTC") String timezone
    ) {
        PomodoroAnalyticsService.CompletedTodayCount result = pomodoroAnalyticsService.getCompletedTodayCount(
                currentAuthenticatedUserProvider.requireUserId(),
                timezone
        );

        return ResponseEntity.ok(result);
    }
}
