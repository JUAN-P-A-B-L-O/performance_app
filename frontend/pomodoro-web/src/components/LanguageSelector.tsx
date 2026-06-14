import styles from "./LanguageSelector.module.scss";
import { LANGUAGE_LABELS, Language } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";

const languages: Language[] = ["en", "pt-BR"];

export function LanguageSelector() {
  const { language, setLanguage, t } = useI18n();

  return (
    <div className={styles.selector} aria-label={t("language.label")} role="group">
      <span className={styles.label}>{t("language.label")}</span>
      {languages.map((item) => (
        <button
          key={item}
          type="button"
          className={`${styles.button} ${language === item ? styles.active : ""}`}
          onClick={() => setLanguage(item)}
          aria-pressed={language === item}
          aria-label={item === "en" ? t("language.english") : t("language.portuguese")}
        >
          {LANGUAGE_LABELS[item]}
        </button>
      ))}
    </div>
  );
}
