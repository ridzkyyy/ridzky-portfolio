import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CONTENT, type Lang } from './content';

const KEY = 'lang';
const LOCALE: Record<Lang, string> = { en: 'en-GB', id: 'id-ID' };

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch { /* storage is blocked in this browser */ }
  return navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en';
}

const writer = (locale: string) => (n: number, digits?: number) => n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits ?? 2 });
const say = (lang: Lang) => ({ lang, t: CONTENT[lang], locale: LOCALE[lang], num: writer(LOCALE[lang]) });

const LangContext = createContext({ ...say('en'), toggle: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem(KEY, lang); } catch { /* storage is blocked in this browser */ }
  }, [lang]);
  const value = useMemo(() => ({ ...say(lang), toggle: () => setLang((l) => (l === 'en' ? 'id' : 'en')) }), [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
