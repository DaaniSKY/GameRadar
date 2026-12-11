import { useI18n } from '../i18n/index.jsx';
import { LANGUAGES } from '../i18n/translations.js';

/** Seletor de idioma (PT, EN, ES, FR, DE) no canto superior direito. */
export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className={`flex h-9 items-center gap-0.5 rounded-full bg-white/[0.04] p-1 ring-1 ring-white/10 backdrop-blur-xl ${className}`}
    >
      {LANGUAGES.map((l) => {
        const active = l.code === lang;
        return (
          <button
            key={l.code}
            type="button"
            lang={l.locale}
            title={l.name}
            aria-label={l.name}
            aria-pressed={active}
            onClick={() => setLang(l.code)}
            className={`h-7 rounded-full px-2.5 text-[11px] font-bold tracking-wide transition ${
              active ? 'bg-white/15 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}
