import {
  createPomodoroGroup as createPomodoroGroupApi,
  listPomodoroGroups as listPomodoroGroupsApi,
  type CreatePomodoroGroupDTO,
  type PomodoroGroup,
} from "@/api/pomodoroGroups.api";
import {
  deletePomodoroSession as deletePomodoroSessionApi,
  finishPomodoro as finishPomodoroApi,
  getPomodoroSession as getPomodoroSessionApi,
  getCompletedTodayCount as getCompletedTodayCountApi,
  listPomodoroSessions as listPomodoroSessionsApi,
  startPomodoro as startPomodoroApi,
  updatePomodoroSession as updatePomodoroSessionApi,
  type PomodoroHistoryFilters,
  type StartPomodoroDTO,
  type UpdatePomodoroSessionDTO,
} from "@/api/pomodoros.api";
import type {
  PomodoroSession,
  PomodoroSessionStatus,
  PomodoroType,
} from "@/domain/pomodoro/pomodoroTypes";
import {
  countsTowardDailyGoal,
  getDailyGoalProgressContribution,
  getPlannedDurationSecondsForPomodoroType,
  getSessionStatusFromElapsed,
} from "@/domain/pomodoro/timer/sessionOutcomeRules";
import {
  ensureAuthenticatedPomodoroGroupId,
  getImportedPomodoroDailyGoalProgress,
  getImportedPomodoroCompletedTodayCount,
  listImportedPomodoroGroups,
} from "@/services/accountDataMigration";
import { getAuth } from "@/services/authStorage";

export type PomodoroPersistenceMode = "anonymous" | "authenticated";
export type { PomodoroGroup } from "@/api/pomodoroGroups.api";

const ANONYMOUS_GROUPS_KEY = "pomodoro.anonymous.groups.v1";
const ANONYMOUS_SESSIONS_KEY = "pomodoro.anonymous.sessions.v1";
const ACTIVE_SESSION_KEY = "pomodoro.active-session.v1";
const DAILY_TARGET_KEY = "pomodoro.daily-target.v1";
const DEFAULT_DAILY_TARGET = 8;
const MIN_DAILY_TARGET = 1;
const MAX_DAILY_TARGET = 24;

export type ActivePomodoroSession = {
  sessionId: string;
  groupId: string;
  type: PomodoroType;
  startedAt: string;
  plannedMinutes: number;
  mode: PomodoroPersistenceMode;
  state?: "running" | "paused";
  accumulatedElapsedSeconds?: number;
};

export type RecoveredPomodoroSession =
  | {
      state: "running";
      activeSession: ActivePomodoroSession;
      session: PomodoroSession;
      elapsedSeconds: number;
      remainingSeconds: number;
    }
  | {
      state: "paused";
      activeSession: ActivePomodoroSession;
      session: PomodoroSession;
      elapsedSeconds: number;
      remainingSeconds: number;
    }
  | {
      state: "completed" | "partial";
      activeSession: ActivePomodoroSession;
      session: PomodoroSession;
      elapsedSeconds: number;
    };

export function getPomodoroTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

export function getCurrentPomodoroDateKey(
  timezone: string = getPomodoroTimezone()
) {
  return formatDateKey(new Date(), timezone);
}

export function getPomodoroPersistenceMode(): PomodoroPersistenceMode {
  return getAuth() == null ? "anonymous" : "authenticated";
}

export function resolvePomodoroPersistenceMode(isAuthenticated: boolean): PomodoroPersistenceMode {
  return isAuthenticated ? "authenticated" : "anonymous";
}

export function getDefaultDailyPomodoroTarget() {
  return DEFAULT_DAILY_TARGET;
}

export function getDailyPomodoroTarget() {
  if (typeof window === "undefined") {
    return DEFAULT_DAILY_TARGET;
  }

  const rawValue = window.localStorage.getItem(DAILY_TARGET_KEY);

  if (rawValue == null) {
    return DEFAULT_DAILY_TARGET;
  }

  const parsed = Number.parseInt(rawValue, 10);

  if (!Number.isFinite(parsed)) {
    return DEFAULT_DAILY_TARGET;
  }

  return clampDailyTarget(parsed);
}

export function setDailyPomodoroTarget(target: number) {
  const normalizedTarget = clampDailyTarget(target);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(DAILY_TARGET_KEY, String(normalizedTarget));
  }

  return normalizedTarget;
}

