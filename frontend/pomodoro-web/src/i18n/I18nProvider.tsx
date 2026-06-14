import { ReactNode, useEffect, useMemo, useState } from "react";
import { I18nContext, type I18nContextValue } from "./I18nContext";
import { DEFAULT_LANGUAGE, Language, messages } from "./messages";

const LANGUAGE_STORAGE_KEY = "app.language";

type TranslationParams = Record<string, string | number>;

function getInitialLanguage(): Language {
  if (typeof window === "undefined") {
    return DEFAULT_LANGUAGE;
  }

  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (stored === "en" || stored === "pt-BR") {
    return stored;
  }

  const browserLanguage = window.navigator.language.toLowerCase();
  if (browserLanguage.startsWith("pt")) {
    return "pt-BR";
  }

  return DEFAULT_LANGUAGE;
}

function getLocale(language: Language) {
  return language === "pt-BR" ? "pt-BR" : "en-US";
}

function interpolate(template: string, params?: TranslationParams) {
  if (!params) {
    return template;
  }

  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = params[key];
    return value === undefined ? `{{${key}}}` : String(value);
  });
}

function normalizeValue(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => getInitialLanguage());

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<I18nContextValue>(() => {
    const locale = getLocale(language);

    const translate = (key: string, params?: TranslationParams) => {
      const template =
        messages[language][key] ??
        messages[DEFAULT_LANGUAGE][key] ??
        key;
      return interpolate(template, params);
    };

    const formatNumberValue = (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(locale, options).format(value);

    return {
      language,
      setLanguage,
      t: translate,
      formatDate: (value, options) =>
        new Intl.DateTimeFormat(locale, options).format(new Date(value)),
      formatDateTime: (value, options) =>
        new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
          ...options,
        }).format(new Date(value)),
      formatNumber: formatNumberValue,
      formatDuration: (minutes) => {
        const totalMinutes = Math.max(0, Math.round(minutes));
        const hours = Math.floor(totalMinutes / 60);
        const remainingMinutes = totalMinutes % 60;

        if (hours === 0) {
          return translate("common.duration.minutes", {
            value: formatNumberValue(totalMinutes),
          });
        }

        if (remainingMinutes === 0) {
          return translate("common.duration.hours", {
            value: formatNumberValue(hours),
          });
        }

        return translate("common.duration.hoursMinutes", {
          hours: formatNumberValue(hours),
          minutes: formatNumberValue(remainingMinutes),
        });
      },
      formatList: (values, options) =>
        new Intl.ListFormat(locale, options).format(values),
      translateValue: (scope, rawValue) => {
        const key = `value.${scope}.${normalizeValue(rawValue)}`;
        const translated =
          messages[language][key] ??
          messages[DEFAULT_LANGUAGE][key];
        return translated ?? rawValue;
      },
    };
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
