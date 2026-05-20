import type { PomodoroType } from "../pomodoroTypes";
import {
  resolveTerminalOutcome,
} from "./sessionOutcomeRules";


/**
 * Modos visuais do timer (UI-friendly)
 */
export type Mode =
  | "pomodoro"
  | "short"
  | "long";

export type TimerPersistenceOutcome =
  | "completed"
  | "partial";

export type BreakRecommendation = {
  completedPomodoros: number;
  interval: number;
  mode: Exclude<Mode, "pomodoro">;
};

/**
 * Duração padrão de cada modo (em minutos)
 */
export const MODE_MINUTES: Record<Mode, number> = {
  pomodoro: 25,
  short: 5,
  long: 15,
};

export const LONG_BREAK_INTERVAL = 4;

/**
 * Mapeia modo da UI para o tipo do backend
 */
export const MODE_TO_TYPE: Record<Mode, PomodoroType> = {
  pomodoro: "POMODORO",
  short: "SHORT_BREAK",
  long: "LONG_BREAK",
};

/**
 * Converte segundos para MM:SS
 */
export function formatMMSS(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0"
  )}`;
}

export function resolvePersistenceOutcome(
  requestedOutcome: TimerPersistenceOutcome,
  startedAt: string,
  plannedMinutes: number,
  now = Date.now(),
): TimerPersistenceOutcome {
  const startedAtTime = Date.parse(startedAt);

  if (Number.isNaN(startedAtTime)) {
    return requestedOutcome;
  }

  return resolveTerminalOutcome(
    requestedOutcome,
    Math.floor((now - startedAtTime) / 1000),
    Math.max(0, plannedMinutes) * 60,
  );
}

export function getBreakRecommendation(
  completedPomodoros: number,
  interval = LONG_BREAK_INTERVAL,
): BreakRecommendation {
  const shouldTakeLongBreak = completedPomodoros > 0 && completedPomodoros % interval === 0;

  return {
    completedPomodoros,
    interval,
    mode: shouldTakeLongBreak ? "long" : "short",
  };
}
