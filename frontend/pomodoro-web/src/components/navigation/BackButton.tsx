import { useEffect, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./BackButton.module.scss";
import {
  canNavigateBack,
  createNavigationState,
  readNavigationState,
  resolveNavigationState,
  writeNavigationState,
} from "./navigationHistory";

type BackButtonProps = {
  fallbackTo: string;
};

export function BackButton({ fallbackTo }: BackButtonProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { t } = useI18n();
  const [navigationState, setNavigationState] = useState(() => createNavigationState(location.key));

  useEffect(() => {
    const nextNavigationState = resolveNavigationState(
      location.key,
      navigationType,
      readNavigationState(),
    );

    writeNavigationState(nextNavigationState);
    setNavigationState(nextNavigationState);
  }, [location.key, navigationType]);

  function handleClick() {
    if (canNavigateBack(navigationState)) {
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
