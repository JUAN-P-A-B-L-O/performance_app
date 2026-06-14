import { useNavigate } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./BackButton.module.scss";
import { canNavigateBack, readNavigationState } from "./navigationHistory";

type BackButtonProps = {
  fallbackTo: string;
};

export function BackButton({ fallbackTo }: BackButtonProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  function handleClick() {
    const navigationState = readNavigationState();

    if (navigationState && canNavigateBack(navigationState)) {
      navigate(-1);
      return;
    }

    navigate(fallbackTo, { replace: true });
  }

  return (
    <button
      type="button"
      className={styles.button}
      onClick={handleClick}
      aria-label={t("common.back")}
    >
      <span className={styles.icon} aria-hidden="true">
        <svg viewBox="0 0 16 16" focusable="false">
          <path
            d="M10.5 3.5 6 8l4.5 4.5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
      </span>
      <span>{t("common.back")}</span>
    </button>
  );
}