export async function listPomodoroGroups(
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroGroup[]> {
  if (mode === "authenticated") {
    const remoteGroups = await listPomodoroGroupsApi();
    const userId = getAuth()?.user.id;

    if (userId == null) {
      return remoteGroups;
    }

    const importedGroups = listImportedPomodoroGroups(userId);
    const remoteGroupIds = new Set(remoteGroups.map((group) => group.id));

    return [
      ...remoteGroups,
      ...importedGroups.filter((group) => !remoteGroupIds.has(group.id)),
    ];
  }

  return readAnonymousGroups();
}

export async function createPomodoroGroup(
  body: CreatePomodoroGroupDTO,
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroGroup> {
  if (mode === "authenticated") {
    return createPomodoroGroupApi(body);
  }

  const group: PomodoroGroup = {
    id: createId(),
    name: body.name,
    description: body.description,
  };

  const groups = readAnonymousGroups();
  writeAnonymousGroups([group, ...groups]);

  return group;
}

export async function startPomodoroSession(
  body: StartPomodoroDTO,
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroSession> {
  let session: PomodoroSession;

  if (mode === "authenticated") {
    const userId = getAuth()?.user.id;

    if (userId == null) {
      session = await startPomodoroApi(body);
    } else {
      const pomodoroGroupId = await ensureAuthenticatedPomodoroGroupId(
        userId,
        body.pomodoroGroupId
      );

      session = await startPomodoroApi({
        ...body,
        pomodoroGroupId,
      });
    }
  } else {
    session = {
      id: createId(),
      groupId: body.pomodoroGroupId,
      type: body.type,
      startedAt: new Date().toISOString(),
      status: undefined,
      elapsedSeconds: 0,
    };

    const sessions = readAnonymousSessions();
    writeAnonymousSessions([session, ...sessions]);
  }

  persistActivePomodoroSession({
    sessionId: session.id,
    groupId: session.groupId,
    type: session.type,
    startedAt: session.startedAt,
    plannedMinutes: body.minutes,
    mode,
    state: "running",
    accumulatedElapsedSeconds: 0,
  });

  return session;
}

export async function finishPomodoroSession(
  sessionId: string,
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode(),
  expectedElapsedSeconds?: number
): Promise<PomodoroSession> {
  if (mode === "authenticated") {
    let session = await finishPomodoroApi(sessionId);
    clearActivePomodoroSession(sessionId);

    const normalizedExpectedElapsedSeconds = normalizeElapsedSeconds(
      expectedElapsedSeconds
    );

    if (
      normalizedExpectedElapsedSeconds != null &&
      session.finishedAt != null &&
      session.elapsedSeconds !== normalizedExpectedElapsedSeconds
    ) {
      try {
        session = await updatePomodoroSessionApi(sessionId, {
          elapsedSeconds: normalizedExpectedElapsedSeconds,
        });
      } catch {
        session = {
          ...session,
          elapsedSeconds: normalizedExpectedElapsedSeconds,
          status: getSessionStatusFromElapsed(
            session.type,
            normalizedExpectedElapsedSeconds
          ),
        };
      }
    }

    return session;
  }

  const sessions = readAnonymousSessions();
  const session = findAnonymousSession(sessionId);

  if (session == null) {
    throw new Error("Pomodoro session not found");
  }

  const finishedAt = session.finishedAt ?? new Date().toISOString();
  const normalizedExpectedElapsedSeconds = normalizeElapsedSeconds(
    expectedElapsedSeconds
  );

  const finishedSession: PomodoroSession = {
    ...session,
    finishedAt,
    elapsedSeconds:
      normalizedExpectedElapsedSeconds
      ?? calculateElapsedSeconds(session.startedAt, finishedAt),
  };
  finishedSession.status = getSessionStatus(
    finishedSession.type,
    finishedSession.elapsedSeconds ?? 0
  );

  const sessionExists = sessions.some((item) => item.id === sessionId);

  writeAnonymousSessions(
    sessionExists
      ? sessions.map((item) => (item.id === sessionId ? finishedSession : item))
      : [finishedSession, ...sessions]
  );
  clearActivePomodoroSession(sessionId);

  return finishedSession;
}

export async function getRecoveredPomodoroSession(): Promise<RecoveredPomodoroSession | null> {
  const storedActiveSession = readActivePomodoroSession();

  if (storedActiveSession == null) {
    return null;
  }

  let session: PomodoroSession;
  let resolvedMode: PomodoroPersistenceMode;

  try {
    const recoveredSession = await getRecoverableSession(storedActiveSession);
    session = recoveredSession.session;
    resolvedMode = recoveredSession.mode;
  } catch {
    clearActivePomodoroSession(storedActiveSession.sessionId);
    return null;
  }

  const activeSession = normalizeRecoveredActiveSession(
    storedActiveSession,
    session,
    resolvedMode,
  );

  if (activeSession == null) {
    clearActivePomodoroSession(storedActiveSession.sessionId);
    return null;
  }

  if (session.finishedAt != null || session.status != null) {
    const elapsedSeconds = session.elapsedSeconds ?? calculateElapsedSeconds(
      session.startedAt,
      session.finishedAt ?? new Date().toISOString()
    );
    const state = mapRecoveredState(
      session.status ?? getSessionStatus(session.type, elapsedSeconds)
    );

    clearActivePomodoroSession(activeSession.sessionId);

    return {
      state,
      activeSession,
      session,
      elapsedSeconds,
    };
  }

  const elapsedSeconds = getElapsedSecondsForActiveSession(activeSession);
  const plannedDurationSeconds = Math.max(0, activeSession.plannedMinutes) * 60;
  const remainingSeconds = Math.max(0, plannedDurationSeconds - elapsedSeconds);

  if (activeSession.state === "paused") {
    persistActivePomodoroSession(activeSession);

    return {
      state: "paused",
      activeSession,
      session,
      elapsedSeconds,
      remainingSeconds,
    };
  }

  if (elapsedSeconds >= plannedDurationSeconds) {
    const finishedSession = await finishPomodoroSession(
      activeSession.sessionId,
      activeSession.mode,
      plannedDurationSeconds
    );

    return {
      state: mapRecoveredState(finishedSession.status ?? "COMPLETED"),
      activeSession,
      session: finishedSession,
      elapsedSeconds: finishedSession.elapsedSeconds ?? elapsedSeconds,
    };
  }

  persistActivePomodoroSession(activeSession);

  return {
    state: "running",
    activeSession,
    session,
    elapsedSeconds,
    remainingSeconds,
  };
}

export function updateActivePomodoroSession(session: ActivePomodoroSession) {
  persistActivePomodoroSession(session);
}

export async function getCompletedPomodorosTodayCount(
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode(),
  timezone: string = getPomodoroTimezone()
): Promise<number> {
  if (mode === "authenticated") {
    const result = await getCompletedTodayCountApi(timezone);
    const userId = getAuth()?.user.id;

    return result.count + (userId == null ? 0 : getImportedPomodoroCompletedTodayCount(userId, timezone));
  }

  const today = getCurrentPomodoroDateKey(timezone);

  return readAnonymousSessions().filter((session) => {
    if (
      session.finishedAt == null ||
      !countsTowardDailyGoal(session.type, session.status)
    ) {
      return false;
    }

    return formatDateKey(session.finishedAt, timezone) === today;
  }).length;
}

export async function getDailyGoalProgressToday(
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode(),
  timezone: string = getPomodoroTimezone(),
): Promise<number> {
  if (mode === "authenticated") {
    const today = getCurrentPomodoroDateKey(timezone);
    const remoteSessions = await listPomodoroSessionsApi({
      startDate: today,
      endDate: today,
      timezone,
      type: "POMODORO",
    });
    const userId = getAuth()?.user.id;

    return roundProgressUnits(
      sumDailyGoalProgress(remoteSessions, timezone)
        + (userId == null ? 0 : getImportedPomodoroDailyGoalProgress(userId, timezone)),
    );
  }

  return roundProgressUnits(sumDailyGoalProgress(readAnonymousSessions(), timezone));
}

export async function listPomodoroSessions(
  filters: PomodoroHistoryFilters = {},
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroSession[]> {
  if (mode === "authenticated") {
    return listPomodoroSessionsApi({
      ...filters,
      timezone: filters.timezone ?? getPomodoroTimezone(),
    });
  }

  const timezone = filters.timezone ?? getPomodoroTimezone();

  return readAnonymousSessions()
    .filter((session) => matchesSessionFilters(session, filters, timezone))
    .sort((left, right) => right.startedAt.localeCompare(left.startedAt));
}

export async function updatePomodoroSession(
  sessionId: string,
  body: UpdatePomodoroSessionDTO,
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroSession> {
  if (mode === "authenticated") {
    return updatePomodoroSessionApi(sessionId, body);
  }

  const sessions = readAnonymousSessions();
  const existingSession = sessions.find((item) => item.id === sessionId);

  if (existingSession == null) {
    throw new Error("Pomodoro session not found");
  }

  if (body.elapsedSeconds != null && existingSession.finishedAt == null) {
    throw new Error("Only finished pomodoro sessions can be corrected");
  }

  const updatedSession: PomodoroSession = {
    ...existingSession,
    groupId: body.pomodoroGroupId ?? existingSession.groupId,
    elapsedSeconds: body.elapsedSeconds ?? existingSession.elapsedSeconds,
  };

  if (updatedSession.elapsedSeconds != null) {
    updatedSession.status = getSessionStatus(
      updatedSession.type,
      updatedSession.elapsedSeconds
    );
  }

  writeAnonymousSessions(
    sessions.map((item) => (item.id === sessionId ? updatedSession : item))
  );

  return updatedSession;
}

export async function deletePomodoroSession(
  sessionId: string,
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<void> {
  if (mode === "authenticated") {
    await deletePomodoroSessionApi(sessionId);
    return;
  }

  const sessions = readAnonymousSessions();
  writeAnonymousSessions(sessions.filter((item) => item.id !== sessionId));
  clearActivePomodoroSession(sessionId);
}

async function getPomodoroSession(
  sessionId: string,
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroSession> {
  if (mode === "authenticated") {
    return getPomodoroSessionApi(sessionId);
  }

  const session = findAnonymousSession(sessionId);

  if (session == null) {
    throw new Error("Pomodoro session not found");
  }

  return session;
}

function createId() {
  return crypto.randomUUID();
}

function clampDailyTarget(target: number) {
  return Math.min(MAX_DAILY_TARGET, Math.max(MIN_DAILY_TARGET, Math.round(target)));
}

function calculateElapsedSeconds(startedAt: string, finishedAt: string) {
  const startedAtDate = new Date(startedAt);
  const finishedAtDate = new Date(finishedAt);

  if (
    Number.isNaN(startedAtDate.getTime()) ||
    Number.isNaN(finishedAtDate.getTime())
  ) {
    return 0;
  }

  return Math.max(
    0,
    Math.floor((finishedAtDate.getTime() - startedAtDate.getTime()) / 1000)
  );
}

function sumDailyGoalProgress(
  sessions: PomodoroSession[],
  timezone: string
) {
  const today = getCurrentPomodoroDateKey(timezone);

  return sessions.reduce((total, session) => {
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
  }, 0);
}

function normalizeElapsedSeconds(value?: number) {
  if (value == null || !Number.isFinite(value)) {
    return null;
  }

  return Math.max(0, Math.round(value));
}

function getElapsedSecondsForActiveSession(session: ActivePomodoroSession) {
  const accumulatedElapsedSeconds = normalizeElapsedSeconds(
    session.accumulatedElapsedSeconds
  ) ?? 0;

  if (session.state === "paused") {
    return accumulatedElapsedSeconds;
  }

  return accumulatedElapsedSeconds + calculateElapsedSeconds(
    session.startedAt,
    new Date().toISOString()
  );
}

function getSessionStatus(
  type: PomodoroType,
  elapsedSeconds: number
): PomodoroSessionStatus {
  return getSessionStatusFromElapsed(type, elapsedSeconds);
}

function readAnonymousGroups(): PomodoroGroup[] {
  return readCollection<PomodoroGroup>(ANONYMOUS_GROUPS_KEY);
}

function writeAnonymousGroups(groups: PomodoroGroup[]) {
  writeCollection(ANONYMOUS_GROUPS_KEY, groups);
}

function readAnonymousSessions(): PomodoroSession[] {
  return readCollection<PomodoroSession>(ANONYMOUS_SESSIONS_KEY);
}

function writeAnonymousSessions(sessions: PomodoroSession[]) {
  writeCollection(ANONYMOUS_SESSIONS_KEY, sessions);
}

function persistActivePomodoroSession(session: ActivePomodoroSession) {
  writeValue(ACTIVE_SESSION_KEY, session);
  syncAnonymousActiveSessionSnapshot(session);
}

function readActivePomodoroSession(): ActivePomodoroSession | null {
  const session = readValue<Partial<ActivePomodoroSession>>(ACTIVE_SESSION_KEY);

  if (session == null) {
    return null;
  }

  const type = normalizePomodoroType(session.type);
  const normalizedMode = normalizePersistenceMode(session.mode);
  const normalizedPlannedMinutes = normalizePlannedMinutes(
    session.plannedMinutes,
    type,
  );

  if (
    typeof session.sessionId !== "string" ||
    session.sessionId.length === 0 ||
    type == null ||
    normalizedPlannedMinutes == null
  ) {
    return null;
  }

  return {
    sessionId: session.sessionId,
    groupId: typeof session.groupId === "string" ? session.groupId : "",
    type,
    startedAt: normalizeIsoString(session.startedAt) ?? "",
    plannedMinutes: normalizedPlannedMinutes,
    mode: normalizedMode ?? getPomodoroPersistenceMode(),
    state: session.state === "paused" ? "paused" as const : "running" as const,
    accumulatedElapsedSeconds: normalizeElapsedSeconds(
      session.accumulatedElapsedSeconds
    ) ?? 0,
  };
}

function clearActivePomodoroSession(sessionId?: string) {
  if (sessionId == null) {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
    return;
  }

  const activeSession = readActivePomodoroSession();

  if (activeSession?.sessionId === sessionId) {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  }
}

function mapRecoveredState(status: PomodoroSessionStatus): "completed" | "partial" {
  return status === "COMPLETED" ? "completed" : "partial";
}

function matchesSessionFilters(
  session: PomodoroSession,
  filters: PomodoroHistoryFilters,
  timezone: string
) {
  if (filters.groupId && session.groupId !== filters.groupId) {
    return false;
  }

  if (filters.status && session.status !== filters.status) {
    return false;
  }

  if (filters.type && session.type !== filters.type) {
    return false;
  }

  const sessionDate = formatDateKey(session.startedAt, timezone);

  if (filters.startDate && sessionDate < filters.startDate) {
    return false;
  }

  if (filters.endDate && sessionDate > filters.endDate) {
    return false;
  }

  return true;
}

function formatDateKey(value: Date | string, timezone: string) {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  try {
    return buildDateKey(date, timezone);
  } catch {
    return buildDateKey(date, "UTC");
  }
}

function roundProgressUnits(value: number) {
  return Math.round(value * 100) / 100;
}

function buildDateKey(date: Date, timezone: string) {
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

function readCollection<T>(key: string): T[] {
  const parsed = readValue<unknown>(key);

  return Array.isArray(parsed) ? parsed as T[] : [];
}

function readValue<T>(key: string): T | null {
  const rawValue = localStorage.getItem(key);

  if (rawValue == null) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as T;
  } catch {
    return null;
  }
}

function writeCollection<T>(key: string, value: T[]) {
  writeValue(key, value);
}

function writeValue<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function getRecoverableSession(
  activeSession: ActivePomodoroSession,
): Promise<{
  session: PomodoroSession;
  mode: PomodoroPersistenceMode;
}> {
  const candidateModes = getRecoveryCandidateModes(activeSession.mode);

  for (const mode of candidateModes) {
    try {
      const session = await getPomodoroSession(activeSession.sessionId, mode);
      return { session, mode };
    } catch {
      continue;
    }
  }

  throw new Error("Pomodoro session not found");
}

function getRecoveryCandidateModes(
  preferredMode?: PomodoroPersistenceMode,
) {
  const currentMode = getPomodoroPersistenceMode();
  const supportsAuthenticatedRequests = getAuth() != null;
  const modes: PomodoroPersistenceMode[] = [];
  const supportedModes: PomodoroPersistenceMode[] = supportsAuthenticatedRequests
    ? ["anonymous", "authenticated"]
    : ["anonymous"];

  if (preferredMode != null && supportedModes.includes(preferredMode)) {
    modes.push(preferredMode);
  }

  if (supportedModes.includes(currentMode) && !modes.includes(currentMode)) {
    modes.push(currentMode);
  }

  const alternateMode: PomodoroPersistenceMode =
    currentMode === "authenticated" ? "anonymous" : "authenticated";

  if (supportedModes.includes(alternateMode) && !modes.includes(alternateMode)) {
    modes.push(alternateMode);
  }

  return modes;
}

function normalizeRecoveredActiveSession(
  activeSession: ActivePomodoroSession,
  session: PomodoroSession,
  mode: PomodoroPersistenceMode,
): ActivePomodoroSession | null {
  const type = normalizePomodoroType(activeSession.type) ?? session.type;
  const plannedMinutes =
    normalizePlannedMinutes(activeSession.plannedMinutes, type)
    ?? getPlannedDurationSecondsForPomodoroType(type) / 60;
  const fallbackElapsedSeconds = normalizeElapsedSeconds(session.elapsedSeconds) ?? 0;
  const accumulatedElapsedSeconds = Math.max(
    normalizeElapsedSeconds(activeSession.accumulatedElapsedSeconds) ?? 0,
    fallbackElapsedSeconds,
  );
  const startedAt = normalizeIsoString(activeSession.startedAt) ?? session.startedAt;

  if (startedAt == null) {
    return null;
  }

  const state = startedAt === activeSession.startedAt
    ? activeSession.state === "paused"
      ? "paused" as const
      : "running" as const
    : "paused" as const;

  return {
    sessionId: activeSession.sessionId,
    groupId: activeSession.groupId || session.groupId,
    type,
    startedAt,
    plannedMinutes,
    mode,
    state,
    accumulatedElapsedSeconds,
  };
}

function normalizePersistenceMode(
  mode?: ActivePomodoroSession["mode"],
): PomodoroPersistenceMode | null {
  if (mode === "anonymous" || mode === "authenticated") {
    return mode;
  }

  return null;
}

function normalizePomodoroType(value?: PomodoroType): PomodoroType | null {
  if (
    value === "POMODORO" ||
    value === "SHORT_BREAK" ||
    value === "LONG_BREAK"
  ) {
    return value;
  }

  return null;
}

function normalizePlannedMinutes(
  plannedMinutes: number | undefined,
  type: PomodoroType | null,
) {
  if (Number.isFinite(plannedMinutes) && plannedMinutes != null && plannedMinutes > 0) {
    return Math.round(plannedMinutes);
  }

  if (type == null) {
    return null;
  }

  return getPlannedDurationSecondsForPomodoroType(type) / 60;
}

function normalizeIsoString(value?: string) {
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }

  return Number.isNaN(Date.parse(value)) ? null : value;
}

function findAnonymousSession(sessionId: string) {
  const session = readAnonymousSessions().find((item) => item.id === sessionId);

  if (session != null) {
    return session;
  }

  return buildSessionFromActiveSnapshot(readActivePomodoroSession(), sessionId);
}

function buildSessionFromActiveSnapshot(
  activeSession: ActivePomodoroSession | null,
  sessionId: string,
): PomodoroSession | null {
  if (
    activeSession == null ||
    activeSession.mode !== "anonymous" ||
    activeSession.sessionId !== sessionId ||
    !activeSession.groupId
  ) {
    return null;
  }

  return {
    id: activeSession.sessionId,
    groupId: activeSession.groupId,
    type: activeSession.type,
    startedAt: activeSession.startedAt,
    elapsedSeconds: normalizeElapsedSeconds(
      activeSession.accumulatedElapsedSeconds,
    ) ?? 0,
  };
}

function syncAnonymousActiveSessionSnapshot(session: ActivePomodoroSession) {
  if (session.mode !== "anonymous") {
    return;
  }

  const sessions = readAnonymousSessions();
  const sessionIndex = sessions.findIndex((item) => item.id === session.sessionId);

  if (sessionIndex < 0) {
    return;
  }

  const existingSession = sessions[sessionIndex];

  if (existingSession.finishedAt != null || existingSession.status != null) {
    return;
  }

  const nextSession: PomodoroSession = {
    ...existingSession,
    groupId: session.groupId || existingSession.groupId,
    type: session.type,
    elapsedSeconds: getElapsedSecondsForActiveSession(session),
  };

  if (
    nextSession.groupId === existingSession.groupId &&
    nextSession.type === existingSession.type &&
    nextSession.elapsedSeconds === existingSession.elapsedSeconds
  ) {
    return;
  }

  const nextSessions = [...sessions];
  nextSessions[sessionIndex] = nextSession;
  writeAnonymousSessions(nextSessions);
}
