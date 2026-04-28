import styles from "./SetRowEditor.module.scss";
import { useI18n } from "@/i18n/useI18n";
import { SetEntry } from "../../domain/types";
import { Input } from "../common/Input";

type SetRowEditorProps = {
  entry: SetEntry;
  onChange: (entry: SetEntry) => void;
  onSave?: () => void;
};

export function SetRowEditor({ entry, onChange, onSave }: SetRowEditorProps) {
  const { t } = useI18n();

  return (
    <div className={styles.row}>
      <span className={styles.index}>{t("gym.workout.set", { number: entry.setNumber })}</span>
      <Input
        type="number"
        value={entry.weight}
        onChange={(event) =>
          onChange({ ...entry, weight: Number(event.target.value) })
        }
        placeholder={t("gym.workout.weightPlaceholder")}
      />
      <Input
        type="number"
        value={entry.reps}
        onChange={(event) =>
          onChange({ ...entry, reps: Number(event.target.value) })
        }
        placeholder={t("gym.workout.repsPlaceholder")}
      />
      <Input
        type="number"
        value={entry.rpe ?? 0}
        onChange={(event) =>
          onChange({ ...entry, rpe: Number(event.target.value) })
        }
        placeholder={t("gym.workout.rpePlaceholder")}
      />
      <button type="button" className={styles.save} onClick={onSave}>
        {t("gym.workout.saveSet")}
      </button>
    </div>
  );
}
