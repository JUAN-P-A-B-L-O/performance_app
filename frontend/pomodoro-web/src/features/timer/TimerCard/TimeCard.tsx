import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./TimerCard.module.scss";
import {
  getBreakRecommendation,
  MODE_MINUTES,
  MODE_TO_TYPE,
  formatMMSS,
  resolvePersistenceOutcome,
} from "../../../domain/pomodoro/timer/timerMachine";
import type { BreakRecommendation, Mode } from "../../../domain/pomodoro/timer/timerMachine";
import type { PomodoroSessionStatus, PomodoroType } from "@/domain/pomodoro/pomodoroTypes";
import {
  finishPomodoroSession,
  getPomodoroPersistenceMode,
  getRecoveredPomodoroSession,
  startPomodoroSession,
  type PomodoroPersistenceMode,
} from "@/services/pomodoroPersistence";

type Props = {
  groupId: string | null;
  onPomodoroCompleted?: () => void;
};

export function TimerCard({ groupId, onPomodoroCompleted }: Props) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>("pomodoro");
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MODE_MINUTES.pomodoro * 60);
  const [saveState, setSaveState] = useState<"idle" | "saving-completed" | "saving-partial">("idle");
  const [isRecoveringSession, setIsRecoveringSession] = useState(true);
  const [recoveryNotice, setRecoveryNotice] = useState<{
    status: "running" | "completed" | "partial";
    elapsedSeconds?: number;
    remainingSeconds?: number;
  } | null>(null);
  const [lastSavedStatus, setLastSavedStatus] = useState<PomodoroSessionStatus | null>(null);
  const [lastSavedElapsedSeconds, setLastSavedElapsedSeconds] = useState<number | null>(null);
  const [completedPomodorosCount, setCompletedPomodorosCount] = useState(0);
  const [breakRecommendation, setBreakRecommendation] = useState<BreakRecommendation | null>(null);
  const [isRecommendationOverridden, setIsRecommendationOverridden] = useState(false);
  const activeSessionRef = useRef<{
    id: string;
    mode: PomodoroPersistenceMode;
    type: PomodoroType;
    startedAt: string;
    plannedMinutes: number;
    token: number;
  } | null>(null);
  const runningRef = useRef(running);
  const modeRef = useRef(mode);
  const pendingModeRef = useRef<Mode | null>(null);
  const persistingSessionIdRef = useRef<string | null>(null);
  const saveStateRef = useRef<"idle" | "saving-completed" | "saving-partial">("idle");
  const stopAfterStartRef = useRef(false);
  const startTokenRef = useRef(0);
  const completedPomodorosCountRef = useRef(0);

  const theme = useMemo(() => (mode === "pomodoro" ? "pomodoro" : mode), [mode]);
  const isPersisting = saveState !== "idle";
  const isBusy = isPersisting || isRecoveringSession;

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

          activeSessionRef.current = {
            id: recoveredSession.activeSession.sessionId,
            mode: recoveredSession.activeSession.mode,
            type: recoveredSession.activeSession.type,
            startedAt: recoveredSession.activeSession.startedAt,
            plannedMinutes: recoveredSession.activeSession.plannedMinutes,
            token: recoveryToken,
          };
          setMode(recoveredMode);
          setSecondsLeft(recoveredSession.remainingSeconds);
          setRunning(true);
          setLastSavedStatus(null);
          setLastSavedElapsedSeconds(null);
          setRecoveryNotice({
            status: "running",
            elapsedSeconds: recoveredSession.elapsedSeconds,
            remainingSeconds: recoveredSession.remainingSeconds,
          });
          return;
        }

        activeSessionRef.current = null;
        setRunning(false);
        setLastSavedStatus(null);
        setLastSavedElapsedSeconds(null);
        setRecoveryNotice({
          status: recoveredSession.state,
          elapsedSeconds: recoveredSession.session.elapsedSeconds ?? recoveredSession.elapsedSeconds,
        });

        if (
          recoveredSession.state === "completed" &&
          recoveredSession.activeSession.type === "POMODORO"
        ) {
          onPomodoroCompleted?.();
        }
      } catch {
        if (!cancelled) {
          activeSessionRef.current = null;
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
  }, [onPomodoroCompleted]);

  const handleCompletedTick = useEffectEvent(() => {
    void persistActiveSession("completed");
  });

  useEffect(() => {
    if (!running) return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          handleCompletedTick();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [running]);

  async function handleToggle() {
    if (isRecoveringSession) {
      return;
    }

    if (saveStateRef.current !== "idle") {
      return;
    }

    if (!running) {
      if (!groupId) {
        alert(t("pomodoro.timer.alert.selectGroup"));
        return;
      }

      if (secondsLeft === 0) {
        setSecondsLeft(MODE_MINUTES[mode] * 60);
      }
      setRunning(true);
      setRecoveryNotice(null);
      setLastSavedStatus(null);
      setLastSavedElapsedSeconds(null);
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
          mode: persistenceMode,
          type: sessionType,
          startedAt: session.startedAt,
          plannedMinutes: MODE_MINUTES[mode],
          token: startToken,
        };

        if (breakRecommendation != null) {
          setBreakRecommendation(null);
          setIsRecommendationOverridden(false);
        }

        if (!runningRef.current || stopAfterStartRef.current || pendingModeRef.current != null) {
          stopAfterStartRef.current = false;
          void persistActiveSession("partial");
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

    setRunning(false);
    stopAfterStartRef.current = true;
    void persistActiveSession("partial");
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
      stopAfterStartRef.current = true;
      void persistActiveSession("partial");
      return;
    }
    applyMode(nextMode);
  }

  function applyMode(nextMode: Mode) {
    setMode(nextMode);
    setSecondsLeft(MODE_MINUTES[nextMode] * 60);
    setRecoveryNotice(null);
  }

  async function persistActiveSession(outcome: "completed" | "partial") {
    const activeSession = activeSessionRef.current;

    if (activeSession == null) {
      if (persistingSessionIdRef.current != null) {
        return;
      }

      if (pendingModeRef.current != null) {
        const nextMode = pendingModeRef.current;
        pendingModeRef.current = null;
        applyMode(nextMode);
      } else if (outcome === "partial") {
        setSecondsLeft(MODE_MINUTES[mode] * 60);
      }
      return;
    }

    if (persistingSessionIdRef.current === activeSession.id) {
      return;
    }

    const resolvedOutcome = resolvePersistenceOutcome(
      outcome,
      activeSession.startedAt,
      activeSession.plannedMinutes,
    );

    activeSessionRef.current = null;
    persistingSessionIdRef.current = activeSession.id;
    setLastSavedStatus(null);
    setLastSavedElapsedSeconds(null);
    updateSaveState(
      resolvedOutcome === "completed" ? "saving-completed" : "saving-partial"
    );
    const sessionToken = activeSession.token;
    let autoPreparedBreakMode: Mode | null = null;

    try {
      const savedSession = await finishPomodoroSession(
        activeSession.id,
        activeSession.mode
      );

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
        onPomodoroCompleted?.();
      }
    } catch {
      setLastSavedStatus(null);
      setLastSavedElapsedSeconds(null);
    } finally {
      persistingSessionIdRef.current = null;
      updateSaveState("idle");

      if (sessionToken === startTokenRef.current) {
        const nextMode = pendingModeRef.current;
        pendingModeRef.current = null;

        if (nextMode != null) {
          applyMode(nextMode);
        } else if (autoPreparedBreakMode != null) {
          applyMode(autoPreparedBreakMode);
        } else if (resolvedOutcome === "partial") {
          setSecondsLeft(MODE_MINUTES[modeRef.current] * 60);
        }
      }
    }
  }

  function updateSaveState(nextState: "idle" | "saving-completed" | "saving-partial") {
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
            : t("pomodoro.timer.start")}
      </button>

      <div className={styles.hint}>
        {groupId ? t("pomodoro.timer.linked") : t("pomodoro.timer.unlinked")}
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
            : recoveryNotice.status === "partial"
              ? t("pomodoro.timer.recovery.partial", {
                  time: formatMMSS(recoveryNotice.elapsedSeconds ?? 0),
                })
              : t("pomodoro.timer.recovery.completed")}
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
