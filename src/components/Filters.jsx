import { shortPlatform } from '../lib/games.js';
import { useI18n } from '../i18n/index.jsx';
import CustomSelect from './CustomSelect.jsx';
import { CloseIcon, GridIcon, ListIcon, SearchIcon } from './Icons.jsx';

const control =
  'h-9 rounded-full bg-white/[0.05] text-sm text-zinc-200 ring-1 ring-white/10 outline-none transition hover:bg-white/[0.08] focus:ring-2 focus:ring-amber-400/60 disabled:opacity-40';

/**
 * Barra de filtros numa única linha (sticky): pesquisa, plataforma, gênero,
 * ordenação, switch "Destaques" e grade/lista. Em ecrãs estreitos rola na horizontal.
 * O período (mês / trimestre / TBA) escolhe-se na barra de meses (MonthNav).
 */
export default function Filters({
  filters,
  setFilter,
  platforms,
  genres,
  onReset,
  hasActive,
  featuredDisabled,
  perMonth,
  perMonthOptions = [],
  onPerMonth,
}) {
  const { t, num, genre: genreName } = useI18n();
  const { query, platform, genre, sort, view, featured } = filters;

  return (
    <section className="sticky top-0 z-30 w-full border-b border-white/10 bg-zinc-950/90 backdrop-blur-xl">
      {/* Mesma largura da grade (CONTAINER em App.jsx). */}
      <div className="no-scrollbar mx-auto flex max-w-[90rem] items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6">
        <label className="relative min-w-44 flex-1">
          <span className="sr-only">{t('filters.searchLabel')}</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setFilter('query', e.target.value)}
            placeholder={t('filters.searchShort')}
            className={`${control} w-full pr-3 pl-8 placeholder:text-zinc-500`}
          />
        </label>

        <CustomSelect
          label={t('filters.platform')}
          value={platform}
          onChange={(v) => setFilter('platform', v)}
          active={platform !== 'all'}
          options={[
            { value: 'all', label: t('filters.platformAll') },
            ...platforms.map((p) => ({ value: p.name, label: shortPlatform(p.name), count: num(p.count) })),
          ]}
          renderValue={(o) => `${t('filters.platform')}: ${o.label}`}
        />

        <CustomSelect
          label={t('filters.genre')}
          value={genre}
          disabled={genres.length === 0}
          onChange={(v) => setFilter('genre', v)}
          active={genre !== 'all'}
          options={[
            { value: 'all', label: t('filters.genreAll') },
            ...genres.map((g) => ({ value: g.name, label: genreName(g.name), count: num(g.count) })),
          ]}
          renderValue={(o) => `${t('filters.genre')}: ${o.label}`}
        />

        <CustomSelect
          label={t('filters.sort')}
          value={sort}
          onChange={(v) => setFilter('sort', v)}
          options={[
            { value: 'date', label: t('filters.sortDate') },
            { value: 'hype', label: t('filters.sortHype') },
            { value: 'rating', label: t('filters.sortRating') },
            { value: 'az', label: t('filters.sortAz') },
          ]}
        />

        {/* Só na visão "Todos" da barra de meses: quantos jogos mostrar em cada mês. */}
        {onPerMonth && (
          <CustomSelect
            label={t('filters.perMonthAria')}
            value={perMonth}
            onChange={onPerMonth}
            options={perMonthOptions.map((o) => ({ value: o, label: o === 'all' ? t('filters.perMonthAll') : num(o) }))}
            renderValue={(o) => `${t('filters.perMonth')}: ${o.label}`}
          />
        )}

        <button
          type="button"
          role="switch"
          aria-checked={featured}
          disabled={featuredDisabled}
          onClick={() => setFilter('featured', !featured)}
          title={t('filters.featuredTitle')}
          className="flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium text-zinc-300 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span
            aria-hidden="true"
            className={`relative h-5 w-9 rounded-full transition ${featured ? 'bg-amber-400' : 'bg-zinc-700'}`}
          >
            <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${featured ? 'left-[1.125rem]' : 'left-0.5'}`} />
          </span>
          {t('filters.highlights')}
        </button>

        <div role="group" aria-label={t('filters.view')} className="flex h-9 shrink-0 rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
          {[
            { value: 'grid', label: t('filters.grid'), icon: <GridIcon /> },
            { value: 'list', label: t('filters.list'), icon: <ListIcon /> },
          ].map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={view === o.value}
              aria-label={o.label}
              title={o.label}
              onClick={() => setFilter('view', o.value)}
              className={`flex items-center rounded-full px-2.5 transition ${
                view === o.value ? 'bg-white/15 text-white' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {o.icon}
            </button>
          ))}
        </div>

        {hasActive && (
          <button
            type="button"
            onClick={onReset}
            aria-label={t('filters.clear')}
            title={t('filters.clear')}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-400 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="size-3.5" />
          </button>
        )}
      </div>
    </section>
  );
}
