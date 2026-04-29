import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import { useI18n } from "@/i18n/useI18n";
import styles from "./LandingPage.module.scss";

export function LandingPage() {
  const navigate = useNavigate();
  const { auth, logout } = useAuth();
  const { t } = useI18n();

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
            {t("landing.pomodoro")}
          </Link>

          <Link to="/gym" className={styles.button}>
            {t("landing.gym")}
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
