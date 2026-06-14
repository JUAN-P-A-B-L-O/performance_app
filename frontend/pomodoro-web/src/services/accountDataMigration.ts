import {
  createPomodoroGroup as createPomodoroGroupApi,
  listPomodoroGroups as listPomodoroGroupsApi,
  type PomodoroGroup,
} from "@/api/pomodoroGroups.api";
import type {
  PomodoroSession,
  PomodoroSessionStatus,
  PomodoroType,
} from "@/domain/pomodoro/pomodoroTypes";
import { getDailyGoalProgressContribution } from "@/domain/pomodoro/timer/sessionOutcomeRules";
import type { AuthPayload } from "@/services/authStorage";

const AUTH_DATA_MIGRATION_REPORT_KEY = "auth.dataMigration.report.v1";
export const AUTH_DATA_MIGRATION_COMPLETED_EVENT = "performance-app-auth-data-migration-completed";

const POMODORO_ANONYMOUS_GROUPS_KEY = "pomodoro.anonymous.groups.v1";
const POMODORO_ANONYMOUS_SESSIONS_KEY = "pomodoro.anonymous.sessions.v1";

const GYM_KEYS = [
  "gym:user",
  "gym:exercises",
  "gym:programs",
  "gym:workouts",
  "gym:bodyweights",
  "gym:nutrition",
  "gym:mealTemplates",
  "gym:recovery",
  "gym:goals",
] as const;

type ImportedPomodoroGroupRecord = PomodoroGroup & {
  sourceAnonymousId: string;
  synced: boolean;
};

type AuthDataMigrationReport = {
  status: "success" | "partial";
  pomodoroGroupsImported: number;
  pomodoroSessionsImported: number;
  gymRecordsImported: number;
  conflicts: number;
  failures: number;
};

