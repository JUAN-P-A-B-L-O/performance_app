import type {
  PomodoroSessionStatus,
  PomodoroType,
} from "../pomodoroTypes";

export type TimerSessionState =
  | "active"
  | "paused"
  | "partial"
  | "completed";

export type TimerSessionAction =
  | "pause"
  | "resume"
  | "stop"
  | "finish"
  | "mode-switch";

export type TimerTerminalOutcome = Extract<
  TimerSessionState,
  "partial" | "completed"
>;

export type SessionTransitionResolution =
  | {
      action: "pause";
      nextState: "paused";
      shouldPersist: false;
      countsTowardGoal: false;
    }
  | {
      action: "resume";
      nextState: "active";
      shouldPersist: false;
      countsTowardGoal: false;
    }
  | {
      action: "stop" | "finish" | "mode-switch";
      nextState: TimerTerminalOutcome;
      shouldPersist: true;
      persistedElapsedSeconds: number;
      countsTowardGoal: boolean;
    };

type ResolveTransitionInput = {
  action: TimerSessionAction;
  elapsedSeconds: number;
  plannedDurationSeconds: number;
  requestedOutcome?: TimerTerminalOutcome;
  type?: PomodoroType;
};

/**
 * Source-of-truth timer outcome rules:
 * - active/paused are transient UI states and are never written to history
 * - pause preserves the session in-place without creating a history outcome
 * - stop and mode-switch finalize the current session as partial/completed
 * - completion counts toward goals only for completed focus sessions
 * - repeated terminalization stays stable because outcome is derived from the
 *   same elapsed/planned boundary every time
 */
export function resolveSessionTransition(
  input: ResolveTransitionInput,
): SessionTransitionResolution {
  const normalizedElapsedSeconds = normalizeElapsedSeconds(input.elapsedSeconds);
  const normalizedPlannedDurationSeconds = Math.max(
    0,
    Math.round(input.plannedDurationSeconds),
  );

  if (input.action === "pause") {
    return {
      action: "pause",
      nextState: "paused",
      shouldPersist: false,
      countsTowardGoal: false,
    };
  }

  if (input.action === "resume") {
    return {
      action: "resume",
      nextState: "active",
      shouldPersist: false,
      countsTowardGoal: false,
    };
  }

  const nextState = resolveTerminalOutcome(
    input.requestedOutcome ?? "partial",
    normalizedElapsedSeconds,
    normalizedPlannedDurationSeconds,
  );

  return {
    action: input.action,
    nextState,
    shouldPersist: true,
    persistedElapsedSeconds:
      nextState === "completed"
        ? normalizedPlannedDurationSeconds
        : normalizedElapsedSeconds,
    countsTowardGoal:
      nextState === "completed" && countsTowardDailyGoal(input.type),
  };
}

export function resolveTerminalOutcome(
  requestedOutcome: TimerTerminalOutcome,
  elapsedSeconds: number,
  plannedDurationSeconds: number,
): TimerTerminalOutcome {
  if (requestedOutcome === "completed") {
    return "completed";
  }

  return normalizeElapsedSeconds(elapsedSeconds) >= Math.max(0, plannedDurationSeconds)
    ? "completed"
    : "partial";
}

export function getPlannedDurationSecondsForPomodoroType(type: PomodoroType) {
  switch (type) {
    case "POMODORO":
      return 25 * 60;
    case "SHORT_BREAK":
      return 5 * 60;
    case "LONG_BREAK":
      return 15 * 60;
  }
}

export function getSessionStatusFromElapsed(
  type: PomodoroType,
  elapsedSeconds: number,
): PomodoroSessionStatus {
  return resolveTerminalOutcome(
    "partial",
    elapsedSeconds,
    getPlannedDurationSecondsForPomodoroType(type),
  ) === "completed"
    ? "COMPLETED"
    : "PARTIAL";
}

export function countsTowardDailyGoal(type?: PomodoroType, status?: PomodoroSessionStatus | null) {
  return type === "POMODORO" && status === "COMPLETED";
}

function normalizeElapsedSeconds(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.round(value));
}
