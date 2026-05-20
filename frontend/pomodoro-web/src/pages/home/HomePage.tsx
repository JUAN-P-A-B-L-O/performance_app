import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { DisclosureSection } from "@/components/disclosure/DisclosureSection";
import { StatePanel } from "@/components/state/StatePanel";
import { useI18n } from "@/i18n/useI18n";
import {
  AUTH_DATA_MIGRATION_COMPLETED_EVENT,
  consumeAuthDataMigrationReport,
  type AuthDataMigrationReport,
} from "@/services/accountDataMigration";
import styles from "./HomePage.module.scss";
import { TimerCard } from "../../features/timer/TimerCard/TimeCard";
import { CreateGroupModal } from "../../features/groups/CreateGroupModal";
import {
  createPomodoroGroup,
  getDailyGoalProgressToday,
  getDailyPomodoroTarget,
  getDefaultDailyPomodoroTarget,
  getCompletedPomodorosTodayCount,
  getCurrentPomodoroDateKey,
  getPomodoroTimezone,
  listPomodoroGroups,
  resolvePomodoroPersistenceMode,
  setDailyPomodoroTarget,
  type PomodoroGroup,
} from "@/services/pomodoroPersistence";

export function HomePage() {
  const { t, formatNumber } = useI18n();
  const { isAuthenticated } = useAuth();
  const persistenceMode = resolvePomodoroPersistenceMode(isAuthenticated);
  const timezone = getPomodoroTimezone();
  const [groupId, setGroupId] = useState<string | null>(null);
  const [groups, setGroups] = useState<PomodoroGroup[]>([]);
  const [groupError, setGroupError] = useState("");
  const [isLoadingGroups, setIsLoadingGroups] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [completedTodayCount, setCompletedTodayCount] = useState(0);
  const [dailyGoalProgress, setDailyGoalProgress] = useState(0);
  const [dailyTarget, setDailyTarget] = useState(() => getDailyPomodoroTarget());
  const [dailyTargetInput, setDailyTargetInput] = useState(() => String(getDailyPomodoroTarget()));
  const [migrationReport, setMigrationReport] = useState<AuthDataMigrationReport | null>(null);
  const [migrationVersion, setMigrationVersion] = useState(0);
  const currentDateKeyRef = useRef(getCurrentPomodoroDateKey(timezone));

  const selectedGroup = useMemo(
    () => groups.find((group) => group.id === groupId) ?? null,
    [groups, groupId]
  );
  const remainingTodayCount = Math.max(0, dailyTarget - dailyGoalProgress);
  const progressRatio = dailyTarget <= 0 ? 0 : Math.min(1, dailyGoalProgress / dailyTarget);
  const formattedDailyGoalProgress = formatNumber(dailyGoalProgress, {
    maximumFractionDigits: 1,
  });
  const formattedRemainingToday = formatNumber(remainingTodayCount, {
    maximumFractionDigits: 1,
  });

  useEffect(() => {
    function syncMigrationState() {
      setMigrationReport(consumeAuthDataMigrationReport());
      setMigrationVersion((current) => current + 1);
    }

    syncMigrationState();
    window.addEventListener(AUTH_DATA_MIGRATION_COMPLETED_EVENT, syncMigrationState);

    return () => {
      window.removeEventListener(AUTH_DATA_MIGRATION_COMPLETED_EVENT, syncMigrationState);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadGroups() {
      try {
        setIsLoadingGroups(true);
        setGroupError("");
        const data = await listPomodoroGroups(persistenceMode);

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
  }, [migrationVersion, persistenceMode, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadDailySummary() {
      try {
        const [count, progress] = await Promise.all([
          getCompletedPomodorosTodayCount(persistenceMode, timezone),
          getDailyGoalProgressToday(persistenceMode, timezone),
        ]);

        if (!cancelled) {
          currentDateKeyRef.current = getCurrentPomodoroDateKey(timezone);
          setCompletedTodayCount(count);
          setDailyGoalProgress(progress);
        }
      } catch {
        if (!cancelled) {
          currentDateKeyRef.current = getCurrentPomodoroDateKey(timezone);
          setCompletedTodayCount(0);
          setDailyGoalProgress(0);
        }
      }
    }

    void loadDailySummary();

    return () => {
      cancelled = true;
    };
  }, [migrationVersion, persistenceMode, timezone]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const nextDateKey = getCurrentPomodoroDateKey(timezone);

      if (nextDateKey === currentDateKeyRef.current) {
        return;
      }

      currentDateKeyRef.current = nextDateKey;
      void Promise.all([
        getCompletedPomodorosTodayCount(persistenceMode, timezone),
        getDailyGoalProgressToday(persistenceMode, timezone),
      ])
        .then(([count, progress]) => {
          setCompletedTodayCount(count);
          setDailyGoalProgress(progress);
        })
        .catch(() => {
          setCompletedTodayCount(0);
          setDailyGoalProgress(0);
        });
    }, 60_000);

    return () => window.clearInterval(interval);
  }, [persistenceMode, timezone]);

  useEffect(() => {
    if (isLoadingGroups) {
      return;
    }

    if (selectedGroup == null || groupError) {
      setIsSetupOpen(true);
    }
  }, [groupError, isLoadingGroups, selectedGroup]);

  async function handleCreateGroup(name: string) {
    const createdGroup = await createPomodoroGroup({
      name,
      description: name,
    }, persistenceMode);

    setGroups((currentGroups) => [createdGroup, ...currentGroups]);
    setGroupId(createdGroup.id);
    setGroupError("");
  }

  function handlePomodoroSaved() {
    void Promise.all([
      getCompletedPomodorosTodayCount(persistenceMode, timezone),
      getDailyGoalProgressToday(persistenceMode, timezone),
    ])
      .then(([count, progress]) => {
        setCompletedTodayCount(count);
        setDailyGoalProgress(progress);
      })
      .catch(() => {
        setCompletedTodayCount(0);
        setDailyGoalProgress(0);
      });
  }

  function handleDailyTargetInputChange(value: string) {
    setDailyTargetInput(value);

    const parsed = Number.parseInt(value, 10);

    if (!Number.isFinite(parsed)) {
      return;
    }

    const normalizedTarget = setDailyPomodoroTarget(parsed);
    setDailyTarget(normalizedTarget);
    setDailyTargetInput(String(normalizedTarget));
  }

  function handleDailyTargetInputBlur() {
    const parsed = Number.parseInt(dailyTargetInput, 10);

    if (!Number.isFinite(parsed)) {
      const fallbackTarget = dailyTarget || getDefaultDailyPomodoroTarget();
      setDailyTargetInput(String(fallbackTarget));
      return;
    }

    const normalizedTarget = setDailyPomodoroTarget(parsed);
    setDailyTarget(normalizedTarget);
    setDailyTargetInput(String(normalizedTarget));
  }

  const migrationMessage = useMemo(() => {
    if (migrationReport == null) {
      return null;
    }

    return t(
      migrationReport.status === "partial"
        ? "authMigration.partial"
        : "authMigration.success",
      {
        pomodoroGroups: migrationReport.pomodoroGroupsImported,
        pomodoroSessions: migrationReport.pomodoroSessionsImported,
        gymRecords: migrationReport.gymRecordsImported,
        conflicts: migrationReport.conflicts,
        failures: migrationReport.failures,
      }
    );
  }, [migrationReport, t]);
  const shouldShowGroupState = isLoadingGroups || Boolean(groupError) || groups.length === 0;

  return (
    <div className={styles.container}>
      <section className={styles.hero}>
        <div className={styles.heroIntro}>
          <p className={styles.subtitle}>
            {isAuthenticated
              ? t("pomodoro.header.synced")
              : t("pomodoro.header.signInHint")}
          </p>
          <div className={styles.heroStats} aria-label={t("pomodoro.summary.completedToday")}>
            <span className={styles.heroStat}>
              <strong>{completedTodayCount}</strong>
              <span>{t("pomodoro.summary.completedToday")}</span>
            </span>
            <span className={styles.heroStat}>
              <strong>{formattedRemainingToday}</strong>
              <span>{t("pomodoro.summary.remainingLabel")}</span>
            </span>
          </div>
        </div>
      </section>

      <TimerCard
        groupId={groupId}
        persistenceMode={persistenceMode}
        completedTodayCount={completedTodayCount}
        dailyGoalProgress={dailyGoalProgress}
        dailyTarget={dailyTarget}
        onPomodoroSaved={handlePomodoroSaved}
      />

      {migrationMessage ? (
        <section className={styles.migrationNotice}>
          {migrationMessage}
        </section>
      ) : null}

      <section className={styles.disclosureStack}>
        <DisclosureSection
          title={t("pomodoro.home.setup")}
          hint={t("pomodoro.home.setupHint")}
          variant="dark"
          open={isSetupOpen}
          onToggle={setIsSetupOpen}
          contentClassName={styles.disclosureContent}
        >
            <section className={styles.summaryCard}>
              <div className={styles.summaryContent}>
                <p className={styles.summaryLabel}>{t("pomodoro.summary.completedToday")}</p>
                <p className={styles.summaryHint}>
                  {isAuthenticated
                    ? t("pomodoro.summary.completedTodayHint.authenticated")
                    : t("pomodoro.summary.completedTodayHint.anonymous")}
                </p>
                <div className={styles.summaryProgressRow}>
                  <strong className={styles.summaryProgressValue}>
                    {t("pomodoro.summary.progressValue", {
                      progress: formattedDailyGoalProgress,
                      target: dailyTarget,
                    })}
                  </strong>
                  <span className={styles.summaryRemaining}>
                    {t("pomodoro.summary.remaining", { count: formattedRemainingToday })}
                  </span>
                </div>
                <p className={styles.summaryHint}>
                  {t("pomodoro.summary.progressHint", { threshold: 5 })}
                </p>
                <div
                  className={styles.summaryProgressBar}
                  aria-hidden="true"
                >
                  <div
                    className={styles.summaryProgressFill}
                    style={{ width: `${Math.max(progressRatio * 100, dailyGoalProgress > 0 ? 8 : 0)}%` }}
                  />
                </div>
                <label className={styles.targetControl}>
                  <span className={styles.targetLabel}>{t("pomodoro.summary.dailyTarget")}</span>
                  <input
                    className={styles.targetInput}
                    type="number"
                    min={1}
                    max={24}
                    step={1}
                    inputMode="numeric"
                    value={dailyTargetInput}
                    onChange={(event) => handleDailyTargetInputChange(event.target.value)}
                    onBlur={handleDailyTargetInputBlur}
                  />
                </label>
              </div>
              <div className={styles.summaryValue}>{completedTodayCount}</div>
            </section>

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

              {shouldShowGroupState ? (
                <StatePanel
                  status={t(
                    isLoadingGroups
                      ? "common.state.loading"
                      : groupError
                        ? "common.state.error"
                        : "common.state.empty"
                  )}
                  title={t(
                    isLoadingGroups
                      ? "pomodoro.group.loadingTitle"
                      : groupError
                        ? "pomodoro.group.errorTitle"
                        : "pomodoro.group.emptyTitle"
                  )}
                  body={
                    isLoadingGroups
                      ? t("pomodoro.group.loadingBody")
                      : groupError || t("pomodoro.group.emptyBody")
                  }
                  tone={isLoadingGroups ? "loading" : groupError ? "error" : "empty"}
                  appearance="dark"
                  className={styles.groupState}
                  actions={!isLoadingGroups ? (
                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() => setIsCreateModalOpen(true)}
                    >
                      {t("pomodoro.group.new")}
                    </button>
                  ) : undefined}
                />
              ) : (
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

                  {selectedGroup ? (
                    <div className={styles.selectedHint}>
                      {t("pomodoro.group.selected", { name: selectedGroup.name })}
                    </div>
                  ) : null}
                </div>
              )}
            </section>
        </DisclosureSection>

        <DisclosureSection
          title={t("pomodoro.home.tools")}
          hint={
            isAuthenticated
              ? t("pomodoro.home.toolsHint.authenticated")
              : t("pomodoro.home.toolsHint.anonymous")
          }
          variant="dark"
          open={isToolsOpen}
          onToggle={setIsToolsOpen}
          contentClassName={styles.disclosureContent}
        >
            <div className={styles.actions}>
              <Link className={styles.pill} to="/pomodoro/history">
                {t("pomodoro.header.history")}
              </Link>
              <Link className={styles.pill} to={isAuthenticated ? "/pomodoro/analytics" : "/login"}>
                {t("pomodoro.header.report")}
              </Link>
              <Link className={styles.pill} to={isAuthenticated ? "/" : "/login"}>
                {isAuthenticated ? t("pomodoro.header.account") : t("pomodoro.header.signIn")}
              </Link>
            </div>
        </DisclosureSection>
      </section>

      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateGroup}
      />
    </div>
  );
}
