import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./TimerCard.module.scss";
import { MODE_MINUTES, MODE_TO_TYPE, formatMMSS } from "../../../domain/pomodoro/timer/timerMachine";
import type { Mode } from "../../../domain/pomodoro/timer/timerMachine";
import type { PomodoroType } from "@/domain/pomodoro/pomodoroTypes";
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
  const sessionIdRef = useRef<string | null>(null);
  const sessionModeRef = useRef<PomodoroPersistenceMode | null>(null);
  const sessionTypeRef = useRef<PomodoroType | null>(null);

  const theme = useMemo(() => (mode === "pomodoro" ? "pomodoro" : mode), [mode]);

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
          if (sessionIdRef.current) {
            const finishedSessionId = sessionIdRef.current;
            const finishedSessionMode = sessionModeRef.current;
            const finishedSessionType = sessionTypeRef.current;
            sessionIdRef.current = null;
            sessionModeRef.current = null;
            sessionTypeRef.current = null;
            finishPomodoroSession(
              finishedSessionId,
              finishedSessionMode ?? getPomodoroPersistenceMode()
            )
              .then(() => {
                if (finishedSessionType === "POMODORO") {
                  onPomodoroCompleted?.();
                }
              })
              .catch(() => {});
          }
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
      const persistenceMode = getPomodoroPersistenceMode();
      try {
        const sessionType = MODE_TO_TYPE[mode];
        const session = await startPomodoroSession({
          pomodoroGroupId: groupId,
          type: sessionType,
          minutes: MODE_MINUTES[mode],
        }, persistenceMode);
        sessionIdRef.current = session.id;
        sessionModeRef.current = persistenceMode;
        sessionTypeRef.current = sessionType;
      } catch (error) {
        setRunning(false);
        sessionModeRef.current = null;
        sessionTypeRef.current = null;
        alert(error instanceof Error ? error.message : t("pomodoro.timer.alert.startError"));
      }
      return;
    }

    setRunning(false);
  }

  function selectMode(nextMode: Mode) {
    if (running) return;
    setMode(nextMode);
    setSecondsLeft(MODE_MINUTES[nextMode] * 60);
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
    </div>
  );
}
