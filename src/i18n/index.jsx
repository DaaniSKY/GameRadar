/**
 * Contexto de idioma: guarda o idioma escolhido (localStorage, PT-BR por
 * padrão) e expõe `t()` mais os formatadores de números e datas.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANG, LANGUAGES, translations } from './translations.js';

const STORAGE_KEY = 'idioma:v1';

const isLang = (code) => LANGUAGES.some((l) => l.code === code);

function initialLang() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (isLang(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // localStorage indisponível: fica o padrão.
  }
  return DEFAULT_LANG;
}

const lookup = (dict, key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), dict);

const fill = (template, vars) =>
  vars ? template.replace(/\{(\w+)\}/g, (match, k) => (vars[k] != null ? String(vars[k]) : match)) : template;

function makeI18n(lang, setLang) {
  const meta = LANGUAGES.find((l) => l.code === lang);
  const dict = translations[lang];
  const base = translations[DEFAULT_LANG];
  const numberFormat = new Intl.NumberFormat(meta.locale);
  const fullDate = new Intl.DateTimeFormat(meta.locale, { dateStyle: 'full', timeZone: 'UTC' });
  const updatedDate = new Intl.DateTimeFormat(meta.locale, { dateStyle: 'long', timeStyle: 'short' });

  const raw = (key) => lookup(dict, key) ?? lookup(base, key);
  const t = (key, vars) => {
    const value = raw(key);
    return typeof value === 'string' ? fill(value, vars) : (value ?? key);
  };
  const num = (n) => numberFormat.format(n);

  /** Data de lançamento curta, no formato do idioma (ex.: "04 Jan 2027" / "Jan 04, 2027"). */
  const release = ({ precision, timestamp, category, human }) => {
    if (timestamp == null || precision === 'tbd') return t('date.tba');
    const d = new Date(timestamp * 1000);
    const y = d.getUTCFullYear();
    const m = raw('monthsShort')[d.getUTCMonth()];
    switch (precision) {
      case 'day':
        return t('date.day', { d: String(d.getUTCDate()).padStart(2, '0'), m, y });
      case 'month':
        return t('date.month', { m, y });
      case 'quarter':
        return t('date.quarter', { q: category - 2, y });
      case 'year':
        return String(y);
      default:
        return human ?? t('date.tba');
    }
  };

  /** Título e subtítulo de uma secção da listagem (ver buildSections em lib/games.js). */
  const section = (s) => {
    if (s.kind === 'flat') {
      const key = { hype: 'mostAnticipated', rating: 'topRated', az: 'az' }[s.sort] ?? 'mostAnticipated';
      return { title: t(`sections.${key}`) };
    }
    if (s.slot == null) return { title: t('date.tba'), subtitle: t('sections.noDate') };
    if (s.slot < 12) return { title: `${raw('months')[s.slot]} ${s.year}` };
    if (s.slot < 16) {
      const q = s.slot - 11;
      return { title: t('date.quarter', { q, y: s.year }), subtitle: t('date.quarterLong', { q }) };
    }
    return { title: String(s.year), subtitle: t('sections.yearOnly') };
  };

  /** Texto da contagem regressiva (ver countdown em lib/games.js). */
  const countdown = (cd) => {
    if (!cd) return null;
    if (cd.days > 1) return t('countdown.days', { n: num(cd.days) });
    if (cd.days === 1) return t('countdown.one');
    if (cd.days === 0) return t('countdown.today');
    return t('countdown.released');
  };

  return {
    lang,
    setLang,
    locale: meta.locale,
    translateCode: meta.translate,
    t,
    num,
    months: raw('months'),
    monthsShort: raw('monthsShort'),
    release,
    section,
    countdown,
    genre: (name) => lookup(dict, 'genres')?.[name] ?? name,
    fullDate: (timestamp) => fullDate.format(new Date(timestamp * 1000)),
    updated: (iso) => updatedDate.format(new Date(iso)),
  };
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);

  const setLang = useCallback((code) => {
    if (!isLang(code)) return;
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignora
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = LANGUAGES.find((l) => l.code === lang).locale;
  }, [lang]);

  const value = useMemo(() => makeI18n(lang, setLang), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
