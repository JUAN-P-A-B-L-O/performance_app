import { FormEvent, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { AuthServiceError, login, verifyAccount } from "@/services/authService";
import { useI18n } from "@/i18n/useI18n";
import styles from "./LoginPage.module.scss";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getEmailError(email: string, t: (key: string) => string) {
  const value = email.trim();

  if (!value) {
    return t("login.errors.emailRequired");
  }

  if (!emailRegex.test(value)) {
    return t("login.errors.emailInvalid");
  }

  return "";
}

function getPasswordError(password: string, t: (key: string) => string) {
  if (!password) {
    return t("login.errors.passwordRequired");
  }

  if (password.length < 6) {
    return t("login.errors.passwordShort");
  }

  return "";
}

export function LoginPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { auth, pendingVerification, saveAuth, clearPendingVerification } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");

  const emailError = useMemo(() => getEmailError(email, t), [email, t]);
  const passwordError = useMemo(() => getPasswordError(password, t), [password, t]);

  const isFormValid = !emailError && !passwordError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isFormValid || isSubmitting) {
      return;
    }

    setSubmitError("");
    setVerificationMessage("");
    setIsSubmitting(true);

    try {
      const payload = await login(email, password);
      saveAuth(payload);
      navigate("/pomodoro", { replace: true });
    } catch (error) {
      if (error instanceof AuthServiceError && error.code === "INVALID_CREDENTIALS") {
        setSubmitError(t("login.errors.invalidCredentials"));
      } else if (
        error instanceof AuthServiceError
        && error.code === "ACCOUNT_PENDING_VERIFICATION"
      ) {
        setSubmitError(t("login.errors.pendingVerification"));
      } else {
        setSubmitError(t("login.errors.network"));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyAccount() {
    if (pendingVerification == null || isVerifying) {
      return;
    }

    setSubmitError("");
    setVerificationMessage("");
    setIsVerifying(true);

    try {
      await verifyAccount(pendingVerification.email);
      clearPendingVerification();
      setEmail(pendingVerification.email);
      setVerificationMessage(t("login.verification.success"));
    } catch (error) {
      if (error instanceof AuthServiceError && error.code === "VALIDATION_ERROR") {
        setSubmitError(t("login.verification.error"));
      } else {
        setSubmitError(t("login.errors.network"));
      }
    } finally {
      setIsVerifying(false);
    }
  }

  if (auth != null) {
    return <Navigate to="/pomodoro" replace />;
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>{t("login.title")}</h1>
        <p className={styles.subtitle}>{t("login.subtitle")}</p>

        {pendingVerification != null ? (
          <div className={styles.pendingNotice}>
            <p>{t("login.verification.pending", { email: pendingVerification.email })}</p>
            <button
              className={styles.submit}
              type="button"
              onClick={handleVerifyAccount}
              disabled={isVerifying}
            >
              {isVerifying ? t("login.verification.verifying") : t("login.verification.cta")}
            </button>
          </div>
        ) : null}

        {verificationMessage ? <p className={styles.successText}>{verificationMessage}</p> : null}

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label className={styles.field}>
            <span className={styles.label}>{t("login.email")}</span>
            <input
              className={styles.input}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder={t("login.emailPlaceholder")}
              aria-invalid={Boolean(emailError)}
              required
            />
            {emailError ? <p className={styles.errorText}>{emailError}</p> : null}
          </label>

          <label className={styles.field}>
            <span className={styles.label}>{t("login.password")}</span>
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder={t("login.passwordPlaceholder")}
              aria-invalid={Boolean(passwordError)}
              required
            />
            {passwordError ? <p className={styles.errorText}>{passwordError}</p> : null}
          </label>

          {submitError ? <p className={styles.errorText}>{submitError}</p> : null}

          <button className={styles.submit} type="submit" disabled={!isFormValid || isSubmitting}>
            {isSubmitting ? t("login.submitting") : t("login.submit")}
          </button>
        </form>

        <p className={styles.linkRow}>
          {t("login.signupPrompt")}{" "}
          <Link className={styles.link} to="/signup">
            {t("login.signupLink")}
          </Link>
        </p>
      </section>
    </main>
  );
}