type ImportedPomodoroAnalytics = {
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

export async function migrateAnonymousDataToAccount(
  auth: AuthPayload
): Promise<AuthDataMigrationReport | null> {
  if (typeof window === "undefined") {
    return null;
  }

  const anonymousPomodoroGroups = readCollection<PomodoroGroup>(POMODORO_ANONYMOUS_GROUPS_KEY);
  const anonymousPomodoroSessions = readCollection<PomodoroSession>(POMODORO_ANONYMOUS_SESSIONS_KEY);
  const hasAnonymousGymData = GYM_KEYS.some((key) =>
    window.localStorage.getItem(resolveGymStorageKey(key, "anonymous")) != null
  );

  if (
    anonymousPomodoroGroups.length === 0
    && anonymousPomodoroSessions.length === 0
    && !hasAnonymousGymData
  ) {
    return null;
  }

  let pomodoroGroupsImported = 0;
  let pomodoroSessionsImported = 0;
  let gymRecordsImported = 0;
  let conflicts = 0;
  let failures = 0;

  try {
    const groupSync = await syncAnonymousPomodoroGroups(
      auth.user.id,
      anonymousPomodoroGroups
    );
    pomodoroGroupsImported += groupSync.imported;
    conflicts += groupSync.conflicts;
    failures += groupSync.failures;

    const importedSessions = importAnonymousPomodoroSessions(
      auth.user.id,
      anonymousPomodoroSessions,
      groupSync.groupIdMap
    );
    pomodoroSessionsImported += importedSessions.imported;

    const gymImport = importAnonymousGymData(auth.user.id);
    gymRecordsImported += gymImport.imported;
    conflicts += gymImport.conflicts;

    clearAnonymousPomodoroData();
    clearAnonymousGymData();
  } catch {
    failures += 1;
  }

  const report: AuthDataMigrationReport = {
    status: failures > 0 ? "partial" : "success",
    pomodoroGroupsImported,
    pomodoroSessionsImported,
    gymRecordsImported,
    conflicts,
    failures,
  };

  writeSessionValue(AUTH_DATA_MIGRATION_REPORT_KEY, report);
  window.dispatchEvent(new Event(AUTH_DATA_MIGRATION_COMPLETED_EVENT));

  return report;
}

export function consumeAuthDataMigrationReport(): AuthDataMigrationReport | null {
  if (typeof window === "undefined") {
    return null;
  }

  const report = readSessionValue<AuthDataMigrationReport>(AUTH_DATA_MIGRATION_REPORT_KEY);

  if (report != null) {
    window.sessionStorage.removeItem(AUTH_DATA_MIGRATION_REPORT_KEY);
  }

  return report;
}

export function listImportedPomodoroGroups(userId: string): PomodoroGroup[] {
  return readImportedPomodoroGroups(userId).map(stripImportedGroupMetadata);
}

export async function ensureAuthenticatedPomodoroGroupId(
  userId: string,
  groupId: string
): Promise<string> {
  const importedGroups = readImportedPomodoroGroups(userId);
  const importedGroup = importedGroups.find((group) => group.id === groupId);

  if (importedGroup == null || importedGroup.synced) {
    return groupId;
  }

  const remoteGroups = await listPomodoroGroupsApi();
  const remoteGroup = await findOrCreateRemotePomodoroGroup(remoteGroups, importedGroup);
  const nextGroups = importedGroups.map((group) => {
    if (group.sourceAnonymousId !== importedGroup.sourceAnonymousId) {
      return group;
    }

    return {
      ...remoteGroup,
      sourceAnonymousId: importedGroup.sourceAnonymousId,
      synced: true,
    };
  });

  writeImportedPomodoroGroups(userId, nextGroups);
  rewriteImportedPomodoroSessionGroupId(userId, importedGroup.id, remoteGroup.id);

  return remoteGroup.id;
}

export function getImportedPomodoroCompletedTodayCount(userId: string, timezone: string): number {
  const today = formatDateKey(new Date(), timezone);

  return readImportedPomodoroSessions(userId).filter((session) => {
    if (
      session.type !== "POMODORO"
      || session.finishedAt == null
      || session.status !== "COMPLETED"
    ) {
      return false;
    }

    return formatDateKey(session.finishedAt, timezone) === today;
  }).length;
}

export function getImportedPomodoroDailyGoalProgress(userId: string, timezone: string): number {
  const today = formatDateKey(new Date(), timezone);

  return roundProgressUnits(readImportedPomodoroSessions(userId).reduce((total, session) => {
    if (session.type !== "POMODORO" || session.finishedAt == null) {
      return total;
    }

    if (formatDateKey(session.finishedAt, timezone) !== today) {
      return total;
    }

    return total + getDailyGoalProgressContribution(
      session.type,
      session.status,
      session.elapsedSeconds,
    );
  }, 0));
}

export function mergeImportedPomodoroAnalytics<
  T extends ImportedPomodoroAnalytics & {
    startDate: string;
    endDate: string;
    grouping: "DAY" | "WEEK" | "MONTH";
    timezone: string;
  },
>(userId: string, analytics: T): T {
  const importedAnalytics = buildImportedPomodoroAnalytics(
    readImportedPomodoroSessions(userId),
    analytics.startDate,
    analytics.endDate,
    analytics.grouping,
    analytics.timezone
  );

  if (importedAnalytics.summary.totalSessions === 0) {
    return analytics;
  }

  const mergedPeriods = mergePeriods(analytics.periods, importedAnalytics.periods);
  const weekdayDistribution = mergeWeekdayDistribution(
    analytics.weekdayDistribution,
    importedAnalytics.weekdayDistribution
  );
  const summary = {
    totalFocusMinutes:
      analytics.summary.totalFocusMinutes + importedAnalytics.summary.totalFocusMinutes,
    totalSessions: analytics.summary.totalSessions + importedAnalytics.summary.totalSessions,
    averageFocusMinutes: 0,
    activeDays: analytics.summary.activeDays + importedAnalytics.summary.activeDays,
    currentStreakDays: Math.max(
      analytics.summary.currentStreakDays,
      importedAnalytics.summary.currentStreakDays
    ),
    longestStreakDays: Math.max(
      analytics.summary.longestStreakDays,
      importedAnalytics.summary.longestStreakDays
    ),
    todayFocusMinutes:
      analytics.summary.todayFocusMinutes + importedAnalytics.summary.todayFocusMinutes,
    thisWeekFocusMinutes:
      analytics.summary.thisWeekFocusMinutes + importedAnalytics.summary.thisWeekFocusMinutes,
    thisMonthFocusMinutes:
      analytics.summary.thisMonthFocusMinutes + importedAnalytics.summary.thisMonthFocusMinutes,
  };

  summary.averageFocusMinutes =
    summary.totalSessions === 0 ? 0 : summary.totalFocusMinutes / summary.totalSessions;

  if (analytics.grouping === "DAY") {
    const streaks = calculateStreaksFromPeriods(mergedPeriods);
    summary.currentStreakDays = streaks.current;
    summary.longestStreakDays = streaks.longest;
  }

  const merged = {
    ...analytics,
    summary,
    periods: mergedPeriods,
    weekdayDistribution,
  };

  return {
    ...merged,
    insights: buildInsightsFromMergedAnalytics(merged),
  };
}

function clearAnonymousPomodoroData() {
  window.localStorage.removeItem(POMODORO_ANONYMOUS_GROUPS_KEY);
  window.localStorage.removeItem(POMODORO_ANONYMOUS_SESSIONS_KEY);
}

function clearAnonymousGymData() {
  GYM_KEYS.forEach((key) => {
    window.localStorage.removeItem(resolveGymStorageKey(key, "anonymous"));
  });
  window.localStorage.removeItem(resolveGymStorageKey("gym:seeded", "anonymous"));
}

async function syncAnonymousPomodoroGroups(
  userId: string,
  anonymousGroups: PomodoroGroup[]
) {
  const remoteGroups = await listPomodoroGroupsApi().catch(() => [] as PomodoroGroup[]);
  const importedGroups = readImportedPomodoroGroups(userId);
  const groupIdMap = new Map<string, string>();
  const nextGroups = [...importedGroups];
  let imported = 0;
  let conflicts = 0;
  let failures = 0;

  for (const anonymousGroup of anonymousGroups) {
    const existingImportedGroup = nextGroups.find(
      (group) => group.sourceAnonymousId === anonymousGroup.id
    );

    if (existingImportedGroup != null) {
      groupIdMap.set(anonymousGroup.id, existingImportedGroup.id);
      continue;
    }

    try {
      const remoteGroup = await findOrCreateRemotePomodoroGroup(remoteGroups, anonymousGroup);
      const duplicateRemote = remoteGroups.some((group) => group.id === remoteGroup.id);

      if (!duplicateRemote) {
        remoteGroups.unshift(remoteGroup);
      } else {
        conflicts += 1;
      }

      nextGroups.push({
        ...remoteGroup,
        sourceAnonymousId: anonymousGroup.id,
        synced: true,
      });
      groupIdMap.set(anonymousGroup.id, remoteGroup.id);
      imported += 1;
    } catch {
      nextGroups.push({
        ...anonymousGroup,
        sourceAnonymousId: anonymousGroup.id,
        synced: false,
      });
      groupIdMap.set(anonymousGroup.id, anonymousGroup.id);
      imported += 1;
      failures += 1;
    }
  }

  writeImportedPomodoroGroups(userId, nextGroups);

  return {
    groupIdMap,
    imported,
    conflicts,
    failures,
  };
}

function importAnonymousPomodoroSessions(
  userId: string,
  anonymousSessions: PomodoroSession[],
  groupIdMap: Map<string, string>
) {
  const existingSessions = readImportedPomodoroSessions(userId);
  const existingIds = new Set(existingSessions.map((session) => session.id));
  const nextSessions = [...existingSessions];
  let imported = 0;

  for (const session of anonymousSessions) {
    if (existingIds.has(session.id)) {
      continue;
    }

    nextSessions.push({
      ...session,
      groupId: groupIdMap.get(session.groupId) ?? session.groupId,
    });
    existingIds.add(session.id);
    imported += 1;
  }

  writeImportedPomodoroSessions(userId, nextSessions);

  return { imported };
}

function importAnonymousGymData(userId: string) {
  let imported = 0;
  let conflicts = 0;

  for (const key of GYM_KEYS) {
    const anonymousKey = resolveGymStorageKey(key, "anonymous");
    const authenticatedKey = resolveGymStorageKey(key, userId);
    const rawAnonymousValue = window.localStorage.getItem(anonymousKey);

    if (rawAnonymousValue == null) {
      continue;
    }

    const anonymousValue = parseJsonValue<unknown>(rawAnonymousValue);

    if (anonymousValue == null) {
      continue;
    }

    const currentValue = parseJsonValue<unknown>(window.localStorage.getItem(authenticatedKey));
    const mergeResult = mergeGymValue(currentValue, anonymousValue);

    if (mergeResult.imported === 0 && mergeResult.conflicts === 0) {
      continue;
    }

    window.localStorage.setItem(authenticatedKey, JSON.stringify(mergeResult.value));
    imported += mergeResult.imported;
    conflicts += mergeResult.conflicts;
  }

  const seededKey = resolveGymStorageKey("gym:seeded", userId);
  window.localStorage.setItem(seededKey, "true");

  return { imported, conflicts };
}

function mergeGymValue(currentValue: unknown, anonymousValue: unknown) {
  if (Array.isArray(currentValue) && Array.isArray(anonymousValue)) {
    return mergeGymCollections(currentValue, anonymousValue);
  }

  if (isObjectRecord(currentValue) && isObjectRecord(anonymousValue)) {
    if (isBlankGymProfile(currentValue)) {
      return { value: anonymousValue, imported: 1, conflicts: 0 };
    }

    return { value: currentValue, imported: 0, conflicts: 1 };
  }

  if (currentValue == null) {
    return { value: anonymousValue, imported: 1, conflicts: 0 };
  }

  return { value: currentValue, imported: 0, conflicts: 1 };
}

function mergeGymCollections(currentValue: unknown[], anonymousValue: unknown[]) {
  const merged = [...currentValue];
  const currentIds = new Set<string>();

  currentValue.forEach((entry) => {
    const entryId = readRecordId(entry);

    if (entryId != null) {
      currentIds.add(entryId);
    }
  });

  let imported = 0;
  let conflicts = 0;

  for (const entry of anonymousValue) {
    const entryId = readRecordId(entry);

    if (entryId == null) {
      conflicts += 1;
      continue;
    }

    if (currentIds.has(entryId)) {
      conflicts += 1;
      continue;
    }

    currentIds.add(entryId);
    merged.push(entry);
    imported += 1;
  }

  return {
    value: merged,
    imported,
    conflicts,
  };
}

function isBlankGymProfile(value: Record<string, unknown>) {
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const nickname = typeof value.nickname === "string" ? value.nickname.trim() : "";
  return name === "" && nickname === "";
}

function readRecordId(value: unknown) {
  if (!isObjectRecord(value) || typeof value.id !== "string" || value.id.trim() === "") {
    return null;
  }

  return value.id;
}

async function findOrCreateRemotePomodoroGroup(
  remoteGroups: PomodoroGroup[],
  group: Pick<PomodoroGroup, "name" | "description">
) {
  const matchedGroup = remoteGroups.find((remoteGroup) =>
    normalizeString(remoteGroup.name) === normalizeString(group.name)
    && normalizeString(remoteGroup.description) === normalizeString(group.description)
  );

  if (matchedGroup != null) {
    return matchedGroup;
  }

  return createPomodoroGroupApi({
    name: group.name,
    description: group.description,
  });
}

function rewriteImportedPomodoroSessionGroupId(
  userId: string,
  previousGroupId: string,
  nextGroupId: string
) {
  if (previousGroupId === nextGroupId) {
    return;
  }

  writeImportedPomodoroSessions(
    userId,
    readImportedPomodoroSessions(userId).map((session) =>
      session.groupId === previousGroupId
        ? { ...session, groupId: nextGroupId }
        : session
    )
  );
}

function buildImportedPomodoroAnalytics(
  sessions: PomodoroSession[],
  startDate: string,
  endDate: string,
  grouping: "DAY" | "WEEK" | "MONTH",
  timezone: string
): ImportedPomodoroAnalytics {
  const filteredSessions = sessions.filter((session) => {
    if (session.type !== "POMODORO" || session.finishedAt == null) {
      return false;
    }

    const dateKey = formatDateKey(session.finishedAt, timezone);
    return dateKey >= startDate && dateKey <= endDate;
  });

  const periodsMap = new Map<string, { periodStart: string; periodEnd: string; focusMinutes: number; sessions: number }>();
  const weekdayMap = new Map<string, { dayOfWeek: string; sessions: number; focusMinutes: number }>();
  const activeDates = new Set<string>();
  let totalFocusMinutes = 0;

  filteredSessions.forEach((session) => {
    const focusMinutes = getFocusMinutesFromSession(session);
    const finishedAt = session.finishedAt as string;
    const period = getPeriodRange(finishedAt, grouping, timezone);
    const weekday = getWeekdayName(finishedAt, timezone);
    const dateKey = formatDateKey(finishedAt, timezone);

    totalFocusMinutes += focusMinutes;
    activeDates.add(dateKey);

    const currentPeriod = periodsMap.get(period.periodStart) ?? {
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      focusMinutes: 0,
      sessions: 0,
    };
    currentPeriod.focusMinutes += focusMinutes;
    currentPeriod.sessions += 1;
    periodsMap.set(period.periodStart, currentPeriod);

    const currentWeekday = weekdayMap.get(weekday) ?? {
      dayOfWeek: weekday,
      sessions: 0,
      focusMinutes: 0,
    };
    currentWeekday.sessions += 1;
    currentWeekday.focusMinutes += focusMinutes;
    weekdayMap.set(weekday, currentWeekday);
  });

  const periods = Array.from(periodsMap.values())
    .sort((left, right) => left.periodStart.localeCompare(right.periodStart))
    .map((period) => ({
      ...period,
      averageFocusMinutes: period.sessions === 0 ? 0 : period.focusMinutes / period.sessions,
    }));

  const summary = {
    totalFocusMinutes,
    totalSessions: filteredSessions.length,
    averageFocusMinutes: filteredSessions.length === 0 ? 0 : totalFocusMinutes / filteredSessions.length,
    activeDays: activeDates.size,
    currentStreakDays: 0,
    longestStreakDays: 0,
    todayFocusMinutes: sumFocusMinutesForRange(
      filteredSessions,
      getPeriodRange(new Date().toISOString(), "DAY", timezone),
      timezone
    ),
    thisWeekFocusMinutes: sumFocusMinutesForRange(
      filteredSessions,
      getPeriodRange(new Date().toISOString(), "WEEK", timezone),
      timezone
    ),
    thisMonthFocusMinutes: sumFocusMinutesForRange(
      filteredSessions,
      getPeriodRange(new Date().toISOString(), "MONTH", timezone),
      timezone
    ),
  };

  const streaks = calculateStreaks(Array.from(activeDates).sort());
  summary.currentStreakDays = streaks.current;
  summary.longestStreakDays = streaks.longest;

  const analytics: ImportedPomodoroAnalytics & {
    startDate: string;
    endDate: string;
    grouping: "DAY" | "WEEK" | "MONTH";
    timezone: string;
  } = {
    summary,
    periods,
    weekdayDistribution: buildWeekdayDistribution(weekdayMap),
    startDate,
    endDate,
    grouping,
    timezone,
    insights: {
      consistencyScore: 0,
      averageSessionsPerActiveDay: 0,
      peakPeriodStart: null,
      peakPeriodFocusMinutes: 0,
      biggestDropPeriodStart: null,
      biggestDropDeltaMinutes: 0,
    },
  };

  analytics.insights = buildInsightsFromMergedAnalytics({
    ...analytics,
  });

  return analytics;
}

function sumFocusMinutesForRange(
  sessions: PomodoroSession[],
  period: { periodStart: string; periodEnd: string },
  timezone: string
) {
  return sessions.reduce((total, session) => {
    if (session.finishedAt == null) {
      return total;
    }

    const dateKey = formatDateKey(session.finishedAt, timezone);
    if (dateKey < period.periodStart || dateKey > period.periodEnd) {
      return total;
    }

    return total + getFocusMinutesFromSession(session);
  }, 0);
}

function getFocusMinutesFromSession(session: PomodoroSession) {
  if (typeof session.elapsedSeconds === "number" && session.elapsedSeconds > 0) {
    return Math.max(1, Math.round(session.elapsedSeconds / 60));
  }

  return getPlannedDurationMinutes(session.type);
}

function getPlannedDurationMinutes(type: PomodoroType) {
  switch (type) {
    case "POMODORO":
      return 25;
    case "SHORT_BREAK":
      return 5;
    case "LONG_BREAK":
      return 15;
  }
}

function buildInsightsFromMergedAnalytics<T extends ImportedPomodoroAnalytics & {
  startDate: string;
  endDate: string;
}>(
  analytics: T
) {
  const totalDays = diffDaysInclusive(analytics.startDate, analytics.endDate);
  const peakPeriod = analytics.periods.reduce(
    (current, period) => (period.focusMinutes > current.focusMinutes ? period : current),
    analytics.periods[0] ?? null
  );

  let biggestDropPeriodStart: string | null = null;
  let biggestDropDeltaMinutes = 0;

  for (let index = 1; index < analytics.periods.length; index += 1) {
    const previousPeriod = analytics.periods[index - 1];
    const currentPeriod = analytics.periods[index];
    const delta = currentPeriod.focusMinutes - previousPeriod.focusMinutes;

    if (delta < biggestDropDeltaMinutes) {
      biggestDropDeltaMinutes = delta;
      biggestDropPeriodStart = currentPeriod.periodStart;
    }
  }

  return {
    consistencyScore: totalDays === 0 ? 0 : (analytics.summary.activeDays / totalDays) * 100,
    averageSessionsPerActiveDay:
      analytics.summary.activeDays === 0
        ? 0
        : analytics.summary.totalSessions / analytics.summary.activeDays,
    peakPeriodStart: peakPeriod?.periodStart ?? null,
    peakPeriodFocusMinutes: peakPeriod?.focusMinutes ?? 0,
    biggestDropPeriodStart,
    biggestDropDeltaMinutes,
  };
}

function buildWeekdayDistribution(
  weekdayMap: Map<string, { dayOfWeek: string; sessions: number; focusMinutes: number }>
) {
  const order = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ];

  return order.map((dayOfWeek) => {
    const value = weekdayMap.get(dayOfWeek);

    return {
      dayOfWeek,
      sessions: value?.sessions ?? 0,
      focusMinutes: value?.focusMinutes ?? 0,
    };
  });
}

