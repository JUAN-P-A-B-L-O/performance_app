import { FormEvent, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { VerificationPendingPanel } from "@/components/auth/VerificationPendingPanel";
import { useAuth } from "@/components/auth/useAuth";
import { AuthServiceError, signup } from "@/services/authService";
import { useI18n } from "@/i18n/useI18n";
import styles from "@/pages/login/LoginPage.module.scss";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getEmailError(email: string, t: (key: string) => string) {
  const value = email.trim();

  if (!value) {
    return t("signup.errors.emailRequired");
  }

  if (!emailRegex.test(value)) {
    return t("signup.errors.emailInvalid");
  }

  return "";
}

function getPasswordError(password: string, t: (key: string) => string) {
  if (!password) {
    return t("signup.errors.passwordRequired");
  }

  if (password.length < 8) {
    return t("signup.errors.passwordShort");
  }

  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return t("signup.errors.passwordWeak");
  }

  return "";
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function SignupPage() {
  const { t } = useI18n();
  const { auth, pendingVerification, savePendingVerification, clearPendingVerification } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [resendError, setResendError] = useState("");
  const [resendMessage, setResendMessage] = useState("");

  const emailError = useMemo(() => getEmailError(email, t), [email, t]);
  const passwordError = useMemo(() => getPasswordError(password, t), [password, t]);

  const isFormValid = !emailError && !passwordError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isFormValid || isSubmitting) {
      return;
    }

    setSubmitError("");
    setResendError("");
    setResendMessage("");
    setIsSubmitting(true);

    try {
      const result = await signup(email, password);
      savePendingVerification(result);
    } catch (error) {
      if (error instanceof AuthServiceError) {
        if (error.code === "EMAIL_ALREADY_IN_USE") {
          setSubmitError(t("signup.errors.emailInUse"));
        } else if (error.code === "RATE_LIMITED") {
          setSubmitError(t("signup.errors.rateLimited"));
        } else if (error.code === "VALIDATION_ERROR") {
          setSubmitError(t("signup.errors.validation"));
        } else if (error.code === "VERIFICATION_TOKEN_INVALID" || error.code === "VERIFICATION_TOKEN_EXPIRED") {
          setSubmitError(t("signup.errors.validation"));
        } else if (error.code === "EMAIL_DELIVERY_FAILED") {
          setSubmitError(t("signup.errors.deliveryFailed"));
        } else if (error.code === "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE") {
          setSubmitError(t("signup.errors.deliveryUnavailable"));
        } else {
          setSubmitError(t("signup.errors.network"));
        }
      } else {
        setSubmitError(t("signup.errors.network"));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    const normalizedEmail = pendingVerification?.email ?? normalizeEmail(email);

    if (!normalizedEmail || passwordError || !password || isResending) {
      return;
    }

    setSubmitError("");
    setResendError("");
    setResendMessage("");
    setIsResending(true);

    try {
      const result = await signup(normalizedEmail, password);
      savePendingVerification(result);
      setResendMessage(t("signup.pending.resendSuccess"));
    } catch (error) {
      if (error instanceof AuthServiceError) {
        if (error.code === "RATE_LIMITED") {
          setResendError(t("signup.errors.rateLimited"));
        } else if (error.code === "VALIDATION_ERROR") {
          setResendError(t("signup.errors.validation"));
        } else if (error.code === "VERIFICATION_TOKEN_INVALID" || error.code === "VERIFICATION_TOKEN_EXPIRED") {
          setResendError(t("signup.errors.validation"));
        } else if (error.code === "EMAIL_DELIVERY_FAILED") {
          setResendError(t("signup.errors.deliveryFailed"));
        } else if (error.code === "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE") {
          setResendError(t("signup.errors.deliveryUnavailable"));
        } else if (error.code === "EMAIL_ALREADY_IN_USE") {
          setResendMessage(t("signup.pending.alreadyPending"));
        } else {
          setResendError(t("signup.errors.network"));
        }
      } else {
        setResendError(t("signup.errors.network"));
      }
    } finally {
      setIsResending(false);
    }
  }

  function handleResetPendingState() {
    clearPendingVerification();
    setSubmitError("");
    setResendError("");
    setResendMessage("");
    setEmail("");
    setPassword("");
  }

  if (auth != null) {
    return <Navigate to="/pomodoro" replace />;
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>{t("signup.title")}</h1>
        <p className={styles.subtitle}>{t("signup.subtitle")}</p>

        {pendingVerification != null ? (
          <div className={styles.form}>
            <VerificationPendingPanel
              variant="signup"
              email={pendingVerification.email}
              password={password}
              passwordError={password ? passwordError : ""}
              resendError={resendError}
              resendMessage={resendMessage}
              isResending={isResending}
              onPasswordChange={setPassword}
              onResend={handleResend}
              onReset={handleResetPendingState}
            />
          </div>
        ) : (
          <>
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <label className={styles.field}>
                <span className={styles.label}>{t("signup.email")}</span>
                <input
                  className={styles.input}
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder={t("signup.emailPlaceholder")}
                  aria-invalid={Boolean(emailError)}
                  required
                />
                {emailError ? <p className={styles.errorText}>{emailError}</p> : null}
              </label>

              <label className={styles.field}>
                <span className={styles.label}>{t("signup.password")}</span>
                <input
                  className={styles.input}
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder={t("signup.passwordPlaceholder")}
                  aria-invalid={Boolean(passwordError)}
                  required
                />
                {passwordError ? <p className={styles.errorText}>{passwordError}</p> : null}
              </label>

              {submitError ? <p className={styles.errorText}>{submitError}</p> : null}

              <button className={styles.submit} type="submit" disabled={!isFormValid || isSubmitting}>
                {isSubmitting ? t("signup.submitting") : t("signup.submit")}
              </button>
            </form>

            <p className={styles.linkRow}>
              {t("signup.loginPrompt")}{" "}
              <Link className={styles.link} to="/login">
                {t("signup.loginLink")}
              </Link>
            </p>
          </>
        )}
      </section>
    </main>
  );
}
