import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { VerificationPendingPanel } from "@/components/auth/VerificationPendingPanel";
import { useAuth } from "@/components/auth/useAuth";
import {
  consumeRedirectAfterLogin,
  DEFAULT_AUTHENTICATED_ROUTE,
  getRedirectAfterLogin,
  setRedirectAfterLogin,
} from "@/services/authStorage";
import { AuthServiceError, login, signup } from "@/services/authService";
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

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();
  const {
    auth,
    authRecovery,
    pendingVerification,
    clearAuthRecovery,
    saveAuth,
    savePendingVerification,
    clearPendingVerification,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");

  const emailError = useMemo(() => getEmailError(email, t), [email, t]);
  const passwordError = useMemo(() => getPasswordError(password, t), [password, t]);

  const isFormValid = !emailError && !passwordError;

  useEffect(() => {
    const redirectTarget = readRedirectTarget(location.state);

    if (redirectTarget != null) {
      setRedirectAfterLogin(redirectTarget);
    }
  }, [location.state]);

  useEffect(() => {
    if (pendingVerification != null) {
      return;
    }

    const redirectReason = readRedirectReason(location.state);
    const recoveryReason = authRecovery?.reason;

    if (redirectReason === "session-expired" || recoveryReason === "SESSION_EXPIRED") {
      setSubmitError(t("login.errors.sessionExpired"));
    } else if (redirectReason === "login-required" || recoveryReason === "LOGIN_REQUIRED") {
      setSubmitError(t("login.errors.loginRequired"));
    } else {
      return;
    }

    clearAuthRecovery();

    if (location.state != null) {
      navigate(location.pathname, { replace: true });
    }
  }, [authRecovery?.reason, clearAuthRecovery, location.pathname, location.state, navigate, pendingVerification, t]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isFormValid || isSubmitting) {
      return;
    }

    setSubmitError("");
    setVerificationMessage("");
    clearAuthRecovery();
    setIsSubmitting(true);

    try {
      const payload = await login(email, password);
      const redirectTarget = consumeRedirectAfterLogin() ?? DEFAULT_AUTHENTICATED_ROUTE;
      saveAuth(payload);
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      if (error instanceof AuthServiceError) {
        if (error.code === "INVALID_CREDENTIALS") {
          setSubmitError(t("login.errors.invalidCredentials"));
        } else if (error.code === "RATE_LIMITED") {
          setSubmitError(t("login.errors.rateLimited"));
        } else if (error.code === "VALIDATION_ERROR") {
          setSubmitError(t("login.errors.validation"));
        } else if (error.code === "ACCOUNT_PENDING_VERIFICATION") {
          const normalizedEmail = normalizeEmail(email);
          savePendingVerification({ email: normalizedEmail, state: "PENDING_VERIFICATION" });
          setEmail(normalizedEmail);
          setSubmitError(t("login.errors.pendingVerification"));
        } else if (error.code === "INVALID_TOKEN" || error.code === "AUTHENTICATION_REQUIRED") {
          setSubmitError(t("login.errors.sessionSetup"));
        } else {
          setSubmitError(t("login.errors.network"));
        }
      } else {
        setSubmitError(t("login.errors.network"));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendVerification() {
    if (pendingVerification == null || isResending || passwordError || !password) {
      return;
    }

    setSubmitError("");
    setVerificationMessage("");
    setIsResending(true);

    try {
      const result = await signup(pendingVerification.email, password);
      savePendingVerification(result);
      setEmail(pendingVerification.email);
      setVerificationMessage(t("login.verification.resent"));
    } catch (error) {
      if (error instanceof AuthServiceError) {
        if (error.code === "RATE_LIMITED") {
          setSubmitError(t("login.verification.rateLimited"));
        } else if (error.code === "VALIDATION_ERROR") {
          setSubmitError(t("login.verification.error"));
        } else if (error.code === "VERIFICATION_TOKEN_INVALID" || error.code === "VERIFICATION_TOKEN_EXPIRED") {
          setSubmitError(t("login.verification.error"));
        } else if (error.code === "EMAIL_DELIVERY_FAILED") {
          setSubmitError(t("login.verification.deliveryFailed"));
        } else if (error.code === "EMAIL_DELIVERY_TEMPORARILY_UNAVAILABLE") {
          setSubmitError(t("login.verification.deliveryUnavailable"));
        } else if (error.code === "EMAIL_ALREADY_IN_USE") {
          setVerificationMessage(t("login.verification.alreadyPending"));
        } else {
          setSubmitError(t("login.errors.network"));
        }
      } else {
        setSubmitError(t("login.errors.network"));
      }
    } finally {
      setIsResending(false);
    }
  }

  function handleResetPendingState() {
    clearAuthRecovery();
    clearPendingVerification();
    setSubmitError("");
    setVerificationMessage("");
  }

  if (auth != null) {
    return <Navigate to={getRedirectAfterLogin() ?? DEFAULT_AUTHENTICATED_ROUTE} replace />;
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>{t("login.title")}</h1>
        <p className={styles.subtitle}>{t("login.subtitle")}</p>

        {pendingVerification != null ? (
          <div className={styles.pendingNotice}>
            <VerificationPendingPanel
              variant="login"
              email={pendingVerification.email}
              password={password}
              passwordError={password ? passwordError : ""}
              resendError={submitError}
              resendMessage={verificationMessage}
              isResending={isResending}
              onPasswordChange={setPassword}
              onResend={handleResendVerification}
              onReset={handleResetPendingState}
            />
          </div>
        ) : null}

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

          {submitError && pendingVerification == null ? <p className={styles.errorText}>{submitError}</p> : null}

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

function readRedirectReason(state: unknown) {
  if (state == null || typeof state !== "object") {
    return null;
  }

  const reason = (state as { reason?: unknown }).reason;
  return reason === "login-required" || reason === "session-expired" ? reason : null;
}

function readRedirectTarget(state: unknown) {
  if (state == null || typeof state !== "object") {
    return null;
  }

  const redirectTo = (state as { redirectTo?: unknown }).redirectTo;
  return typeof redirectTo === "string" ? redirectTo : null;
}
