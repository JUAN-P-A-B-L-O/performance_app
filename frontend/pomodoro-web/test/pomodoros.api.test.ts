import { beforeEach, describe, expect, it, vi } from "vitest";

const httpClientMocks = vi.hoisted(() => ({
  http: {
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const authStorageMocks = vi.hoisted(() => ({
  getAuth: vi.fn(),
}));

const migrationMocks = vi.hoisted(() => ({
  mergeImportedPomodoroAnalytics: vi.fn(),
}));

vi.mock("@/api/httpClient", () => httpClientMocks);
vi.mock("@/services/authStorage", () => authStorageMocks);
vi.mock("@/services/accountDataMigration", () => migrationMocks);

async function importPomodorosApi() {
  return import("@/api/pomodoros.api");
}

function buildAnalytics() {
  return {
    timezone: "UTC",
    startDate: "2026-05-01",
    endDate: "2026-05-31",
    grouping: "DAY" as const,
    summary: {
      totalFocusMinutes: 120,
      totalSessions: 4,
      averageFocusMinutes: 30,
      activeDays: 4,
      currentStreakDays: 2,
      longestStreakDays: 3,
      todayFocusMinutes: 30,
      thisWeekFocusMinutes: 60,
      thisMonthFocusMinutes: 120,
    },
    periods: [],
    weekdayDistribution: [],
    insights: {
      consistencyScore: 40,
      averageSessionsPerActiveDay: 1,
      peakPeriodStart: null,
      peakPeriodFocusMinutes: 0,
      biggestDropPeriodStart: null,
      biggestDropDeltaMinutes: 0,
    },
  };
}

describe("getPomodoroAnalytics", () => {
  beforeEach(() => {
    httpClientMocks.http.get.mockReset();
    httpClientMocks.http.patch.mockReset();
    httpClientMocks.http.delete.mockReset();
    authStorageMocks.getAuth.mockReset();
    migrationMocks.mergeImportedPomodoroAnalytics.mockReset();
    vi.resetModules();
  });

  it("returns backend analytics unchanged when no authenticated user is stored", async () => {
    const analytics = buildAnalytics();
    const filters = {
      startDate: analytics.startDate,
      endDate: analytics.endDate,
      grouping: analytics.grouping,
      timezone: analytics.timezone,
    };

    httpClientMocks.http.get.mockResolvedValue({ data: analytics });
    authStorageMocks.getAuth.mockReturnValue(null);

    const { getPomodoroAnalytics } = await importPomodorosApi();
    const result = await getPomodoroAnalytics(filters);

    expect(httpClientMocks.http.get).toHaveBeenCalledWith("/pomodoros/analytics", {
      params: filters,
    });
    expect(migrationMocks.mergeImportedPomodoroAnalytics).not.toHaveBeenCalled();
    expect(result).toBe(analytics);
  });

  it("merges imported analytics for the authenticated user before returning results", async () => {
    const analytics = buildAnalytics();
    const mergedAnalytics = {
      ...analytics,
      summary: {
        ...analytics.summary,
        totalFocusMinutes: 180,
      },
    };
    const filters = {
      startDate: analytics.startDate,
      endDate: analytics.endDate,
      grouping: analytics.grouping,
      timezone: analytics.timezone,
    };

    httpClientMocks.http.get.mockResolvedValue({ data: analytics });
    authStorageMocks.getAuth.mockReturnValue({
      user: {
        id: "user-42",
      },
    });
    migrationMocks.mergeImportedPomodoroAnalytics.mockReturnValue(mergedAnalytics);

    const { getPomodoroAnalytics } = await importPomodorosApi();
    const result = await getPomodoroAnalytics(filters);

    expect(migrationMocks.mergeImportedPomodoroAnalytics).toHaveBeenCalledWith(
      "user-42",
      analytics,
    );
    expect(result).toBe(mergedAnalytics);
  });
});

describe("pomodoro history api", () => {
  beforeEach(() => {
    httpClientMocks.http.get.mockReset();
    httpClientMocks.http.patch.mockReset();
    httpClientMocks.http.delete.mockReset();
    authStorageMocks.getAuth.mockReset();
    migrationMocks.mergeImportedPomodoroAnalytics.mockReset();
    vi.resetModules();
  });

  it("loads pomodoro history with mapped types and query filters", async () => {
    httpClientMocks.http.get.mockResolvedValue({
      data: [
        {
          id: "session-1",
          minutes: 25,
          type: "POMODORO",
          date: "2026-05-19T10:00:00.000Z",
          pomodoroGroupId: "group-1",
          finishedAt: "2026-05-19T10:25:00.000Z",
          elapsedSeconds: 1500,
          status: "COMPLETED",
        },
        {
          id: "session-2",
          minutes: 5,
          type: "BREAK",
          date: "2026-05-19T10:30:00.000Z",
          pomodoroGroupId: "group-2",
          finishedAt: "2026-05-19T10:35:00.000Z",
          elapsedSeconds: 300,
          status: "COMPLETED",
        },
      ],
    });

    const { listPomodoroSessions } = await importPomodorosApi();
    const result = await listPomodoroSessions({
      startDate: "2026-05-01",
      endDate: "2026-05-31",
      type: "LONG_BREAK",
      status: "COMPLETED",
      timezone: "UTC",
    });

    expect(httpClientMocks.http.get).toHaveBeenCalledWith("/pomodoros", {
      params: {
        startDate: "2026-05-01",
        endDate: "2026-05-31",
        type: "BREAK",
        status: "COMPLETED",
        timezone: "UTC",
      },
    });
    expect(result[0]?.type).toBe("POMODORO");
    expect(result[1]?.type).toBe("SHORT_BREAK");
  });

  it("updates a pomodoro session correction", async () => {
    httpClientMocks.http.patch.mockResolvedValue({
      data: {
        id: "session-1",
        minutes: 25,
        type: "POMODORO",
        date: "2026-05-19T10:00:00.000Z",
        pomodoroGroupId: "group-9",
        finishedAt: "2026-05-19T10:20:00.000Z",
        elapsedSeconds: 1200,
        status: "PARTIAL",
      },
    });

    const { updatePomodoroSession } = await importPomodorosApi();
    const result = await updatePomodoroSession("session-1", {
      elapsedSeconds: 1200,
      pomodoroGroupId: "group-9",
    });

    expect(httpClientMocks.http.patch).toHaveBeenCalledWith("/pomodoros/session-1", {
      elapsedSeconds: 1200,
      pomodoroGroupId: "group-9",
    });
    expect(result.status).toBe("PARTIAL");
    expect(result.groupId).toBe("group-9");
  });

  it("loads a single pomodoro session by id", async () => {
    httpClientMocks.http.get.mockResolvedValue({
      data: {
        id: "session-7",
        minutes: 15,
        type: "BREAK",
        date: "2026-05-19T11:00:00.000Z",
        pomodoroGroupId: "group-3",
        finishedAt: null,
        elapsedSeconds: null,
        status: null,
      },
    });

    const { getPomodoroSession } = await importPomodorosApi();
    const result = await getPomodoroSession("session-7");

    expect(httpClientMocks.http.get).toHaveBeenCalledWith("/pomodoros/session-7");
    expect(result).toEqual({
      id: "session-7",
      groupId: "group-3",
      type: "LONG_BREAK",
      startedAt: "2026-05-19T11:00:00.000Z",
      finishedAt: undefined,
      elapsedSeconds: undefined,
      status: undefined,
    });
  });

  it("deletes a pomodoro session", async () => {
    httpClientMocks.http.delete.mockResolvedValue({});

    const { deletePomodoroSession } = await importPomodorosApi();
    await deletePomodoroSession("session-1");

    expect(httpClientMocks.http.delete).toHaveBeenCalledWith("/pomodoros/session-1");
  });
});