function calculateStreaksFromPeriods(
  periods: Array<{ periodStart: string; sessions: number }>
) {
  const activeDates = periods
    .filter((period) => period.sessions > 0)
    .map((period) => period.periodStart);

  return calculateStreaks(activeDates);
}

function calculateStreaks(activeDates: string[]) {
  if (activeDates.length === 0) {
    return { current: 0, longest: 0 };
  }

  let longest = 1;
  let current = 1;
  let running = 1;

  for (let index = 1; index < activeDates.length; index += 1) {
    const previous = activeDates[index - 1];
    const next = activeDates[index];
    const isConsecutive = diffDaysInclusive(previous, next) === 2;

    if (isConsecutive) {
      running += 1;
    } else {
      running = 1;
    }

    longest = Math.max(longest, running);
  }

  const today = new Date().toISOString().slice(0, 10);
  current = 0;
  let cursor = today;

  while (activeDates.includes(cursor)) {
    current += 1;
    cursor = shiftDate(cursor, -1);
  }

  return { current, longest };
}

function roundProgressUnits(value: number) {
  return Math.round(value * 100) / 100;
}

function mergePeriods<
  T extends {
    periodStart: string;
    periodEnd: string;
    focusMinutes: number;
    sessions: number;
    averageFocusMinutes: number;
  },
