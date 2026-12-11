import { useEffect, useRef, useState } from 'react';
import { TABS } from '../lib/data.js';
import { useI18n } from '../i18n/index.jsx';
import { ChevronIcon, RadarLogoIcon, StarIcon } from './Icons.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

const tabClass = (isActive) =>
  `relative flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-30 ${
    isActive
      ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-zinc-950 shadow-[0_4px_20px_-4px_rgb(245_158_11/0.55)]'
      : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'
  }`;

const Spinner = ({ label }) => (
  <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label={label} />
);

/**
 * Menu "Arquivo ▾" com os anos passados (2026 → 2015). Fica destacado quando
 * um desses anos está ativo e mostra-o no botão ("Arquivo · 2019").
 */
function ArchiveMenu({ tabs, active, onSelect, isAvailable, loadingId }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const activeTab = tabs.find((tab) => tab.id === active);

  // Fecha ao clicar fora ou com Esc.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !root.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={tabClass(Boolean(activeTab))}
      >
        {t('tabs.archive')}
        {activeTab && <span className="tabular-nums">· {activeTab.label}</span>}
        {loadingId && activeTab?.id === loadingId && <Spinner label={t('tabs.loading')} />}
        <ChevronIcon direction="right" className={`size-3.5 transition-transform ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('tabs.archiveAria')}
          className="absolute top-full right-0 z-50 mt-2 grid w-56 grid-cols-3 gap-1 rounded-2xl border border-zinc-800 bg-zinc-900/95 p-2 shadow-[0_20px_50px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl"
        >
          {tabs.map((tab) => {
            const enabled = isAvailable(tab);
            const isActive = tab.id === active;
            return (
              <button
                key={tab.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                disabled={!enabled}
                title={enabled ? undefined : t('tabs.noData')}
                onClick={() => {
                  onSelect(tab.id);
                  setOpen(false);
                }}
                className={`h-9 rounded-lg text-sm font-semibold tabular-nums transition disabled:cursor-not-allowed disabled:opacity-30 ${
                  isActive ? 'bg-amber-400 text-zinc-950' : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Barra superior: marca + abas (Próximos, 2027–2029, TBA, Arquivo ▾, Meu Radar)
 * + seletor de idioma no canto direito.
 * Uma aba cujo ficheiro não aparece no manifest fica desativada.
 */
export default function YearTabs({ active, onSelect, manifest, loadingId, radarCount }) {
  const { t } = useI18n();
  const available = new Set((manifest?.datasets ?? []).map((d) => d.id));

  const isAvailable = (tab) => {
    if (!manifest) return true; // sem manifest, deixa tentar e mostra o erro
    if (tab.kind === 'radar') return true;
    if (tab.kind === 'all') return tab.years.some((y) => available.has(y));
    return available.has(tab.id);
  };

  const mainTabs = TABS.filter((tab) => !tab.archive && tab.kind !== 'radar');
  const archiveTabs = TABS.filter((tab) => tab.archive);
  const radarTab = TABS.find((tab) => tab.kind === 'radar');

  const renderTab = (tab) => {
    const isActive = active === tab.id;
    const enabled = isAvailable(tab);
    const isRadar = tab.kind === 'radar';
    return (
      <button
        type="button"
        role="tab"
        aria-selected={isActive}
        disabled={!enabled}
        title={enabled ? undefined : t('tabs.noData')}
        onClick={() => onSelect(tab.id)}
        className={tabClass(isActive)}
      >
        {isRadar && <StarIcon filled={isActive || radarCount > 0} className={`size-3.5 ${isActive ? '' : 'text-amber-300'}`} />}
        {tab.labelKey ? t(tab.labelKey) : tab.label}
        {loadingId === tab.id && <Spinner label={t('tabs.loading')} />}
      </button>
    );
  };

  return (
    <div className="relative z-40 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex items-center justify-between gap-4">
        <a href="./" className="flex items-center gap-2.5" aria-label={t('brand.home')}>
          <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-zinc-950 shadow-[0_0_24px_-4px_rgb(245_158_11/0.6)] ring-1 ring-amber-200/40">
            <RadarLogoIcon className="size-6" />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-white">
            Game<span className="text-amber-400">Radar</span>
          </span>
        </a>
        <LanguageSwitcher className="xl:hidden" />
      </div>

      <div className="flex items-center gap-3">
        {/* Sem overflow-x aqui: cortaria o menu do Arquivo. Em ecrãs estreitos as abas quebram linha. */}
        <nav aria-label={t('tabs.aria')} className="py-1">
          <div
            role="tablist"
            className="flex flex-wrap items-center gap-1 rounded-3xl bg-white/[0.04] p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] ring-1 ring-white/10 backdrop-blur-xl sm:rounded-full"
          >
            {mainTabs.map((tab) => (
              <div key={tab.id} role="presentation">{renderTab(tab)}</div>
            ))}
            <div role="presentation" className="border-l border-white/10 pl-1">
              <ArchiveMenu
                tabs={archiveTabs}
                active={active}
                onSelect={onSelect}
                isAvailable={isAvailable}
                loadingId={loadingId}
              />
            </div>
            <div role="presentation" className="border-l border-white/10 pl-1">{renderTab(radarTab)}</div>
          </div>
        </nav>
        <LanguageSwitcher className="hidden shrink-0 xl:flex" />
      </div>
    </div>
  );
}
