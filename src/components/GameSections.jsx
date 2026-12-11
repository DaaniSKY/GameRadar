import GameCard from './GameCard.jsx';
import GameRow from './GameRow.jsx';
import { useI18n } from '../i18n/index.jsx';

function SectionHeader({ title, subtitle, section }) {
  const { t, num } = useI18n();
  const count =
    section.items.length < section.total
      ? t('sections.partial', { shown: num(section.items.length), total: num(section.total) })
      : num(section.total);
  return (
    <div className="mb-4 flex items-baseline gap-3 border-b border-white/[0.06] pb-2">
      <h2 className="text-lg font-bold text-white">{title}</h2>
      {subtitle && <span className="text-sm text-zinc-500">{subtitle}</span>}
      <span className="ml-auto text-xs text-zinc-500 tabular-nums">
        {count} {t('sections.games')}
      </span>
    </div>
  );
}

/**
 * Renderiza as secções. Os meses aparecem só com o cabeçalho limpo; antes das
 * janelas genéricas (Q1–Q4, só o ano, TBA) fica um separador discreto.
 */
export default function GameSections({ sections, view, onOpen, onExpand, isFavorite, onToggleFavorite }) {
  const i18n = useI18n();
  let lastKind = null;

  return (
    <div className="flex flex-col gap-10">
      {sections.map((section) => {
        const showDivider = section.kind === 'window' && lastKind === 'dated';
        lastKind = section.kind;
        const { title, subtitle } = i18n.section(section);

        return (
          <section key={section.key} aria-label={title}>
            {showDivider && (
              <div className="mb-6 flex items-center gap-4">
                <h2 className="text-xs font-bold tracking-[0.18em] text-amber-300 uppercase">{i18n.t('sections.windows')}</h2>
                <div aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-amber-400/30 to-transparent" />
              </div>
            )}
            <SectionHeader title={title} subtitle={subtitle} section={section} />
            {view === 'grid' ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
                {section.items.map((g) => (
                  <GameCard key={g.id} game={g} onOpen={onOpen} isFavorite={isFavorite(g.id)} onToggleFavorite={onToggleFavorite} />
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.05]">
                {section.items.map((g) => (
                  <GameRow key={g.id} game={g} onOpen={onOpen} isFavorite={isFavorite(g.id)} onToggleFavorite={onToggleFavorite} />
                ))}
              </ul>
            )}
            {section.items.length < section.total && onExpand && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => onExpand(section.key)}
                  className="rounded-full border border-white/15 bg-white/[0.05] px-5 py-2 text-sm font-semibold text-zinc-200 transition hover:border-amber-400/60 hover:bg-amber-400/10 hover:text-amber-200"
                >
                  {i18n.t('sections.seeAll', { n: i18n.num(section.total) })}
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
