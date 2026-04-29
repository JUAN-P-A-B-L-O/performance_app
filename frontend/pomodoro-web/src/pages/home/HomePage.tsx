import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { useI18n } from "@/i18n/useI18n";
import styles from "./HomePage.module.scss";
import { TimerCard } from "../../features/timer/TimerCard/TimeCard";
import { CreateGroupModal } from "../../features/groups/CreateGroupModal";
import {
  createPomodoroGroup,
  getCompletedPomodorosTodayCount,
  getCurrentPomodoroDateKey,
  getPomodoroTimezone,
  listPomodoroGroups,
  type PomodoroGroup,
} from "@/services/pomodoroPersistence";

export function HomePage() {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const timezone = getPomodoroTimezone();
  const [groupId, setGroupId] = useState<string | null>(null);
  const [groups, setGroups] = useState<PomodoroGroup[]>([]);
  const [groupError, setGroupError] = useState("");
  const [isLoadingGroups, setIsLoadingGroups] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [completedTodayCount, setCompletedTodayCount] = useState(0);
  const currentDateKeyRef = useRef(getCurrentPomodoroDateKey(timezone));

  const selectedGroup = useMemo(
    () => groups.find((group) => group.id === groupId) ?? null,
    [groups, groupId]
  );

  useEffect(() => {
    let cancelled = false;

    async function loadGroups() {
      try {
        setIsLoadingGroups(true);
        setGroupError("");
        const data = await listPomodoroGroups();

        if (cancelled) {
          return;
        }

        setGroups(data);
        setGroupId((currentGroupId) => {
          if (currentGroupId && data.some((group) => group.id === currentGroupId)) {
            return currentGroupId;
          }

          return data[0]?.id ?? null;
        });
      } catch {
        if (!cancelled) {
          setGroups([]);
          setGroupError(t("pomodoro.group.loadError"));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingGroups(false);
        }
      }
    }

    void loadGroups();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadCompletedTodayCount() {
      try {
        const count = await getCompletedPomodorosTodayCount(undefined, timezone);

        if (!cancelled) {
          currentDateKeyRef.current = getCurrentPomodoroDateKey(timezone);
          setCompletedTodayCount(count);
        }
      } catch {
        if (!cancelled) {
          currentDateKeyRef.current = getCurrentPomodoroDateKey(timezone);
          setCompletedTodayCount(0);
        }
      }
    }

    void loadCompletedTodayCount();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, timezone]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const nextDateKey = getCurrentPomodoroDateKey(timezone);

      if (nextDateKey === currentDateKeyRef.current) {
        return;
      }

      currentDateKeyRef.current = nextDateKey;
      void getCompletedPomodorosTodayCount(undefined, timezone)
        .then((count) => setCompletedTodayCount(count))
        .catch(() => setCompletedTodayCount(0));
    }, 60_000);

    return () => window.clearInterval(interval);
  }, [timezone]);

  async function handleCreateGroup(name: string) {
    const createdGroup = await createPomodoroGroup({
      name,
      description: name,
    });

    setGroups((currentGroups) => [createdGroup, ...currentGroups]);
    setGroupId(createdGroup.id);
    setGroupError("");
  }

  function handlePomodoroCompleted() {
    void getCompletedPomodorosTodayCount(undefined, timezone)
      .then((count) => setCompletedTodayCount(count))
      .catch(() => setCompletedTodayCount(0));
  }

  return (
    <div className={styles.container}>
      <header className={styles.topbar}>
        <div>
          <div className={styles.brand}>{t("pomodoro.header.brand")}</div>
          <p className={styles.subtitle}>
            {isAuthenticated
              ? t("pomodoro.header.synced")
              : t("pomodoro.header.signInHint")}
          </p>
        </div>

        <div className={styles.actions}>
          <Link className={styles.pill} to={isAuthenticated ? "/pomodoro/analytics" : "/login"}>
            {t("pomodoro.header.report")}
          </Link>
          <Link className={styles.pill} to={isAuthenticated ? "/" : "/login"}>
            {isAuthenticated ? t("pomodoro.header.account") : t("pomodoro.header.signIn")}
          </Link>
        </div>
      </header>

      <section className={styles.summaryCard}>
        <div>
          <p className={styles.summaryLabel}>{t("pomodoro.summary.completedToday")}</p>
          <p className={styles.summaryHint}>
            {isAuthenticated
              ? t("pomodoro.summary.completedTodayHint.authenticated")
              : t("pomodoro.summary.completedTodayHint.anonymous")}
          </p>
        </div>
        <div className={styles.summaryValue}>{completedTodayCount}</div>
      </section>

      <TimerCard groupId={groupId} onPomodoroCompleted={handlePomodoroCompleted} />

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitle}>{t("pomodoro.group.title")}</div>

          <button
            className={styles.smallBtn}
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
          >
            {t("pomodoro.group.new")}
          </button>
        </div>

        <div className={styles.groupRow}>
          <select
            className={styles.select}
            value={groupId ?? ""}
            onChange={(event) => setGroupId(event.target.value || null)}
            disabled={isLoadingGroups}
          >
            <option value="">{t("pomodoro.group.none")}</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>

          {groupError ? <div className={styles.selectedHint}>{groupError}</div> : null}

          {selectedGroup ? (
            <div className={styles.selectedHint}>
              {t("pomodoro.group.selected", { name: selectedGroup.name })}
            </div>
          ) : null}
        </div>
      </section>

      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateGroup}
      />
    </div>
  );
}
