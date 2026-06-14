import { Link, Outlet, useLocation } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./PublicAuthShell.module.scss";

export function PublicAuthShell() {
  const { t } = useI18n();
  const location = useLocation();
  const isSignupRoute = location.pathname === "/signup";

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerRow}>
          <Link className={styles.brand} to="/">
            <span className={styles.eyebrow}>{t("shell.pomodoro")}</span>
            <h1 className={styles.title}>{t("landing.title")}</h1>
          </Link>

          <div className={styles.actions}>
            <Link className={styles.link} to={isSignupRoute ? "/login" : "/signup"}>
              {isSignupRoute ? t("login.title") : t("signup.title")}
            </Link>
          </div>
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.main}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