>(basePeriods: T[], importedPeriods: T[]) {
  const mergedPeriods = new Map<string, T>();

  [...basePeriods, ...importedPeriods].forEach((period) => {
    const current = mergedPeriods.get(period.periodStart);

    if (current == null) {
      mergedPeriods.set(period.periodStart, { ...period });
      return;
    }

    const sessions = current.sessions + period.sessions;
    const focusMinutes = current.focusMinutes + period.focusMinutes;

    mergedPeriods.set(period.periodStart, {
      ...current,
      periodEnd: period.periodEnd > current.periodEnd ? period.periodEnd : current.periodEnd,
      sessions,
      focusMinutes,
      averageFocusMinutes: sessions === 0 ? 0 : focusMinutes / sessions,
    });
  });

  return Array.from(mergedPeriods.values()).sort((left, right) =>
    left.periodStart.localeCompare(right.periodStart)
  );
}

function mergeWeekdayDistribution<
  T extends { dayOfWeek: string; sessions: number; focusMinutes: number },
>(base: T[], imported: T[]) {
  const merged = new Map<string, T>();

  [...base, ...imported].forEach((entry) => {
    const current = merged.get(entry.dayOfWeek);

    if (current == null) {
      merged.set(entry.dayOfWeek, { ...entry });
      return;
    }

    merged.set(entry.dayOfWeek, {
      ...current,
      sessions: current.sessions + entry.sessions,
      focusMinutes: current.focusMinutes + entry.focusMinutes,
    });
  });

  return Array.from(merged.values());
}

