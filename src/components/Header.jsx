import { useI18n } from '../i18n/index.jsx';

/** Cabeçalho da aba: eyebrow, título e um subtítulo limpo com o total de jogos. */
export default function Header({ title, eyebrow, updatedAt, total, filteredCount }) {
  const { t, num, updated } = useI18n();
  return (
    <header>
      {eyebrow && <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-amber-300/80 uppercase">{eyebrow}</p>}
      <h1 className="bg-gradient-to-br from-white via-white to-zinc-400 bg-clip-text pb-1 text-4xl leading-[1.15] font-extrabold tracking-tight text-transparent sm:text-5xl">
        {title}
      </h1>
      <p className="mt-3 text-sm text-zinc-400">
        {filteredCount !== total && (
          <>
            <span className="font-semibold text-amber-300 tabular-nums">{num(filteredCount)}</span> {t('header.of')}{' '}
          </>
        )}
        <span className="tabular-nums">{num(total)}</span> {t('header.games')}
        {updatedAt && (
          <>
            <span className="mx-2 text-zinc-700">•</span>
            {t('header.updated', { date: updated(updatedAt) })}
          </>
        )}
      </p>
    </header>
  );
}
