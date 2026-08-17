// client/src/lib/i18n/index.ts
import en from './en.json';
import sw from './sw.json';

export type Locale = 'en' | 'sw';

const translations: Record<Locale, typeof en> = { en, sw };

let currentLocale: Locale = (localStorage.getItem('ct_locale') as Locale) || 'en';

export function setLocale(locale: Locale) {
  currentLocale = locale;
  localStorage.setItem('ct_locale', locale);
}

export function getLocale(): Locale {
  return currentLocale;
}


/** Translate a dot-notation key, with optional template variable substitution. */
export function t(key: string, vars?: Record<string, string | number>): string {
  const keys = key.split('.');
  let value: unknown = translations[currentLocale];
  for (const k of keys) {
    if (typeof value === 'object' && value !== null && k in value) {
      value = (value as Record<string, unknown>)[k];
    } else {
      // Fallback to English
      let fallback: unknown = translations['en'];
      for (const fk of keys) {
        if (typeof fallback === 'object' && fallback !== null && fk in fallback) {
          fallback = (fallback as Record<string, unknown>)[fk];
        } else {
          return key;
        }
      }
      value = fallback;
      break;
    }
  }
  if (typeof value !== 'string') return key;
  if (vars) {
    return value.replace(/\{\{(\w+)\}\}/g, (_, v) =>
      vars[v] !== undefined ? String(vars[v]) : `{{${v}}}`
    );
  }
  return value;
}

export const supportedLocales: { code: Locale; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'sw', label: 'Kiswahili' },
];
