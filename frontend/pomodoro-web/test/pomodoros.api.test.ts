import { beforeEach, describe, expect, it, vi } from "vitest";

const httpClientMocks = vi.hoisted(() => ({
  http: {
    get: vi.fn(),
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
