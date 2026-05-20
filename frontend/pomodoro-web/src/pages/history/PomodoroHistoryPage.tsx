import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { StatePanel } from "@/components/state/StatePanel";
import { getIsoDateDaysAgo, getTodayIsoDate } from "@/domain/pomodoro/dateRange";
import { useI18n } from "@/i18n/useI18n";
import {
  deletePomodoroSession,
  getPomodoroTimezone,
  listPomodoroGroups,
  listPomodoroSessions,
  resolvePomodoroPersistenceMode,
  updatePomodoroSession,
  type PomodoroGroup,
} from "@/services/pomodoroPersistence";
import type { PomodoroSession, PomodoroSessionStatus, PomodoroType } from "@/domain/pomodoro/pomodoroTypes";
import styles from "./PomodoroHistoryPage.module.scss";

type SessionTypeFilter = PomodoroType | "ALL";
type SessionStatusFilter = PomodoroSessionStatus | "ALL";

const DEFAULT_TIMEZONE = getPomodoroTimezone();

function getSessionTypeLabel(type: PomodoroType, t: (key: string) => string) {
  switch (type) {
    case "POMODORO":
      return t("pomodoro.timer.pomodoro");
    case "SHORT_BREAK":
      return t("pomodoro.timer.short");
    case "LONG_BREAK":
      return t("pomodoro.timer.long");
  }
}

