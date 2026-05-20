import { FormEvent, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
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

export function SignupPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { auth, savePendingVerification } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const emailError = useMemo(() => getEmailError(email, t), [email, t]);
  const passwordError = useMemo(() => getPasswordError(password, t), [password, t]);

  const isFormValid = !emailError && !passwordError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isFormValid || isSubmitting) {
      return;
    }

    setSubmitError("");
    setIsSubmitting(true);

    try {
      const result = await signup(email, password);
      savePendingVerification(result);
      navigate("/login", { replace: true });
    } catch (error) {
      if (error instanceof AuthServiceError) {
        if (error.code === "EMAIL_ALREADY_IN_USE") {
          setSubmitError(t("signup.errors.emailInUse"));
        } else if (error.code === "RATE_LIMITED") {
          setSubmitError(t("signup.errors.rateLimited"));
        } else if (error.code === "VALIDATION_ERROR") {
          setSubmitError(t("signup.errors.validation"));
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

  if (auth != null) {
    return <Navigate to="/pomodoro" replace />;
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>{t("signup.title")}</h1>
        <p className={styles.subtitle}>{t("signup.subtitle")}</p>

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
      </section>
    </main>
  );
}