function diffDaysInclusive(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 86_400_000)) + 1;
}

function getPeriodRange(
  value: string,
  grouping: "DAY" | "WEEK" | "MONTH",
  timezone: string
) {
  const date = new Date(value);
  const dateKey = formatDateKey(date, timezone);

  switch (grouping) {
    case "DAY":
      return {
        periodStart: dateKey,
        periodEnd: dateKey,
      };
    case "WEEK": {
      const weekday = getWeekdayNumber(date, timezone);
      const periodStart = shiftDate(dateKey, -(weekday - 1));
      return {
        periodStart,
        periodEnd: shiftDate(periodStart, 6),
      };
    }
    case "MONTH": {
      const [year, month] = dateKey.split("-");
      const periodStart = `${year}-${month}-01`;
      const monthEnd = new Date(Date.UTC(Number(year), Number(month), 0));
      const periodEnd = monthEnd.toISOString().slice(0, 10);

      return {
        periodStart,
        periodEnd,
      };
    }
  }
}

function getWeekdayNumber(value: Date, timezone: string) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
  }).format(value);

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return Math.max(1, days.indexOf(weekday) + 1);
}

function getWeekdayName(value: string, timezone: string) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "long",
  }).format(new Date(value));

  return weekday.toUpperCase();
}

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDateKey(value: Date | string, timezone: string) {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const parts = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "00";
  const day = parts.find((part) => part.type === "day")?.value ?? "00";

  return `${year}-${month}-${day}`;
}

