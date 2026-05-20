import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./TimerCard.module.scss";
import {
  getBreakRecommendation,
  MODE_MINUTES,
  MODE_TO_TYPE,
  formatMMSS,
} from "../../../domain/pomodoro/timer/timerMachine";
import type { BreakRecommendation, Mode } from "../../../domain/pomodoro/timer/timerMachine";
import type { PomodoroSessionStatus, PomodoroType } from "@/domain/pomodoro/pomodoroTypes";
import {
  resolveSessionTransition,
  type TimerSessionAction,
} from "@/domain/pomodoro/timer/sessionOutcomeRules";
import {
  finishPomodoroSession,
  getPomodoroPersistenceMode,
  getRecoveredPomodoroSession,
  startPomodoroSession,
  updateActivePomodoroSession,
  type ActivePomodoroSession,
  type PomodoroPersistenceMode,
} from "@/services/pomodoroPersistence";

type Props = {
  groupId: string | null;
  completedTodayCount: number;
  dailyGoalProgress: number;
  dailyTarget: number;
  onPomodoroSaved?: () => void;
};

type TimerActiveSession = {
  id: string;
  groupId: string;
  mode: PomodoroPersistenceMode;
  type: PomodoroType;
  startedAt: string;
  plannedMinutes: number;
  state: "running" | "paused";
  accumulatedElapsedSeconds: number;
  token: number;
};

