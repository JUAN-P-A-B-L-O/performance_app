import { createContext } from "react";
import type { Language } from "./messages";

type TranslationParams = Record<string, string | number>;

export type I18nContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, params?: TranslationParams) => string;
  formatDate: (value: string | number | Date, options?: Intl.DateTimeFormatOptions) => string;
  formatDateTime: (value: string | number | Date, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDuration: (minutes: number) => string;
  formatList: (values: string[], options?: Intl.ListFormatOptions) => string;
  translateValue: (scope: string, value: string) => string;
};

export const I18nContext = createContext<I18nContextValue | null>(null);
