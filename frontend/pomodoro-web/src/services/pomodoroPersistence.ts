import {
  createPomodoroGroup as createPomodoroGroupApi,
  listPomodoroGroups as listPomodoroGroupsApi,
  type CreatePomodoroGroupDTO,
  type PomodoroGroup,
} from "@/api/pomodoroGroups.api";
import {
  finishPomodoro as finishPomodoroApi,
  startPomodoro as startPomodoroApi,
  type StartPomodoroDTO,
} from "@/api/pomodoros.api";
import type { PomodoroSession } from "@/domain/pomodoro/pomodoroTypes";
import { getAuth } from "@/services/authStorage";

export type PomodoroPersistenceMode = "anonymous" | "authenticated";
export type { PomodoroGroup } from "@/api/pomodoroGroups.api";

const ANONYMOUS_GROUPS_KEY = "pomodoro.anonymous.groups.v1";
const ANONYMOUS_SESSIONS_KEY = "pomodoro.anonymous.sessions.v1";

export function getPomodoroPersistenceMode(): PomodoroPersistenceMode {
  return getAuth() == null ? "anonymous" : "authenticated";
}

export async function listPomodoroGroups(
  mode: PomodoroPersistenceMode = getPomodoroPersistenceMode()
): Promise<PomodoroGroup[]> {
  if (mode === "authenticated") {
    return listPomodoroGroupsApi();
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
    return startPomodoroApi(body);
  }

  const session: PomodoroSession = {
    id: createId(),
    groupId: body.pomodoroGroupId,
    type: body.type,
    startedAt: new Date().toISOString(),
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

  const finishedSession: PomodoroSession = {
    ...session,
    finishedAt: session.finishedAt ?? new Date().toISOString(),
  };

  writeAnonymousSessions(
    sessions.map((item) => (item.id === sessionId ? finishedSession : item))
  );

  return finishedSession;
}

function createId() {
  return crypto.randomUUID();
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