export function TimerCard({
  groupId,
  completedTodayCount,
  dailyGoalProgress,
  dailyTarget,
  onPomodoroSaved,
}: Props) {
  const { t, formatNumber } = useI18n();
  const [mode, setMode] = useState<Mode>("pomodoro");
  const [running, setRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MODE_MINUTES.pomodoro * 60);
  const [completionNotice, setCompletionNotice] = useState<{
    sessionId: string;
    message: string;
  } | null>(null);
  const [saveState, setSaveState] = useState<
    | "idle"
    | "saving-completed"
    | "saving-partial"
    | "switching-completed"
    | "switching-partial"
  >("idle");
  const [isRecoveringSession, setIsRecoveringSession] = useState(true);
  const [recoveryNotice, setRecoveryNotice] = useState<{
    status: "running" | "paused" | "completed" | "partial";
    elapsedSeconds?: number;
    remainingSeconds?: number;
  } | null>(null);
  const [lastSavedStatus, setLastSavedStatus] = useState<PomodoroSessionStatus | null>(null);
  const [lastSavedElapsedSeconds, setLastSavedElapsedSeconds] = useState<number | null>(null);
  const [completedPomodorosCount, setCompletedPomodorosCount] = useState(0);
  const [breakRecommendation, setBreakRecommendation] = useState<BreakRecommendation | null>(null);
  const [isRecommendationOverridden, setIsRecommendationOverridden] = useState(false);
  const activeSessionRef = useRef<TimerActiveSession | null>(null);
  const runningRef = useRef(running);
  const modeRef = useRef(mode);
  const pendingModeRef = useRef<Mode | null>(null);
  const persistingSessionIdRef = useRef<string | null>(null);
  const saveStateRef = useRef<
    | "idle"
    | "saving-completed"
    | "saving-partial"
    | "switching-completed"
    | "switching-partial"
  >("idle");
  const stopAfterStartRef = useRef(false);
  const startTokenRef = useRef(0);
  const completedPomodorosCountRef = useRef(0);
  const completionAlertedSessionIdRef = useRef<string | null>(null);

  const theme = useMemo(() => (mode === "pomodoro" ? "pomodoro" : mode), [mode]);
  const isPersisting = saveState !== "idle";
  const isBusy = isPersisting || isRecoveringSession;
  const dailyProgressRatio = dailyTarget <= 0 ? 0 : Math.min(1, dailyGoalProgress / dailyTarget);
  const remainingTodayCount = Math.max(0, dailyTarget - dailyGoalProgress);
  const formattedDailyGoalProgress = formatNumber(dailyGoalProgress, {
    maximumFractionDigits: 1,
  });
  const formattedRemainingToday = formatNumber(remainingTodayCount, {
    maximumFractionDigits: 1,
  });

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    completedPomodorosCountRef.current = completedPomodorosCount;
  }, [completedPomodorosCount]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.title = running
      ? t("pomodoro.timer.documentTitle.running", { time: formatMMSS(secondsLeft) })
      : t("pomodoro.timer.documentTitle.idle");
  }, [secondsLeft, running, t]);

  function showSessionCompletion(sessionId: string, sessionType: PomodoroType) {
    if (completionAlertedSessionIdRef.current === sessionId) {
      return;
    }

    completionAlertedSessionIdRef.current = sessionId;
    const sessionLabel = getSessionLabel(sessionType, t);
    const message = t("pomodoro.timer.alert.completed.body", {
      session: sessionLabel,
    });

    setCompletionNotice({
      sessionId,
      message,
    });
    playCompletionSound();

    if ("Notification" in window && Notification.permission === "granted") {
      const notification = new Notification(
        t("pomodoro.timer.alert.completed.title", {
          session: sessionLabel,
        }),
        {
          body: message,
          tag: `pomodoro-session-${sessionId}`,
        }
      );

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  }

  const announceRecoveredSessionCompletion = useEffectEvent((sessionId: string, sessionType: PomodoroType) => {
    showSessionCompletion(sessionId, sessionType);
  });

  const syncRunningTimer = useEffectEvent(() => {
    const activeSession = activeSessionRef.current;

    if (!runningRef.current || activeSession == null) {
      return;
    }

    const remainingSeconds = getRemainingSecondsForActiveSession(activeSession);

    if (remainingSeconds <= 0) {
      setSecondsLeft(0);
      setRunning(false);
      setIsPaused(false);
      void persistActiveSession("finish");
      return;
    }

    setSecondsLeft(remainingSeconds);
  });

  useEffect(() => {
    let cancelled = false;

    async function recoverSession() {
      try {
        const recoveredSession = await getRecoveredPomodoroSession();

        if (cancelled || recoveredSession == null) {
          return;
        }

        if (recoveredSession.state === "running") {
          const recoveredMode = getModeFromType(recoveredSession.activeSession.type);
          const recoveryToken = ++startTokenRef.current;
          const remainingSeconds = recoveredSession.remainingSeconds;

          activeSessionRef.current = {
            id: recoveredSession.activeSession.sessionId,
            groupId: recoveredSession.activeSession.groupId,
            mode: recoveredSession.activeSession.mode,
            type: recoveredSession.activeSession.type,
            startedAt: recoveredSession.activeSession.startedAt,
            plannedMinutes: recoveredSession.activeSession.plannedMinutes,
            state: recoveredSession.activeSession.state ?? "running",
            accumulatedElapsedSeconds:
              recoveredSession.activeSession.accumulatedElapsedSeconds ?? 0,
            token: recoveryToken,
          };
          setMode(recoveredMode);
          setSecondsLeft(remainingSeconds);
          setRunning(true);
          setIsPaused(false);
          setLastSavedStatus(null);
          setLastSavedElapsedSeconds(null);
          setCompletionNotice(null);
          setRecoveryNotice({
            status: "running",
            elapsedSeconds: recoveredSession.elapsedSeconds,
            remainingSeconds,
          });
          return;
        }

        if (recoveredSession.state === "paused") {
          const recoveredMode = getModeFromType(recoveredSession.activeSession.type);
          const recoveryToken = ++startTokenRef.current;

          activeSessionRef.current = {
            id: recoveredSession.activeSession.sessionId,
            groupId: recoveredSession.activeSession.groupId,
            mode: recoveredSession.activeSession.mode,
            type: recoveredSession.activeSession.type,
            startedAt: recoveredSession.activeSession.startedAt,
            plannedMinutes: recoveredSession.activeSession.plannedMinutes,
            state: "paused",
            accumulatedElapsedSeconds:
              recoveredSession.activeSession.accumulatedElapsedSeconds ?? recoveredSession.elapsedSeconds,
            token: recoveryToken,
          };
          setMode(recoveredMode);
          setSecondsLeft(recoveredSession.remainingSeconds);
          setRunning(false);
          setIsPaused(true);
          setLastSavedStatus(null);
          setLastSavedElapsedSeconds(null);
          setCompletionNotice(null);
          setRecoveryNotice({
            status: "paused",
            elapsedSeconds: recoveredSession.elapsedSeconds,
            remainingSeconds: recoveredSession.remainingSeconds,
          });
          return;
        }

        activeSessionRef.current = null;
        setRunning(false);
        setIsPaused(false);
        setLastSavedStatus(null);
        setLastSavedElapsedSeconds(null);
        setCompletionNotice(null);
        setRecoveryNotice({
          status: recoveredSession.state,
          elapsedSeconds: recoveredSession.session.elapsedSeconds ?? recoveredSession.elapsedSeconds,
        });

        if (recoveredSession.state === "completed") {
          announceRecoveredSessionCompletion(
            recoveredSession.activeSession.sessionId,
            recoveredSession.activeSession.type
          );

          if (recoveredSession.activeSession.type === "POMODORO") {
            onPomodoroSaved?.();
          }
        }
      } catch {
        if (!cancelled) {
          activeSessionRef.current = null;
          setIsPaused(false);
        }
      } finally {
        if (!cancelled) {
          setIsRecoveringSession(false);
        }
      }
    }

    void recoverSession();

    return () => {
      cancelled = true;
    };
  }, [onPomodoroSaved]);

  useEffect(() => {
    if (!running) return;

    syncRunningTimer();

    const interval = window.setInterval(syncRunningTimer, 1000);
    const handleVisibilityOrFocus = () => {
      syncRunningTimer();
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("pageshow", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("pageshow", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [running]);

  async function handleToggle() {
    if (isRecoveringSession) {
      return;
    }

    if (saveStateRef.current !== "idle") {
      return;
    }

    if (!running) {
      const activeSession = activeSessionRef.current;

      if (activeSession?.state === "paused") {
        const resumedSession = resumeActiveSession(activeSession);

        activeSessionRef.current = resumedSession;
        setSecondsLeft(getRemainingSecondsForActiveSession(resumedSession));
        setRunning(true);
        setIsPaused(false);
        setRecoveryNotice(null);
        setLastSavedStatus(null);
        setLastSavedElapsedSeconds(null);
        setCompletionNotice(null);
        return;
      }

      if (!groupId) {
        alert(t("pomodoro.timer.alert.selectGroup"));
        return;
      }

      if (secondsLeft === 0) {
        setSecondsLeft(MODE_MINUTES[mode] * 60);
      }
      setRunning(true);
      setIsPaused(false);
      setRecoveryNotice(null);
      setLastSavedStatus(null);
      setLastSavedElapsedSeconds(null);
      setCompletionNotice(null);
      stopAfterStartRef.current = false;
      const startToken = ++startTokenRef.current;
      const persistenceMode = getPomodoroPersistenceMode();
      try {
        const sessionType = MODE_TO_TYPE[mode];
        const session = await startPomodoroSession({
          pomodoroGroupId: groupId,
          type: sessionType,
          minutes: MODE_MINUTES[mode],
        }, persistenceMode);

        if (startToken !== startTokenRef.current) {
          void finishPomodoroSession(session.id, persistenceMode);
          return;
        }

        activeSessionRef.current = {
          id: session.id,
          groupId: session.groupId,
          mode: persistenceMode,
          type: sessionType,
          startedAt: session.startedAt,
          plannedMinutes: MODE_MINUTES[mode],
          state: "running",
          accumulatedElapsedSeconds: 0,
          token: startToken,
        };
        setSecondsLeft(getRemainingSecondsForActiveSession(activeSessionRef.current));

        if (breakRecommendation != null) {
          setBreakRecommendation(null);
          setIsRecommendationOverridden(false);
        }

        void requestNotificationPermission();

        if (!runningRef.current || stopAfterStartRef.current || pendingModeRef.current != null) {
          stopAfterStartRef.current = false;
          void persistActiveSession(
            pendingModeRef.current != null ? "mode-switch" : "stop"
          );
        }
      } catch (error) {
        if (startToken !== startTokenRef.current) {
          return;
        }

        setRunning(false);
        activeSessionRef.current = null;
        if (pendingModeRef.current != null) {
          const nextMode = pendingModeRef.current;
          pendingModeRef.current = null;
          applyMode(nextMode);
        }
        alert(error instanceof Error ? error.message : t("pomodoro.timer.alert.startError"));
      }
      return;
    }

    const activeSession = activeSessionRef.current;

    if (activeSession == null) {
      setRunning(false);
      return;
    }

    const pausedSession = pauseActiveSession(activeSession);

    activeSessionRef.current = pausedSession;
    setRunning(false);
    setIsPaused(true);
    setSecondsLeft(getRemainingSecondsForActiveSession(pausedSession));
    setRecoveryNotice({
      status: "paused",
      elapsedSeconds: pausedSession.accumulatedElapsedSeconds,
      remainingSeconds: getRemainingSecondsForActiveSession(pausedSession),
    });
  }

  function selectMode(nextMode: Mode) {
    if (nextMode === mode) {
      return;
    }

    if (breakRecommendation != null) {
      setIsRecommendationOverridden(nextMode !== breakRecommendation.mode);
    }

    if (saveStateRef.current !== "idle") {
      pendingModeRef.current = nextMode;
      return;
    }

    if (running) {
      pendingModeRef.current = nextMode;
      setRunning(false);
      void persistActiveSession("mode-switch");
      return;
    }

    if (activeSessionRef.current != null) {
      pendingModeRef.current = nextMode;
      void persistActiveSession("mode-switch");
      return;
    }

    applyMode(nextMode);
  }

  function applyMode(nextMode: Mode) {
    setMode(nextMode);
    setSecondsLeft(MODE_MINUTES[nextMode] * 60);
    setIsPaused(false);
    setCompletionNotice(null);
    setRecoveryNotice(null);
  }

  async function persistActiveSession(action: Extract<TimerSessionAction, "stop" | "finish" | "mode-switch">) {
    const activeSession = activeSessionRef.current;

    if (activeSession == null) {
      if (persistingSessionIdRef.current != null) {
        return;
      }

      if (pendingModeRef.current != null) {
        const nextMode = pendingModeRef.current;
        pendingModeRef.current = null;
        applyMode(nextMode);
      } else if (action !== "finish") {
        setSecondsLeft(MODE_MINUTES[mode] * 60);
        setIsPaused(false);
      }
      return;
    }

    if (persistingSessionIdRef.current === activeSession.id) {
      return;
    }

    const elapsedSeconds = getElapsedSecondsForActiveSession(activeSession);
    const resolution = resolveSessionTransition({
      action,
      elapsedSeconds,
      plannedDurationSeconds: activeSession.plannedMinutes * 60,
      requestedOutcome: action === "finish" ? "completed" : "partial",
      type: activeSession.type,
    });

    if (!resolution.shouldPersist) {
      return;
    }

    const fallbackSession = action === "mode-switch"
      ? createPausedSnapshot(activeSession, elapsedSeconds)
      : null;
    activeSessionRef.current = fallbackSession;

    if (fallbackSession != null) {
      updateActivePomodoroSession(toStoredActiveSession(fallbackSession));
    }

    persistingSessionIdRef.current = activeSession.id;
    setIsPaused(false);
    setLastSavedStatus(null);
    setLastSavedElapsedSeconds(null);
    updateSaveState(getSaveStateForAction(action, resolution.nextState));
    const sessionToken = activeSession.token;
    let autoPreparedBreakMode: Mode | null = null;
    let didPersist = false;

    try {
      const savedSession = await finishPomodoroSession(
        activeSession.id,
        activeSession.mode,
        resolution.persistedElapsedSeconds
      );
      didPersist = true;
      activeSessionRef.current = null;

      setLastSavedStatus(savedSession.status ?? null);
      setLastSavedElapsedSeconds(savedSession.elapsedSeconds ?? null);

      if (
        savedSession.status === "COMPLETED" &&
        activeSession.type === "POMODORO"
      ) {
        const nextCompletedPomodoros = completedPomodorosCountRef.current + 1;
        const nextRecommendation = getBreakRecommendation(nextCompletedPomodoros);

        completedPomodorosCountRef.current = nextCompletedPomodoros;
        setCompletedPomodorosCount(nextCompletedPomodoros);
        setBreakRecommendation(nextRecommendation);
        setIsRecommendationOverridden(false);
        autoPreparedBreakMode = nextRecommendation.mode;
      }

      if (activeSession.type === "POMODORO") {
        onPomodoroSaved?.();
      }

      if (savedSession.status === "COMPLETED") {
        showSessionCompletion(activeSession.id, activeSession.type);
      }
    } catch {
      setLastSavedStatus(null);
      setLastSavedElapsedSeconds(null);

      if (fallbackSession != null) {
        const remainingSeconds = getRemainingSecondsForActiveSession(fallbackSession);
        setSecondsLeft(remainingSeconds);
        setRunning(false);
        setIsPaused(true);
        setRecoveryNotice({
          status: "paused",
          elapsedSeconds: fallbackSession.accumulatedElapsedSeconds,
          remainingSeconds,
        });
        alert(t("pomodoro.timer.alert.switchError"));
      }
    } finally {
      persistingSessionIdRef.current = null;
      updateSaveState("idle");

      if (sessionToken === startTokenRef.current && didPersist) {
        const nextMode = pendingModeRef.current;
        pendingModeRef.current = null;

        if (nextMode != null) {
          applyMode(nextMode);
        } else if (autoPreparedBreakMode != null) {
          applyMode(autoPreparedBreakMode);
        } else if (resolution.nextState === "partial") {
          setSecondsLeft(MODE_MINUTES[modeRef.current] * 60);
          setIsPaused(false);
        }
      } else if (!didPersist && action === "mode-switch") {
        pendingModeRef.current = null;
      }
    }
  }

  function updateSaveState(
    nextState:
      | "idle"
      | "saving-completed"
      | "saving-partial"
      | "switching-completed"
      | "switching-partial"
  ) {
    saveStateRef.current = nextState;
    setSaveState(nextState);
  }

  function getModeLabel(value: Mode) {
    switch (value) {
      case "pomodoro":
        return t("pomodoro.timer.pomodoro");
      case "short":
        return t("pomodoro.timer.short");
      case "long":
        return t("pomodoro.timer.long");
    }
  }

  const recommendationMessage = breakRecommendation == null
    ? null
    : isRecommendationOverridden
      ? t("pomodoro.timer.recommendation.override", {
          currentMode: getModeLabel(mode),
          suggestedMode: getModeLabel(breakRecommendation.mode),
        })
      : t(`pomodoro.timer.recommendation.${breakRecommendation.mode}`, {
          completed: breakRecommendation.completedPomodoros,
          interval: breakRecommendation.interval,
          mode: getModeLabel(breakRecommendation.mode),
        });

  return (
    <div className={styles.card}>
      <div className={styles.tabs}>
        <button type="button" className={`${styles.tab} ${mode === "pomodoro" ? styles.active : ""}`} onClick={() => selectMode("pomodoro")} disabled={isBusy}>
          {t("pomodoro.timer.pomodoro")}
        </button>
        <button type="button" className={`${styles.tab} ${mode === "short" ? styles.active : ""}`} onClick={() => selectMode("short")} disabled={isBusy}>
          {t("pomodoro.timer.short")}
        </button>
        <button type="button" className={`${styles.tab} ${mode === "long" ? styles.active : ""}`} onClick={() => selectMode("long")} disabled={isBusy}>
          {t("pomodoro.timer.long")}
        </button>
      </div>

      <div className={styles.time}>{formatMMSS(secondsLeft)}</div>

      <button type="button" className={styles.startButton} onClick={handleToggle} disabled={isBusy}>
        {isRecoveringSession
          ? t("pomodoro.timer.recovery.loading")
          : isPersisting
          ? t("pomodoro.timer.saving.cta")
          : running
            ? t("pomodoro.timer.pause")
            : isPaused
              ? t("pomodoro.timer.resume")
              : t("pomodoro.timer.start")}
      </button>

      <div className={styles.hint}>
        {groupId ? t("pomodoro.timer.linked") : t("pomodoro.timer.unlinked")}
      </div>

      <div className={styles.dailyProgress}>
        <div className={styles.dailyProgressHeader}>
          <span className={styles.dailyProgressLabel}>{t("pomodoro.summary.dailyTarget")}</span>
          <strong className={styles.dailyProgressValue}>
            {t("pomodoro.summary.progressValue", {
              progress: formattedDailyGoalProgress,
              target: dailyTarget,
            })}
          </strong>
        </div>
        <div className={styles.dailyProgressBar} aria-hidden="true">
          <div
            className={styles.dailyProgressFill}
            style={{ width: `${Math.max(dailyProgressRatio * 100, dailyGoalProgress > 0 ? 8 : 0)}%` }}
          />
        </div>
        <div className={styles.dailyProgressHint}>
          {t("pomodoro.summary.completedAndRemaining", {
            completed: completedTodayCount,
            remaining: formattedRemainingToday,
          })}
        </div>
        <div className={styles.dailyProgressHint}>
          {t("pomodoro.summary.progressHint", { threshold: 5 })}
        </div>
      </div>

      {recommendationMessage ? (
        <div className={styles.recommendation}>
          {recommendationMessage}
        </div>
      ) : null}

      {recoveryNotice ? (
        <div className={`${styles.sessionStatus} ${styles.recovered}`}>
          {recoveryNotice.status === "running"
            ? t("pomodoro.timer.recovery.resumed", {
                time: formatMMSS(recoveryNotice.remainingSeconds ?? 0),
              })
            : recoveryNotice.status === "paused"
              ? t("pomodoro.timer.recovery.paused", {
                  time: formatMMSS(recoveryNotice.remainingSeconds ?? 0),
                })
            : recoveryNotice.status === "partial"
              ? t("pomodoro.timer.recovery.partial", {
                  time: formatMMSS(recoveryNotice.elapsedSeconds ?? 0),
                })
              : t("pomodoro.timer.recovery.completed")}
        </div>
      ) : null}

      {completionNotice ? (
        <div className={`${styles.sessionStatus} ${styles.completionAlert}`} role="alert">
          {completionNotice.message}
        </div>
      ) : null}

      {saveState === "saving-completed" ? (
        <div className={`${styles.sessionStatus} ${styles.saving}`}>
          {t("pomodoro.timer.saving.completed")}
        </div>
      ) : null}

      {saveState === "saving-partial" ? (
        <div className={`${styles.sessionStatus} ${styles.saving}`}>
          {t("pomodoro.timer.saving.partial")}
        </div>
      ) : null}

      {saveState === "switching-completed" ? (
        <div className={`${styles.sessionStatus} ${styles.saving}`}>
          {t("pomodoro.timer.switching.completed")}
        </div>
      ) : null}

      {saveState === "switching-partial" ? (
        <div className={`${styles.sessionStatus} ${styles.saving}`}>
          {t("pomodoro.timer.switching.partial")}
        </div>
      ) : null}

      {lastSavedStatus ? (
        <div
          className={`${styles.sessionStatus} ${
            lastSavedStatus === "PARTIAL" ? styles.partial : styles.completed
          }`}
        >
          {lastSavedStatus === "PARTIAL"
            ? t("pomodoro.timer.saved.partial", {
                time: formatMMSS(lastSavedElapsedSeconds ?? 0),
              })
            : t("pomodoro.timer.saved.completed")}
        </div>
      ) : null}
    </div>
  );
}

function getModeFromType(type: PomodoroType): Mode {
  switch (type) {
    case "POMODORO":
      return "pomodoro";
    case "SHORT_BREAK":
      return "short";
    case "LONG_BREAK":
      return "long";
  }
}

function pauseActiveSession(
  session: TimerActiveSession
): TimerActiveSession {
  const accumulatedElapsedSeconds = getElapsedSecondsForActiveSession(session);
  const pausedSession = {
    ...session,
    state: "paused" as const,
    accumulatedElapsedSeconds,
  };

  updateActivePomodoroSession({
    ...toStoredActiveSession(pausedSession),
  });

  return pausedSession;
}

function resumeActiveSession(
  session: TimerActiveSession
): TimerActiveSession {
  const resumedSession = {
    ...session,
    startedAt: new Date().toISOString(),
    state: "running" as const,
  };

  updateActivePomodoroSession({
    ...toStoredActiveSession(resumedSession),
  });

  return resumedSession;
}

function getElapsedSecondsForActiveSession(
  session: TimerActiveSession,
  now = Date.now()
) {
  const accumulatedElapsedSeconds = Math.max(
    0,
    session.accumulatedElapsedSeconds ?? 0
  );

  if (session.state === "paused") {
    return accumulatedElapsedSeconds;
  }

  const startedAtTime = Date.parse(session.startedAt);

  if (Number.isNaN(startedAtTime)) {
    return accumulatedElapsedSeconds;
  }

  return accumulatedElapsedSeconds + Math.max(
    0,
    Math.floor((now - startedAtTime) / 1000)
  );
}

function getRemainingSecondsForActiveSession(
  session: TimerActiveSession,
  now = Date.now()
) {
  const plannedDurationSeconds = Math.max(0, session.plannedMinutes) * 60;
  return Math.max(0, plannedDurationSeconds - getElapsedSecondsForActiveSession(session, now));
}

function toStoredActiveSession(session: TimerActiveSession): ActivePomodoroSession {
  return {
    sessionId: session.id,
    groupId: session.groupId,
    type: session.type,
    startedAt: session.startedAt,
    plannedMinutes: session.plannedMinutes,
    mode: session.mode,
    state: session.state,
    accumulatedElapsedSeconds: session.accumulatedElapsedSeconds,
  };
}

function getSessionLabel(
  type: PomodoroType,
  t: ReturnType<typeof useI18n>["t"]
) {
  switch (type) {
    case "POMODORO":
      return t("pomodoro.timer.pomodoro");
    case "SHORT_BREAK":
      return t("pomodoro.timer.short");
    case "LONG_BREAK":
      return t("pomodoro.timer.long");
  }
}

function createPausedSnapshot(
  session: TimerActiveSession,
  elapsedSeconds: number
): TimerActiveSession {
  return {
    ...session,
    startedAt: new Date().toISOString(),
    state: "paused",
    accumulatedElapsedSeconds: elapsedSeconds,
  };
}

function getSaveStateForAction(
  action: Extract<TimerSessionAction, "stop" | "finish" | "mode-switch">,
  nextState: "partial" | "completed"
) {
  if (action === "mode-switch") {
    return nextState === "completed"
      ? "switching-completed"
      : "switching-partial";
  }

  return nextState === "completed"
    ? "saving-completed"
    : "saving-partial";
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    return;
  }

  if (document.visibilityState !== "visible" || Notification.permission !== "default") {
    return;
  }

  try {
    await Notification.requestPermission();
  } catch {
    // Ignore notification permission failures and fall back to in-app alerts.
  }
}

function playCompletionSound() {
  const AudioContextConstructor =
    window.AudioContext ??
    (window as Window & typeof globalThis & {
      webkitAudioContext?: typeof AudioContext;
    }).webkitAudioContext;

  if (AudioContextConstructor == null) {
    return;
  }

  try {
    const audioContext = new AudioContextConstructor();
    const now = audioContext.currentTime;
    const notes = [
      { frequency: 880, start: now, duration: 0.14 },
      { frequency: 1174, start: now + 0.18, duration: 0.18 },
      { frequency: 1318, start: now + 0.4, duration: 0.26 },
    ];

    for (const note of notes) {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = note.frequency;
      gainNode.gain.setValueAtTime(0.0001, note.start);
      gainNode.gain.exponentialRampToValueAtTime(0.18, note.start + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, note.start + note.duration);
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start(note.start);
      oscillator.stop(note.start + note.duration);
    }

    const endAt = now + 1;
    window.setTimeout(() => {
      void audioContext.close().catch(() => undefined);
    }, Math.ceil((endAt - now) * 1000));
  } catch {
    // Ignore audio failures and rely on other alert mechanisms.
  }
}
