// ─────────────────────────────────────────────────────────────
// Tiny i18n: Czech + English. Language is detected from the
// browser on first visit and can be switched in the menu.
// Usage:  const t = useT();  t('Ahoj', 'Hello')
// ─────────────────────────────────────────────────────────────
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readJSON, writeJSON } from './storage';

export type Lang = 'cs' | 'en';
export type Text = { cs: string; en: string };

const KEY = 'bhg_lang';

/** Current language for non-React helpers (kept in sync by LangProvider). */
export let currentLang: Lang = 'cs';

/** Czech for Czech/Slovak browsers, English for everyone else. */
export function detectLang(): Lang {
  const langs = (navigator.languages?.length ? navigator.languages : [navigator.language]).filter(Boolean);
  return langs.some((l) => /^(cs|sk)\b/i.test(l)) ? 'cs' : 'en';
}

function initialLang(): Lang {
  const saved = readJSON<unknown>(KEY, null);
  return saved === 'cs' || saved === 'en' ? saved : detectLang();
}

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
}

const LangContext = createContext<Ctx>({ lang: 'cs', setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  currentLang = lang;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === 'cs' ? 'Brain Healing Games — trénink mozku' : 'Brain Healing Games — brain training';
  }, [lang]);
  const value = useMemo(
    () => ({
      lang,
      setLang: (l: Lang) => {
        writeJSON(KEY, l);
        setLangState(l);
      },
    }),
    [lang],
  );
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

export type T = ((cs: string, en: string) => string) & { lang: Lang; pick: (t: Text) => string };

export function useT(): T {
  const { lang } = useLang();
  return useMemo(() => {
    const fn = ((cs: string, en: string) => (lang === 'cs' ? cs : en)) as T;
    fn.lang = lang;
    fn.pick = (x: Text) => x[lang];
    return fn;
  }, [lang]);
}

/** Number formatting in the current language. */
export function useFmt() {
  const { lang } = useLang();
  return (n: number) => Math.round(n).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-US');
}

export function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLang();
  const other: Lang = lang === 'cs' ? 'en' : 'cs';
  return (
    <button
      type="button"
      onClick={() => setLang(other)}
      aria-label={lang === 'cs' ? 'Switch to English' : 'Přepnout do češtiny'}
      title={lang === 'cs' ? 'English' : 'Čeština'}
      className={`rounded-full bg-white/5 px-3 py-2 text-sm font-bold ring-1 ring-white/10 transition hover:bg-white/10 active:scale-95 ${className}`}
    >
      <span className="emoji">{other === 'en' ? '🇬🇧' : '🇨🇿'}</span> {other.toUpperCase()}
    </button>
  );
}
