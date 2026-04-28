import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./HomePage.module.scss";
import { TimerCard } from "../../features/timer/TimerCard/TimeCard";
import { CreateGroupModal } from "../../features/groups/CreateGroupModal";

type PomodoroGroup = { id: string; name: string };

// Fallback local (pra funcionar agora)
const LS_KEY = "pomodoro_groups_v1";

function loadGroups(): PomodoroGroup[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as PomodoroGroup[];
  } catch {
    return [];
  }
}

function saveGroups(groups: PomodoroGroup[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(groups));
}

export function HomePage() {
  const { t } = useI18n();
  const [groupId, setGroupId] = useState<string | null>(null);

  const [groups, setGroups] = useState<PomodoroGroup[]>(() => loadGroups());
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === groupId) ?? null,
    [groups, groupId]
  );

  async function handleCreateGroup(name: string) {
    const newGroup: PomodoroGroup = {
      id: crypto.randomUUID(),
      name,
    };

    const next = [newGroup, ...groups];
    setGroups(next);
    saveGroups(next);
    setGroupId(newGroup.id);
  }

  return (
    <div className={styles.container}>
      <header className={styles.topbar}>
        <div className={styles.brand}>✅ Pomodoro</div>

        <div className={styles.actions}>
          <button className={styles.pill} type="button">
            {t("pomodoro.header.report")}
          </button>
          <button className={styles.pill} type="button">
            {t("pomodoro.header.settings")}
          </button>
          <button className={styles.pill} type="button">
            {t("pomodoro.header.signIn")}
          </button>
          <button className={styles.pill} type="button" aria-label={t("pomodoro.header.more")}>
            ⋮
          </button>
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
            onChange={(e) => setGroupId(e.target.value || null)}
          >
            <option value="">{t("pomodoro.group.none")}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          {selectedGroup && (
            <div className={styles.selectedHint}>
              {t("pomodoro.group.selected", { name: selectedGroup.name })}
            </div>
          )}
        </div>
      </section>

      {/* Suas outras sections (Tasks etc.) continuam abaixo, sem mudar */}
      {/* ... */}

      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateGroup}
      />
    </div>
  );
}
