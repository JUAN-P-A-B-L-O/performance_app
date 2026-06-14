import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { StatePanel } from "@/components/state/StatePanel";
import {
  getPomodoroAnalytics,
  type AnalyticsGrouping,
  type PomodoroAnalytics,
} from "@/api/pomodoros.api";
import { getIsoDateDaysAgo, getTodayIsoDate } from "@/domain/pomodoro/dateRange";
import { useI18n } from "@/i18n/useI18n";
import styles from "./AnalyticsPage.module.scss";

type RangePreset = "LAST_7_DAYS" | "LAST_30_DAYS" | "CUSTOM";

const DEFAULT_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function getEffectiveRange(preset: RangePreset, customStartDate: string, customEndDate: string) {
  if (preset === "CUSTOM") {
    return {
      startDate: customStartDate,
      endDate: customEndDate,
    };
  }

  const endDate = getTodayIsoDate();
  const startDate = preset === "LAST_7_DAYS" ? getIsoDateDaysAgo(6) : getIsoDateDaysAgo(29);

  return { startDate, endDate };
}

function buildTrendPath(values: number[]) {
  if (values.length === 0) {
    return "";
  }

  const max = Math.max(...values, 1);
  const width = 100;
  const height = 56;

  return values
    .map((value, index) => {
      const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
      const y = height - (value / max) * height;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

export function AnalyticsPage() {
  const { t, formatDate, formatDuration, formatNumber } = useI18n();
  const { isAuthenticated, isHydrating } = useAuth();
  const [preset, setPreset] = useState<RangePreset>("LAST_30_DAYS");
  const [grouping, setGrouping] = useState<AnalyticsGrouping>("DAY");
  const [customStartDate, setCustomStartDate] = useState(getIsoDateDaysAgo(29));
  const [customEndDate, setCustomEndDate] = useState(getTodayIsoDate());
  const [analytics, setAnalytics] = useState<PomodoroAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);

  const effectiveRange = useMemo(
    () => getEffectiveRange(preset, customStartDate, customEndDate),
    [preset, customEndDate, customStartDate]
  );

  useEffect(() => {
    if (isHydrating) {
      return;
    }

    if (!isAuthenticated) {
      setAnalytics(null);
      setError("");
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function loadAnalytics() {
      try {
        setIsLoading(true);
        setError("");
        const response = await getPomodoroAnalytics({
          startDate: effectiveRange.startDate,
          endDate: effectiveRange.endDate,
          grouping,
          timezone: DEFAULT_TIMEZONE,
        });

        if (!cancelled) {
          setAnalytics(response);
        }
      } catch {
        if (!cancelled) {
          setAnalytics(null);
          setError(t("pomodoro.analytics.error"));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, [effectiveRange.endDate, effectiveRange.startDate, grouping, isAuthenticated, isHydrating, reloadVersion, t]);

  const trendValues = analytics?.periods.map((period) => period.focusMinutes) ?? [];
  const trendPath = buildTrendPath(trendValues);
  const activePeriods = analytics?.periods.filter((period) => period.sessions > 0).length ?? 0;
  const isEmpty = !isLoading && !!analytics && analytics.summary.totalSessions === 0;
  const isSparse = !isEmpty && activePeriods < 2;
  const showLoginRequired = !isHydrating && !isAuthenticated;

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>{t("pomodoro.analytics.eyebrow")}</p>
          <h1 className={styles.title}>{t("pomodoro.analytics.title")}</h1>
          <p className={styles.subtitle}>{t("pomodoro.analytics.subtitle")}</p>
        </div>
      </section>

      <section className={styles.filters}>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>{t("pomodoro.analytics.filters.range")}</span>
          <div className={styles.filterPills}>
            <button
              type="button"
              className={preset === "LAST_7_DAYS" ? styles.filterActive : styles.filterButton}
              onClick={() => setPreset("LAST_7_DAYS")}
            >
              {t("pomodoro.analytics.filters.last7")}
            </button>
            <button
              type="button"
              className={preset === "LAST_30_DAYS" ? styles.filterActive : styles.filterButton}
              onClick={() => setPreset("LAST_30_DAYS")}
            >
              {t("pomodoro.analytics.filters.last30")}
            </button>
            <button
              type="button"
              className={preset === "CUSTOM" ? styles.filterActive : styles.filterButton}
              onClick={() => setPreset("CUSTOM")}
            >
              {t("pomodoro.analytics.filters.custom")}
            </button>
          </div>
        </div>

        <div className={styles.filterGroup}>
          <label className={styles.filterField}>
            <span className={styles.filterLabel}>{t("pomodoro.analytics.filters.grouping")}</span>
            <select value={grouping} onChange={(event) => setGrouping(event.target.value as AnalyticsGrouping)}>
              <option value="DAY">{t("pomodoro.analytics.grouping.day")}</option>
              <option value="WEEK">{t("pomodoro.analytics.grouping.week")}</option>
              <option value="MONTH">{t("pomodoro.analytics.grouping.month")}</option>
            </select>
          </label>
        </div>

        {preset === "CUSTOM" ? (
          <div className={styles.filterDates}>
            <label className={styles.filterField}>
              <span className={styles.filterLabel}>{t("pomodoro.analytics.filters.startDate")}</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(event) => setCustomStartDate(event.target.value)}
              />
            </label>
            <label className={styles.filterField}>
              <span className={styles.filterLabel}>{t("pomodoro.analytics.filters.endDate")}</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(event) => setCustomEndDate(event.target.value)}
              />
            </label>
          </div>
        ) : null}
      </section>

      {showLoginRequired ? (
        <StatePanel
          status={t("common.state.notice")}
          title={t("pomodoro.analytics.loginRequired.title")}
          body={t("pomodoro.analytics.loginRequired.body")}
          tone="neutral"
          appearance="dark"
          className={styles.loginRequired}
          actions={(
            <div className={styles.loginRequiredActions}>
              <Link className={styles.filterActive} to="/login">
                {t("pomodoro.analytics.loginRequired.cta")}
              </Link>
              <Link className={styles.backLink} to="/pomodoro">
                {t("pomodoro.analytics.back")}
              </Link>
            </div>
          )}
        />
      ) : null}

      {error ? (
        <StatePanel
          status={t("common.state.error")}
          title={t("pomodoro.analytics.error")}
          body={t("common.state.errorHint")}
          tone="error"
          appearance="dark"
          actions={(
            <button
              type="button"
              className={styles.filterActive}
              onClick={() => setReloadVersion((current) => current + 1)}
            >
              {t("common.retry")}
            </button>
          )}
        />
      ) : null}

      {isLoading ? (
        <StatePanel
          status={t("common.state.loading")}
          title={t("pomodoro.analytics.loading")}
          body={t("common.state.loadingHint")}
          tone="loading"
          appearance="dark"
        />
      ) : null}

      {!showLoginRequired && !isLoading && analytics ? (
        <>
          <section className={styles.summaryGrid}>
            <SummaryCard
              label={t("pomodoro.analytics.summary.totalFocus")}
              value={formatDuration(analytics.summary.totalFocusMinutes)}
              hint={`${formatDate(analytics.startDate)} - ${formatDate(analytics.endDate)}`}
            />
            <SummaryCard
              label={t("pomodoro.analytics.summary.sessions")}
              value={formatNumber(analytics.summary.totalSessions)}
              hint={t("pomodoro.analytics.summary.activeDays", {
                days: analytics.summary.activeDays,
              })}
            />
            <SummaryCard
              label={t("pomodoro.analytics.summary.average")}
              value={formatDuration(Math.round(analytics.summary.averageFocusMinutes))}
              hint={t("pomodoro.analytics.summary.currentStreak", {
                days: analytics.summary.currentStreakDays,
              })}
            />
            <SummaryCard
              label={t("pomodoro.analytics.summary.monthly")}
              value={formatDuration(analytics.summary.thisMonthFocusMinutes)}
              hint={t("pomodoro.analytics.summary.weekly", {
                value: formatDuration(analytics.summary.thisWeekFocusMinutes),
              })}
            />
          </section>

          {isEmpty ? (
            <StatePanel
              status={t("common.state.empty")}
              title={t("pomodoro.analytics.empty.title")}
              body={t("pomodoro.analytics.empty.body")}
              tone="empty"
              appearance="dark"
              actions={(
                <Link to="/pomodoro" className={styles.filterActive}>
                  {t("pomodoro.analytics.empty.cta")}
                </Link>
              )}
            />
          ) : (
            <>
              {isSparse ? <div className={styles.notice}>{t("pomodoro.analytics.sparse")}</div> : null}

              <section className={styles.panelGrid}>
                <article className={styles.panel}>
                  <div className={styles.panelHeader}>
                    <div>
                      <p className={styles.panelEyebrow}>{t("pomodoro.analytics.panels.trendEyebrow")}</p>
                      <h2>{t("pomodoro.analytics.panels.trendTitle")}</h2>
                    </div>
                    <div className={styles.panelMetric}>
                      {formatDuration(analytics.summary.todayFocusMinutes)}
                    </div>
                  </div>

                  <svg className={styles.trendChart} viewBox="0 0 100 56" preserveAspectRatio="none" aria-hidden="true">
                    <path d={trendPath} className={styles.trendLine} />
                  </svg>

                  <div className={styles.periodList}>
                    {analytics.periods.map((period) => (
                      <div key={period.periodStart} className={styles.periodRow}>
                        <span>{formatDate(period.periodStart)}</span>
                        <span>{formatDuration(period.focusMinutes)}</span>
                      </div>
                    ))}
                  </div>
                </article>

                <article className={styles.panel}>
                  <div className={styles.panelHeader}>
                    <div>
                      <p className={styles.panelEyebrow}>{t("pomodoro.analytics.panels.distributionEyebrow")}</p>
                      <h2>{t("pomodoro.analytics.panels.distributionTitle")}</h2>
                    </div>
                    <div className={styles.panelMetric}>
                      {formatNumber(analytics.summary.longestStreakDays)}
                    </div>
                  </div>

                  <div className={styles.distributionList}>
                    {analytics.weekdayDistribution.map((item) => {
                      const width = analytics.summary.totalSessions === 0
                        ? 0
                        : (item.sessions / Math.max(...analytics.weekdayDistribution.map((entry) => entry.sessions), 1)) * 100;

                      return (
                        <div key={item.dayOfWeek} className={styles.distributionRow}>
                          <div className={styles.distributionLabel}>
                            {t(`pomodoro.analytics.weekday.${item.dayOfWeek.toLowerCase()}`)}
                          </div>
                          <div className={styles.distributionTrack}>
                            <div className={styles.distributionBar} style={{ width: `${width}%` }} />
                          </div>
                          <div className={styles.distributionValue}>{formatNumber(item.sessions)}</div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              </section>

              <section className={styles.insightsGrid}>
                <InsightCard
                  title={t("pomodoro.analytics.insights.consistency")}
                  value={`${formatNumber(analytics.insights.consistencyScore, {
                    maximumFractionDigits: 1,
                  })}%`}
                  description={t("pomodoro.analytics.insights.consistencyHint")}
                />
                <InsightCard
                  title={t("pomodoro.analytics.insights.volume")}
                  value={formatNumber(analytics.insights.averageSessionsPerActiveDay, {
                    maximumFractionDigits: 1,
                  })}
                  description={t("pomodoro.analytics.insights.volumeHint")}
                />
                <InsightCard
                  title={t("pomodoro.analytics.insights.peak")}
                  value={formatDuration(analytics.insights.peakPeriodFocusMinutes)}
                  description={
                    analytics.insights.peakPeriodStart
                      ? formatDate(analytics.insights.peakPeriodStart)
                      : t("pomodoro.analytics.insights.noPeak")
                  }
                />
                <InsightCard
                  title={t("pomodoro.analytics.insights.drop")}
                  value={formatDuration(Math.abs(analytics.insights.biggestDropDeltaMinutes))}
                  description={
                    analytics.insights.biggestDropPeriodStart
                      ? formatDate(analytics.insights.biggestDropPeriodStart)
                      : t("pomodoro.analytics.insights.noDrop")
                  }
                />
              </section>
            </>
          )}
        </>
      ) : null}
    </main>
  );
}

function SummaryCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <article className={styles.summaryCard}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{hint}</span>
    </article>
  );
}

function InsightCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <article className={styles.insightCard}>
      <p>{title}</p>
      <strong>{value}</strong>
      <span>{description}</span>
    </article>
  );
}
