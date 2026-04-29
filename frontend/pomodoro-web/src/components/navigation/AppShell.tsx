import { Outlet, useLocation } from "react-router-dom";
import { BackButton } from "./BackButton";
import styles from "./AppShell.module.scss";

const HOME_PATHS = new Set(["/", "/gym", "/pomodoro"]);

function normalizePathname(pathname: string) {
  const normalized = pathname.replace(/\/+$/, "");

  return normalized === "" ? "/" : normalized;
}

function getFallbackPath(pathname: string) {
  if (pathname.startsWith("/gym/")) {
    return "/gym";
  }

  if (pathname.startsWith("/pomodoro/")) {
    return "/pomodoro";
  }

  return "/";
}

export function AppShell() {
  const location = useLocation();
  const pathname = normalizePathname(location.pathname);
  const showBackButton = !HOME_PATHS.has(pathname);
  const shellClassName = showBackButton ? `${styles.shell} ${styles.withBack}` : styles.shell;

  return (
    <div className={shellClassName}>
      {showBackButton ? (
        <div className={styles.backButton}>
          <BackButton fallbackTo={getFallbackPath(pathname)} />
        </div>
      ) : null}

      <div className={styles.content}>
        <Outlet />
      </div>
    </div>
  );
}
