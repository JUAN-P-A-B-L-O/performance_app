import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./VerificationPendingPanel.module.scss";

type VerificationPendingPanelProps = {
  variant: "signup" | "login";
  email: string;
  password: string;
  passwordError: string;
  resendError: string;
  resendMessage: string;
  isResending: boolean;
  onPasswordChange: (value: string) => void;
  onResend: () => void;
  onReset: () => void;
};

export function VerificationPendingPanel({
  variant,
  email,
  password,
  passwordError,
  resendError,
  resendMessage,
  isResending,
  onPasswordChange,
  onResend,
  onReset,
}: VerificationPendingPanelProps) {
  const { t } = useI18n();

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <h2 className={styles.title}>{t(`${variant}.pending.title`)}</h2>
        <p className={styles.description}>
          {t(`${variant}.pending.description`)} <span className={styles.email}>{email}</span>
        </p>
      </div>

      <ol className={styles.steps}>
        <li>{t(`${variant}.pending.stepInbox`)}</li>
        <li>{t(`${variant}.pending.stepSpam`)}</li>
        <li>{t(`${variant}.pending.stepConfirm`)}</li>
      </ol>

      <div className={styles.resendBlock}>
        <label className={styles.field}>
          <span className={styles.label}>{t("auth.verification.passwordLabel")}</span>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(event) => onPasswordChange(event.target.value)}
            autoComplete="current-password"
            placeholder={t("auth.verification.passwordPlaceholder")}
            aria-invalid={Boolean(passwordError)}
          />
          {passwordError ? <p className={styles.errorText}>{passwordError}</p> : null}
        </label>

        <p className={styles.helperText}>{t(`${variant}.pending.resendHelp`)}</p>

        {resendError ? <p className={styles.errorText}>{resendError}</p> : null}
        {resendMessage ? <p className={styles.successText}>{resendMessage}</p> : null}

        <div className={styles.actions}>
          <button
            className={styles.primaryAction}
            type="button"
            onClick={onResend}
            disabled={Boolean(passwordError) || !password || isResending}
          >
            {isResending ? t("auth.verification.resending") : t("auth.verification.resend")}
          </button>

          <button className={styles.secondaryAction} type="button" onClick={onReset}>
            {t(`${variant}.pending.secondaryAction`)}
          </button>
        </div>
      </div>

      <div className={styles.footer}>
        <span>{t(`${variant}.pending.footerPrompt`)}</span>
        <Link className={styles.link} to={variant === "signup" ? "/login" : "/signup"}>
          {t(`${variant}.pending.footerLink`)}
        </Link>
      </div>
    </section>
  );
}
