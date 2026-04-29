import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { useI18n } from "@/i18n/useI18n";
import styles from "./HomePage.module.scss";
import { TimerCard } from "../../features/timer/TimerCard/TimeCard";
import { CreateGroupModal } from "../../features/groups/CreateGroupModal";
import {
  createPomodoroGroup,
  listPomodoroGroups,
  type PomodoroGroup,
} from "@/services/pomodoroPersistence";

export function HomePage() {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const [groupId, setGroupId] = useState<string | null>(null);
  const [groups, setGroups] = useState<PomodoroGroup[]>([]);
  const [groupError, setGroupError] = useState("");
  const [isLoadingGroups, setIsLoadingGroups] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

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

  async function handleCreateGroup(name: string) {
    const createdGroup = await createPomodoroGroup({
      name,
      description: name,
    });

    setGroups((currentGroups) => [createdGroup, ...currentGroups]);
    setGroupId(createdGroup.id);
    setGroupError("");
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

      <TimerCard groupId={groupId} />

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
