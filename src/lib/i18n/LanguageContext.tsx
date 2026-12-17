"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppLanguage } from "@/types/document";
import { TRANSLATIONS, TranslationDictionary } from "./translations";

const LANGUAGE_STORAGE_KEY = "abrigada_language_v1";

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "ru",
  setLanguage: () => {},
  t: TRANSLATIONS.ru,
});

function isValidLanguage(value: unknown): value is AppLanguage {
  return value === "ru" || value === "kz" || value === "en";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>("ru");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isValidLanguage(stored)) {
        setLanguageState(stored);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    const meta = TRANSLATIONS[language].meta;
    if (typeof document !== "undefined") {
      document.documentElement.lang = meta.htmlLang;
      document.title = meta.pageTitle;
    }
  }, [language]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: TRANSLATIONS[language],
    }),
    [language, setLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
