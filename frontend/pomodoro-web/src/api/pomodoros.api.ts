import axios from "axios";
import { http } from "./httpClient";
import type {
  PomodoroSession,
  PomodoroSessionStatus,
  PomodoroType,
} from "@/domain/pomodoro/pomodoroTypes";
import { mergeImportedPomodoroAnalytics } from "@/services/accountDataMigration";
import { getAuth } from "@/services/authStorage";

type BackendPomodoroType = "POMODORO" | "BREAK";

type BackendPomodoroSession = {
  id: string;
  minutes: number;
  type: BackendPomodoroType;
  date: string;
  pomodoroGroupId: string;
  finishedAt: string | null;
  elapsedSeconds: number | null;
  status: PomodoroSessionStatus | null;
};

type BackendErrorResponse = {
  errorCode?: string;
  message?: string;
};

export class PomodoroApiError extends Error {
  code: string;
  status?: number;

  constructor(message: string, code: string, status?: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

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
  try {
    const { data } = await http.post<BackendPomodoroSession>(
      "/pomodoros/start",
      {
        ...body,
        type: body.type === "POMODORO" ? "POMODORO" : "BREAK",
      }
    );
    return mapSession(data);
  } catch (error) {
    throw mapPomodoroApiError(error, "Unable to start pomodoro.");
  }
}

export async function finishPomodoro(
  sessionId: string
): Promise<PomodoroSession> {
  try {
    const { data } = await http.post<BackendPomodoroSession>(
      `/pomodoros/${sessionId}/finish`
    );
    return mapSession(data);
  } catch (error) {
    throw mapPomodoroApiError(error, "Unable to finish pomodoro.");
  }
}

export async function getPomodoroAnalytics(
  filters: AnalyticsFilters
): Promise<PomodoroAnalytics> {
  const { data } = await http.get<PomodoroAnalytics>("/pomodoros/analytics", {
    params: filters,
  });

  const userId = getAuth()?.user.id;

  if (userId == null) {
    return data;
  }

  return mergeImportedPomodoroAnalytics(userId, data);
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
    finishedAt: session.finishedAt ?? undefined,
    elapsedSeconds: session.elapsedSeconds ?? undefined,
    status: session.status ?? undefined,
  };
}

function mapBackendType(type: BackendPomodoroType, minutes: number): PomodoroType {
  if (type === "POMODORO") {
    return "POMODORO";
  }

  return minutes <= 5 ? "SHORT_BREAK" : "LONG_BREAK";
}

function mapPomodoroApiError(error: unknown, fallbackMessage: string) {
  if (!axios.isAxiosError(error)) {
    return new PomodoroApiError(fallbackMessage, "UNKNOWN_ERROR");
  }

  const status = error.response?.status;
  const data = error.response?.data as BackendErrorResponse | undefined;

  return new PomodoroApiError(
    data?.message || fallbackMessage,
    data?.errorCode || "UNKNOWN_ERROR",
    status
  );
}
