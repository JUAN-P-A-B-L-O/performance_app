import { Link, useLocation } from "react-router-dom";
import { StatePanel } from "@/components/state/StatePanel";
import { useI18n } from "@/i18n/useI18n";
import { useAuth } from "./useAuth";
import styles from "./AuthRecoveryBanner.module.scss";

const AUTH_RECOVERY_HIDDEN_PATHS = new Set(["/login", "/signup"]);

export function AuthRecoveryBanner() {
  const location = useLocation();
  const { t } = useI18n();
  const { auth, authRecovery, clearAuthRecovery } = useAuth();

  if (
    auth != null
    || authRecovery == null
    || authRecovery.reason === "PENDING_VERIFICATION"
    || AUTH_RECOVERY_HIDDEN_PATHS.has(location.pathname)
  ) {
    return null;
  }

  const isSessionExpired = authRecovery.reason === "SESSION_EXPIRED";
  const title = isSessionExpired
    ? t("auth.recovery.sessionExpired.title")
    : t("auth.recovery.loginRequired.title");
  const body = isSessionExpired
    ? t("auth.recovery.sessionExpired.body")
    : t("auth.recovery.loginRequired.body");

  return (
    <div className={styles.wrapper}>
      <StatePanel
        status={t("common.state.notice")}
        title={title}
        body={body}
        tone="error"
        appearance="dark"
        className={styles.banner}
        actions={(
          <>
            <Link
              className={styles.primaryAction}
              to="/login"
              state={{ reason: isSessionExpired ? "session-expired" : "login-required" }}
            >
              {t("auth.recovery.signIn")}
            </Link>
            <button type="button" className={styles.secondaryAction} onClick={clearAuthRecovery}>
              {t("auth.recovery.dismiss")}
            </button>
          </>
        )}
      />
    </div>
  );
}
