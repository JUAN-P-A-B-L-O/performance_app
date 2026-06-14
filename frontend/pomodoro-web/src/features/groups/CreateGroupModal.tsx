import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./CreateGroupModal.module.scss";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<void> | void;
};

export function CreateGroupModal({ isOpen, onClose, onCreate }: Props) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    // foco no input ao abrir
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    try {
      setIsSaving(true);
      await onCreate(trimmed);
      handleClose();
    } finally {
      setIsSaving(false);
    }
  }

  function handleClose() {
    setName("");
    onClose();
  }

  function handleOverlayMouseDown(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) handleClose();
  }

  return (
    <div className={styles.overlay} onMouseDown={handleOverlayMouseDown}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-label={t("pomodoro.modal.aria")}>
        <div className={styles.header}>
          <h3 className={styles.title}>{t("pomodoro.modal.title")}</h3>
          <button className={styles.iconBtn} type="button" onClick={handleClose} aria-label={t("pomodoro.modal.close")}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.label}>
            {t("pomodoro.modal.name")}
            <input
              ref={inputRef}
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("pomodoro.modal.placeholder")}
              maxLength={40}
            />
          </label>

          <div className={styles.actions}>
            <button className={styles.secondary} type="button" onClick={handleClose} disabled={isSaving}>
              {t("pomodoro.modal.cancel")}
            </button>
            <button className={styles.primary} type="submit" disabled={isSaving || !name.trim()}>
              {isSaving ? t("pomodoro.modal.creating") : t("pomodoro.modal.create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
