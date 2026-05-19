import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./TimerCard.module.scss";
import { MODE_MINUTES, MODE_TO_TYPE, formatMMSS } from "../../../domain/pomodoro/timer/timerMachine";
import type { Mode } from "../../../domain/pomodoro/timer/timerMachine";
import type { PomodoroSessionStatus, PomodoroType } from "@/domain/pomodoro/pomodoroTypes";
import {
  finishPomodoroSession,
  getPomodoroPersistenceMode,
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
  const [lastSavedStatus, setLastSavedStatus] = useState<PomodoroSessionStatus | null>(null);
  const [lastSavedElapsedSeconds, setLastSavedElapsedSeconds] = useState<number | null>(null);
  const activeSessionRef = useRef<{
    id: string;
    mode: PomodoroPersistenceMode;
    type: PomodoroType;
    token: number;
  } | null>(null);
  const runningRef = useRef(running);
  const pendingModeRef = useRef<Mode | null>(null);
  const stopAfterStartRef = useRef(false);
  const startTokenRef = useRef(0);

  const theme = useMemo(() => (mode === "pomodoro" ? "pomodoro" : mode), [mode]);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.title = running
      ? t("pomodoro.timer.documentTitle.running", { time: formatMMSS(secondsLeft) })
      : t("pomodoro.timer.documentTitle.idle");
  }, [secondsLeft, running, t]);

  useEffect(() => {
    if (!running) return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          void persistActiveSession("completed");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [onPomodoroCompleted, running]);

  async function handleToggle() {
    if (!groupId) {
      alert(t("pomodoro.timer.alert.selectGroup"));
      return;
    }

    if (!running) {
      if (secondsLeft === 0) {
        setSecondsLeft(MODE_MINUTES[mode] * 60);
      }
      setRunning(true);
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
          token: startToken,
        };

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
  }

  async function persistActiveSession(outcome: "completed" | "partial") {
    const activeSession = activeSessionRef.current;

    if (activeSession == null) {
      if (pendingModeRef.current != null) {
        const nextMode = pendingModeRef.current;
        pendingModeRef.current = null;
        applyMode(nextMode);
      } else if (outcome === "partial") {
        setSecondsLeft(MODE_MINUTES[mode] * 60);
      }
      return;
    }

    activeSessionRef.current = null;
    const sessionToken = activeSession.token;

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
        onPomodoroCompleted?.();
      }
    } catch {
      setLastSavedStatus(null);
      setLastSavedElapsedSeconds(null);
    } finally {
      if (sessionToken !== startTokenRef.current) {
        return;
      }

      const nextMode = pendingModeRef.current;
      pendingModeRef.current = null;

      if (nextMode != null) {
        applyMode(nextMode);
        return;
      }

      if (outcome === "partial") {
        setSecondsLeft(MODE_MINUTES[mode] * 60);
      }
    }
  }

  return (
    <div className={styles.card}>
      <div className={styles.tabs}>
        <button type="button" className={`${styles.tab} ${mode === "pomodoro" ? styles.active : ""}`} onClick={() => selectMode("pomodoro")}>
          {t("pomodoro.timer.pomodoro")}
        </button>
        <button type="button" className={`${styles.tab} ${mode === "short" ? styles.active : ""}`} onClick={() => selectMode("short")}>
          {t("pomodoro.timer.short")}
        </button>
        <button type="button" className={`${styles.tab} ${mode === "long" ? styles.active : ""}`} onClick={() => selectMode("long")}>
          {t("pomodoro.timer.long")}
        </button>
      </div>

      <div className={styles.time}>{formatMMSS(secondsLeft)}</div>

      <button type="button" className={styles.startButton} onClick={handleToggle}>
        {running ? t("pomodoro.timer.pause") : t("pomodoro.timer.start")}
      </button>

      <div className={styles.hint}>
        {groupId ? t("pomodoro.timer.linked") : t("pomodoro.timer.unlinked")}
      </div>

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