export function PomodoroHistoryPage() {
  const { t, formatDateTime, formatDuration, formatNumber } = useI18n();
  const { isAuthenticated } = useAuth();
  const persistenceMode = resolvePomodoroPersistenceMode(isAuthenticated);
  const [groups, setGroups] = useState<PomodoroGroup[]>([]);
  const [sessions, setSessions] = useState<PomodoroSession[]>([]);
  const [startDate, setStartDate] = useState(getIsoDateDaysAgo(29));
  const [endDate, setEndDate] = useState(getTodayIsoDate());
  const [groupId, setGroupId] = useState("");
  const [status, setStatus] = useState<SessionStatusFilter>("ALL");
  const [type, setType] = useState<SessionTypeFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftGroupId, setDraftGroupId] = useState("");
  const [draftElapsedMinutes, setDraftElapsedMinutes] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  function resetFilters() {
    setStartDate(getIsoDateDaysAgo(29));
    setEndDate(getTodayIsoDate());
    setGroupId("");
    setStatus("ALL");
    setType("ALL");
  }

  useEffect(() => {
    let cancelled = false;

    async function loadGroups() {
      try {
        const data = await listPomodoroGroups(persistenceMode);

        if (!cancelled) {
          setGroups(data);
        }
      } catch {
        if (!cancelled) {
          setGroups([]);
        }
      }
    }

    void loadGroups();

    return () => {
      cancelled = true;
    };
  }, [persistenceMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadSessions() {
      try {
        setIsLoading(true);
        setError("");
        const data = await listPomodoroSessions({
          startDate,
          endDate,
          groupId: groupId || undefined,
          status: status === "ALL" ? undefined : status,
          type: type === "ALL" ? undefined : type,
          timezone: DEFAULT_TIMEZONE,
        }, persistenceMode);

        if (!cancelled) {
          setSessions(data);
        }
      } catch {
        if (!cancelled) {
          setSessions([]);
          setError(t("pomodoro.history.loadError"));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadSessions();

    return () => {
      cancelled = true;
    };
  }, [endDate, groupId, persistenceMode, startDate, status, t, type]);

  const groupNameById = useMemo(
    () => new Map(groups.map((group) => [group.id, group.name])),
    [groups]
  );

  const summary = useMemo(() => {
    let completed = 0;
    let partial = 0;
    let totalFocusMinutes = 0;

    for (const session of sessions) {
      if (session.status === "COMPLETED") {
        completed += 1;
      } else if (session.status === "PARTIAL") {
        partial += 1;
      }

      if (session.type === "POMODORO") {
        totalFocusMinutes += Math.floor((session.elapsedSeconds ?? 0) / 60);
      }
    }

    return {
      completed,
      partial,
      total: sessions.length,
      totalFocusMinutes,
    };
  }, [sessions]);

  async function refreshSessions() {
    const data = await listPomodoroSessions({
      startDate,
      endDate,
      groupId: groupId || undefined,
      status: status === "ALL" ? undefined : status,
      type: type === "ALL" ? undefined : type,
      timezone: DEFAULT_TIMEZONE,
    }, persistenceMode);

    setSessions(data);
  }

  function startEditing(session: PomodoroSession) {
    setEditingId(session.id);
    setDraftGroupId(session.groupId);
    setDraftElapsedMinutes(
      session.elapsedSeconds == null ? "" : String(Math.round(session.elapsedSeconds / 60))
    );
    setActionError("");
    setActionMessage("");
  }

  function stopEditing() {
    setEditingId(null);
    setDraftGroupId("");
    setDraftElapsedMinutes("");
  }

  async function handleSave(session: PomodoroSession) {
    const trimmedElapsedMinutes = draftElapsedMinutes.trim();
    const parsedElapsedMinutes = trimmedElapsedMinutes === "" ? undefined : Number(trimmedElapsedMinutes);

    if (parsedElapsedMinutes != null && !Number.isFinite(parsedElapsedMinutes)) {
      setActionError(t("pomodoro.history.saveError"));
      return;
    }

    const nextElapsedSeconds = parsedElapsedMinutes == null
      ? undefined
      : Math.max(0, Math.round(parsedElapsedMinutes * 60));
    const nextGroupId = draftGroupId || session.groupId;
    const hasElapsedChanged = nextElapsedSeconds !== session.elapsedSeconds;
    const hasGroupChanged = nextGroupId !== session.groupId;

    if (!hasElapsedChanged && !hasGroupChanged) {
      stopEditing();
      return;
    }

    try {
      setActionError("");
      setActionMessage("");
      await updatePomodoroSession(session.id, {
        elapsedSeconds: hasElapsedChanged ? nextElapsedSeconds : undefined,
        pomodoroGroupId: hasGroupChanged ? nextGroupId : undefined,
      }, persistenceMode);
      await refreshSessions();
      setActionMessage(t("pomodoro.history.saved"));
      stopEditing();
    } catch (saveError) {
      setActionError(
        saveError instanceof Error ? saveError.message : t("pomodoro.history.saveError")
      );
    }
  }

  async function handleDelete(sessionId: string) {
    if (!window.confirm(t("pomodoro.history.deleteConfirm"))) {
      return;
    }

    try {
      setActionError("");
      setActionMessage("");
      await deletePomodoroSession(sessionId, persistenceMode);
      await refreshSessions();
      setActionMessage(t("pomodoro.history.deleted"));
      if (editingId === sessionId) {
        stopEditing();
      }
    } catch (deleteError) {
      setActionError(
        deleteError instanceof Error ? deleteError.message : t("pomodoro.history.deleteError")
      );
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>{t("pomodoro.history.eyebrow")}</p>
          <h1 className={styles.title}>{t("pomodoro.history.title")}</h1>
          <p className={styles.subtitle}>{t("pomodoro.history.subtitle")}</p>
        </div>
        <Link to="/pomodoro" className={styles.backLink}>
          {t("pomodoro.history.back")}
        </Link>
      </section>

      <section className={styles.summaryGrid}>
        <SummaryCard label={t("pomodoro.history.summary.sessions")} value={formatNumber(summary.total)} />
        <SummaryCard label={t("pomodoro.history.summary.completed")} value={formatNumber(summary.completed)} />
        <SummaryCard label={t("pomodoro.history.summary.partial")} value={formatNumber(summary.partial)} />
        <SummaryCard label={t("pomodoro.history.summary.focus")} value={formatDuration(summary.totalFocusMinutes)} />
      </section>

      <section className={styles.filters}>
        <label className={styles.field}>
          <span>{t("pomodoro.history.filters.startDate")}</span>
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span>{t("pomodoro.history.filters.endDate")}</span>
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span>{t("pomodoro.history.filters.group")}</span>
          <select value={groupId} onChange={(event) => setGroupId(event.target.value)}>
            <option value="">{t("pomodoro.history.filters.allGroups")}</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span>{t("pomodoro.history.filters.status")}</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as SessionStatusFilter)}>
            <option value="ALL">{t("pomodoro.history.filters.allStatuses")}</option>
            <option value="COMPLETED">{t("pomodoro.history.status.completed")}</option>
            <option value="PARTIAL">{t("pomodoro.history.status.partial")}</option>
          </select>
        </label>
        <label className={styles.field}>
          <span>{t("pomodoro.history.filters.type")}</span>
          <select value={type} onChange={(event) => setType(event.target.value as SessionTypeFilter)}>
            <option value="ALL">{t("pomodoro.history.filters.allTypes")}</option>
            <option value="POMODORO">{t("pomodoro.timer.pomodoro")}</option>
            <option value="SHORT_BREAK">{t("pomodoro.timer.short")}</option>
            <option value="LONG_BREAK">{t("pomodoro.timer.long")}</option>
          </select>
        </label>
      </section>

      {actionMessage ? <div className={styles.notice}>{actionMessage}</div> : null}
      {actionError ? <div className={styles.error}>{actionError}</div> : null}
      {error ? (
        <StatePanel
          status={t("common.state.error")}
          title={t("pomodoro.history.loadError")}
          body={t("common.state.errorHint")}
          tone="error"
          appearance="dark"
          actions={(
            <button type="button" className={styles.primaryButton} onClick={resetFilters}>
              {t("pomodoro.history.empty.reset")}
            </button>
          )}
        />
      ) : null}
      {isLoading ? (
        <StatePanel
          status={t("common.state.loading")}
          title={t("pomodoro.history.loading")}
          body={t("common.state.loadingHint")}
          tone="loading"
          appearance="dark"
        />
      ) : null}

      {!isLoading && !error && sessions.length === 0 ? (
        <StatePanel
          status={t("common.state.empty")}
          title={t("pomodoro.history.empty.title")}
          body={t("pomodoro.history.empty.body")}
          tone="empty"
          appearance="dark"
          actions={(
            <>
              <button type="button" className={styles.primaryButton} onClick={resetFilters}>
                {t("pomodoro.history.empty.reset")}
              </button>
              <Link to="/pomodoro" className={styles.secondaryButton}>
                {t("pomodoro.history.back")}
              </Link>
            </>
          )}
        />
      ) : null}

      {!isLoading && sessions.length > 0 ? (
        <section className={styles.list}>
          {sessions.map((session) => {
            const isEditing = editingId === session.id;
            const isFinished = session.finishedAt != null;
            const groupName = groupNameById.get(session.groupId) ?? t("pomodoro.history.unknownGroup");
            const sessionStatusKey = session.status === "COMPLETED"
              ? "pomodoro.history.status.completed"
              : session.status === "PARTIAL"
                ? "pomodoro.history.status.partial"
                : "pomodoro.history.status.active";

            return (
              <article key={session.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div>
                    <p className={styles.sessionType}>{getSessionTypeLabel(session.type, t)}</p>
                    <h2 className={styles.groupName}>{groupName}</h2>
                  </div>
                  <span
                    className={`${styles.status} ${
                      session.status === "COMPLETED" ? styles.completed : session.status === "PARTIAL" ? styles.partial : styles.active
                    }`}
                  >
                    {t(sessionStatusKey)}
                  </span>
                </div>

                <div className={styles.meta}>
                  <span>{t("pomodoro.history.meta.started", { value: formatDateTime(session.startedAt) })}</span>
                  <span>
                    {session.finishedAt
                      ? t("pomodoro.history.meta.finished", { value: formatDateTime(session.finishedAt) })
                      : t("pomodoro.history.meta.inProgress")}
                  </span>
                  <span>
                    {t("pomodoro.history.meta.elapsed", {
                      value: formatDuration(Math.floor((session.elapsedSeconds ?? 0) / 60)),
                    })}
                  </span>
                </div>

                {isEditing ? (
                  <div className={styles.editor}>
                    <label className={styles.field}>
                      <span>{t("pomodoro.history.editor.group")}</span>
                      <select value={draftGroupId} onChange={(event) => setDraftGroupId(event.target.value)}>
                        {groups.map((group) => (
                          <option key={group.id} value={group.id}>
                            {group.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.field}>
                      <span>{t("pomodoro.history.editor.elapsedMinutes")}</span>
                      <input
                        type="number"
                        min="0"
                        value={draftElapsedMinutes}
                        onChange={(event) => setDraftElapsedMinutes(event.target.value)}
                        disabled={!isFinished}
                      />
                    </label>
                    <div className={styles.actions}>
                      <button type="button" className={styles.secondaryButton} onClick={stopEditing}>
                        {t("pomodoro.history.editor.cancel")}
                      </button>
                      <button type="button" className={styles.primaryButton} onClick={() => void handleSave(session)}>
                        {t("pomodoro.history.editor.save")}
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className={styles.actions}>
                  <button type="button" className={styles.secondaryButton} onClick={() => startEditing(session)}>
                    {t("pomodoro.history.actions.correct")}
                  </button>
                  <button type="button" className={styles.dangerButton} onClick={() => void handleDelete(session.id)}>
                    {t("pomodoro.history.actions.delete")}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}
    </main>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className={styles.summaryCard}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