function stripImportedGroupMetadata(group: ImportedPomodoroGroupRecord): PomodoroGroup {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
  };
}

function readImportedPomodoroGroups(userId: string) {
  return readCollection<ImportedPomodoroGroupRecord>(getImportedPomodoroGroupsKey(userId));
}

function writeImportedPomodoroGroups(userId: string, groups: ImportedPomodoroGroupRecord[]) {
  writeCollection(getImportedPomodoroGroupsKey(userId), groups);
}

function readImportedPomodoroSessions(userId: string) {
  return readCollection<PomodoroSession>(getImportedPomodoroSessionsKey(userId));
}

function writeImportedPomodoroSessions(userId: string, sessions: PomodoroSession[]) {
  writeCollection(getImportedPomodoroSessionsKey(userId), sessions);
}

function getImportedPomodoroGroupsKey(userId: string) {
  return `pomodoro.user.${userId}.imported-groups.v1`;
}

function getImportedPomodoroSessionsKey(userId: string) {
  return `pomodoro.user.${userId}.imported-sessions.v1`;
}

function resolveGymStorageKey(key: string, scope: string) {
  if (!key.startsWith("gym:")) {
    return key;
  }

  return `gym:${scope}:${key.slice(4)}`;
}

function normalizeString(value: string) {
  return value.trim().toLowerCase();
}

function readCollection<T>(key: string): T[] {
  if (typeof window === "undefined") {
    return [];
  }

  const rawValue = window.localStorage.getItem(key);

  if (rawValue == null) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCollection<T>(key: string, value: T[]) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function parseJsonValue<T>(value: string | null): T | null {
  if (value == null) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function readSessionValue<T>(key: string): T | null {
  return parseJsonValue<T>(window.sessionStorage.getItem(key));
}

function writeSessionValue<T>(key: string, value: T) {
  window.sessionStorage.setItem(key, JSON.stringify(value));
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null && !Array.isArray(value);
}

export type { AuthDataMigrationReport, PomodoroSessionStatus };
