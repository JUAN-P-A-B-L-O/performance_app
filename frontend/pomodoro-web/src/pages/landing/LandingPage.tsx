import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { useI18n } from "@/i18n/useI18n";
import styles from "./LandingPage.module.scss";

export function LandingPage() {
  const navigate = useNavigate();
  const { auth, isAuthenticated, logout } = useAuth();
  const { t } = useI18n();
  const gymLinkState = isAuthenticated ? undefined : { reason: "login-required", redirectTo: "/gym" };

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>{t("landing.title")}</h1>
        <p className={styles.subtitle}>{t("landing.subtitle")}</p>

        <div className={styles.actions}>
          <Link to="/pomodoro" className={styles.button}>
            <span className={styles.buttonTitle}>{t("landing.pomodoro")}</span>
            <span className={styles.buttonDescription}>{t("landing.pomodoroDescription")}</span>
          </Link>

          <Link
            to={isAuthenticated ? "/gym" : "/login"}
            state={gymLinkState}
            className={`${styles.button} ${!isAuthenticated ? styles.lockedButton : ""}`}
            aria-disabled={!isAuthenticated}
          >
            <span className={styles.buttonHeader}>
              <span className={styles.buttonTitle}>{t("landing.gym")}</span>
              {!isAuthenticated ? <span className={styles.lockBadge}>{t("common.locked")}</span> : null}
            </span>
            <span className={styles.buttonDescription}>
              {isAuthenticated ? t("landing.gymDescription") : t("landing.gymLockedDescription")}
            </span>
            {!isAuthenticated ? (
              <span className={styles.buttonHint}>{t("landing.gymLoginHint")}</span>
            ) : null}
          </Link>
        </div>

        {auth != null ? (
          <div className={styles.footer}>
            <p className={styles.loggedText}>
              {t("landing.connectedAs", { email: auth.user.email })}
            </p>
            <button type="button" className={styles.logoutButton} onClick={handleLogout}>
              {t("landing.logout")}
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
