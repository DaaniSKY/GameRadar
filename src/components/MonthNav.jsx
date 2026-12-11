import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/index.jsx';

/**
 * Barra horizontal de meses (Todos, Jan…Dez, Trimestres, TBA) com rolagem
 * suave e a contagem discreta ao lado de cada item.
 *
 * `mode`: 'year' | 'tba' | 'multi'. No modo 'multi' (Próximos / Meu Radar) um mês
 * junta esse mês de todos os anos; as secções da listagem continuam separadas por ano.
 * `active` é 'all' | 0–11 | 'window' | 'tba'.
 * `counts` = { all, months: number[12], window, tba }.
 */
function buildItems(counts, mode, year, { t, monthsShort, months }) {
  if (mode === 'tba') {
    return [
      { key: 'all', label: t('nav.all'), count: counts.all },
      { key: 'tba', label: 'TBA', title: t('nav.noDate'), count: counts.tba },
    ];
  }
  return [
    { key: 'all', label: t('nav.all'), count: counts.all },
    ...monthsShort.map((m, i) => ({ key: i, label: m, title: months[i], count: counts.months[i] })),
    { key: 'window', label: t('nav.quartersShort'), count: counts.window, divider: true },
    { key: 'tba', label: 'TBA', title: mode === 'year' ? t('header.tbaYear', { year }) : t('header.yearOrTba'), count: counts.tba },
  ];
}

export default function MonthNav({ counts, active, onSelect, mode, year }) {
  const i18n = useI18n();
  const { t, num } = i18n;
  const items = buildItems(counts, mode, year, i18n);
  const activeRef = useRef(null);

  // Mantém o item ativo visível quando a barra tem rolagem (ecrãs estreitos).
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [active]);

  return (
    <nav aria-label={t('nav.aria')} className="no-scrollbar -mx-4 overflow-x-auto scroll-smooth px-4 sm:-mx-6 sm:px-6">
      <ul className="flex w-max items-center gap-1 py-1">
        {items.map((item) => {
          const isActive = active === item.key;
          return (
            <li key={item.key} className={item.divider ? 'ml-2 border-l border-white/10 pl-3' : undefined}>
              <button
                ref={isActive ? activeRef : undefined}
                type="button"
                title={item.title}
                aria-current={isActive ? 'true' : undefined}
                disabled={item.count === 0 && !isActive}
                onClick={() => onSelect(item.key)}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm whitespace-nowrap transition disabled:cursor-default disabled:opacity-30 ${
                  isActive
                    ? 'bg-white font-semibold text-zinc-950'
                    : 'font-medium text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {item.label}
                <span className={`text-[11px] tabular-nums ${isActive ? 'text-zinc-500' : 'text-zinc-600'}`}>{num(item.count)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
