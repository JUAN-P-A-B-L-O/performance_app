import {
  createPomodoroGroup as createPomodoroGroupApi,
  listPomodoroGroups as listPomodoroGroupsApi,
  type CreatePomodoroGroupDTO,
  type PomodoroGroup,
} from "@/api/pomodoroGroups.api";
import {
  deletePomodoroSession as deletePomodoroSessionApi,
  finishPomodoro as finishPomodoroApi,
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
  ensureAuthenticatedPomodoroGroupId,
  getImportedPomodoroCompletedTodayCount,
  listImportedPomodoroGroups,
} from "@/services/accountDataMigration";
import { getAuth } from "@/services/authStorage";

export type PomodoroPersistenceMode = "anonymous" | "authenticated";
export type { PomodoroGroup } from "@/api/pomodoroGroups.api";

const ANONYMOUS_GROUPS_KEY = "pomodoro.anonymous.groups.v1";
const ANONYMOUS_SESSIONS_KEY = "pomodoro.anonymous.sessions.v1";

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
  if (mode === "authenticated") {
    const userId = getAuth()?.user.id;

    if (userId == null) {
      return startPomodoroApi(body);
    }

    const pomodoroGroupId = await ensureAuthenticatedPomodoroGroupId(
      userId,
      body.pomodoroGroupId
    );

    return startPomodoroApi({
      ...body,
      pomodoroGroupId,
    });
  }

  const session: PomodoroSession = {
    id: createId(),
    groupId: body.pomodoroGroupId,
    type: body.type,
    startedAt: new Date().toISOString(),
    status: undefined,
    elapsedSeconds: undefined,
  };

  const sessions = readAnonymousSessions();
  writeAnonymousSessions([session, ...sessions]);

  return session;
}

export async function finishPomodoroSession(
  sessionId: string,
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroSession> {
  if (mode === "authenticated") {
    return finishPomodoroApi(sessionId);
  }

  const sessions = readAnonymousSessions();
  const session = sessions.find((item) => item.id === sessionId);

  if (session == null) {
    throw new Error("Pomodoro session not found");
  }

  const finishedAt = session.finishedAt ?? new Date().toISOString();

  const finishedSession: PomodoroSession = {
    ...session,
    finishedAt,
    elapsedSeconds: calculateElapsedSeconds(session.startedAt, finishedAt),
  };
  finishedSession.status = getSessionStatus(
    finishedSession.type,
    finishedSession.elapsedSeconds ?? 0
  );

  writeAnonymousSessions(
    sessions.map((item) => (item.id === sessionId ? finishedSession : item))
  );

  return finishedSession;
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
      session.type !== "POMODORO" ||
      session.finishedAt == null ||
      session.status !== "COMPLETED"
    ) {
      return false;
    }

    return formatDateKey(session.finishedAt, timezone) === today;
  }).length;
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
}

function createId() {
  return crypto.randomUUID();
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

function getSessionStatus(
  type: PomodoroType,
  elapsedSeconds: number
): PomodoroSessionStatus {
  return elapsedSeconds >= getPlannedDurationSeconds(type)
    ? "COMPLETED"
    : "PARTIAL";
}

function getPlannedDurationSeconds(type: PomodoroType) {
  switch (type) {
    case "POMODORO":
      return 25 * 60;
    case "SHORT_BREAK":
      return 5 * 60;
    case "LONG_BREAK":
      return 15 * 60;
  }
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
  const rawValue = localStorage.getItem(key);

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
  localStorage.setItem(key, JSON.stringify(value));
}
