import { http } from "./httpClient";
import type {
  PomodoroSession,
  PomodoroType,
} from "@/domain/pomodoro/pomodoroTypes";

type BackendPomodoroType = "POMODORO" | "BREAK";

type BackendPomodoroSession = {
  id: string;
  minutes: number;
  type: BackendPomodoroType;
  date: string;
  pomodoroGroupId: string;
};

export type AnalyticsGrouping = "DAY" | "WEEK" | "MONTH";

export type PomodoroAnalytics = {
  timezone: string;
  startDate: string;
  endDate: string;
  grouping: AnalyticsGrouping;
  summary: {
    totalFocusMinutes: number;
    totalSessions: number;
    averageFocusMinutes: number;
    activeDays: number;
    currentStreakDays: number;
    longestStreakDays: number;
    todayFocusMinutes: number;
    thisWeekFocusMinutes: number;
    thisMonthFocusMinutes: number;
  };
  periods: Array<{
    periodStart: string;
    periodEnd: string;
    focusMinutes: number;
    sessions: number;
    averageFocusMinutes: number;
  }>;
  weekdayDistribution: Array<{
    dayOfWeek: string;
    sessions: number;
    focusMinutes: number;
  }>;
  insights: {
    consistencyScore: number;
    averageSessionsPerActiveDay: number;
    peakPeriodStart: string | null;
    peakPeriodFocusMinutes: number;
    biggestDropPeriodStart: string | null;
    biggestDropDeltaMinutes: number;
  };
};

export type CompletedTodayCount = {
  timezone: string;
  date: string;
  count: number;
};

export type StartPomodoroDTO = {
  pomodoroGroupId: string;
  type: PomodoroType;
  minutes: number;
};

type AnalyticsFilters = {
  startDate: string;
  endDate: string;
  grouping: AnalyticsGrouping;
  timezone: string;
};

export async function startPomodoro(
  body: StartPomodoroDTO
): Promise<PomodoroSession> {
  const { data } = await http.post<BackendPomodoroSession>(
    "/pomodoros/start",
    {
      ...body,
      type: body.type === "POMODORO" ? "POMODORO" : "BREAK",
    }
  );
  return mapSession(data);
}

export async function finishPomodoro(
  sessionId: string
): Promise<PomodoroSession> {
  const { data } = await http.post<BackendPomodoroSession>(
    `/pomodoros/${sessionId}/finish`
  );
  return mapSession(data);
}

export async function getPomodoroAnalytics(
  filters: AnalyticsFilters
): Promise<PomodoroAnalytics> {
  const { data } = await http.get<PomodoroAnalytics>("/pomodoros/analytics", {
    params: filters,
  });
  return data;
}

export async function getCompletedTodayCount(
  timezone: string
): Promise<CompletedTodayCount> {
  const { data } = await http.get<CompletedTodayCount>(
    "/pomodoros/analytics/completed-today-count",
    {
      params: { timezone },
    }
  );

  return data;
}

function mapSession(session: BackendPomodoroSession): PomodoroSession {
  return {
    id: session.id,
    groupId: session.pomodoroGroupId,
    type: mapBackendType(session.type, session.minutes),
    startedAt: session.date,
    finishedAt: undefined,
  };
}

function mapBackendType(type: BackendPomodoroType, minutes: number): PomodoroType {
  if (type === "POMODORO") {
    return "POMODORO";
  }

  return minutes <= 5 ? "SHORT_BREAK" : "LONG_BREAK";
}
