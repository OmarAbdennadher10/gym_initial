import React, { createContext, useContext, useState, useEffect } from 'react';
import { LocaleCode, translations, Translations } from '../locales/translations';

type ThemeMode = 'dark' | 'light';

interface ThemeContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  locale: LocaleCode;
  setLocale: (loc: LocaleCode) => void;
  t: Translations;
  isRtl: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    return (localStorage.getItem('gym_theme') as ThemeMode) || 'dark';
  });

  const [locale, setLocaleState] = useState<LocaleCode>(() => {
    return (localStorage.getItem('gym_locale') as LocaleCode) || 'en';
  });

  const isRtl = locale === 'ar';
  const t = translations[locale];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('gym_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', locale);
    localStorage.setItem('gym_locale', locale);
  }, [locale, isRtl]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setLocale = (loc: LocaleCode) => {
    setLocaleState(loc);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, locale, setLocale, t, isRtl }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
