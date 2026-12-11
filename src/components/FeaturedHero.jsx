import { useState } from 'react';
import { countdown, isReleased } from '../lib/games.js';
import { useI18n } from '../i18n/index.jsx';
import Cover from './Cover.jsx';
import { HypeBadge, PlatformBadges, RatingBadge, StarButton } from './Badges.jsx';
import { ChevronIcon, FlameIcon, PlayIcon, StarIcon } from './Icons.jsx';

/** Nota (jogos lançados) ou contagem regressiva (por lançar). */
function Status({ game, size = 'md' }) {
  const { countdown: countdownLabel } = useI18n();
  if (isReleased(game)) return game.rating != null ? <RatingBadge rating={game.rating} /> : null;
  const cd = countdown(game);
  if (!cd || cd.days < 0) return null;
  return (
    <span
      className={`rounded-full bg-amber-400/15 font-semibold text-amber-300 ring-1 ring-amber-400/30 ${
        size === 'lg' ? 'px-2.5 py-0.5 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      {countdownLabel(cd)}
    </span>
  );
}

/**
 * Banner principal. Com `backdrop`: screenshot nítido com degradê escuro à
 * esquerda e na base. Sem ele: fundo escuro limpo e a capa nítida à direita.
 */
function MainBanner({ game, rankLabel, onOpen, isFavorite, onToggleFavorite }) {
  const { t, release, genre } = useI18n();

  return (
    // O banner inteiro abre os detalhes; os botões internos param a propagação.
    <article
      onClick={() => onOpen(game)}
      className="group relative flex min-h-[24rem] w-full cursor-pointer overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 shadow-2xl transition duration-300 hover:border-amber-400/60 hover:shadow-[0_0_30px_rgba(251,191,36,0.12)] sm:min-h-[28rem] lg:min-h-[32rem]"
    >
      {game.backdrop ? (
        <>
          <img
            src={game.backdrop}
            alt=""
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/35 to-transparent" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-transparent to-transparent" />
        </>
      ) : (
        <>
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-500/[0.08]" />
          <div className="absolute top-1/2 right-8 hidden aspect-[2/3] h-[82%] -translate-y-1/2 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/15 transition-transform duration-500 group-hover:scale-[1.03] md:block">
            <Cover game={game} className="size-full" />
          </div>
        </>
      )}

      <div className="relative mt-auto flex w-full flex-col gap-3 p-6 sm:p-8 md:max-w-[62%] lg:max-w-[50%] lg:p-10">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-3 py-1 text-xs font-bold text-zinc-950 shadow-lg">
          <FlameIcon className="size-3" />
          {rankLabel}
        </span>
        <h3 className="text-3xl leading-tight font-extrabold tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">{game.name}</h3>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-zinc-100">{release(game.releaseDate)}</span>
          <Status game={game} size="lg" />
          <HypeBadge hypes={game.hypes} />
        </div>
        {game.platforms.length > 0 && <PlatformBadges platforms={game.platforms} max={5} glass />}
        {game.genres.length > 0 && <p className="text-sm text-zinc-300/80">{game.genres.slice(0, 3).map(genre).join(' · ')}</p>}

        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(game);
            }}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-zinc-950 shadow-lg transition hover:bg-amber-300"
          >
            <PlayIcon className="size-3.5" />
            {game.trailerId ? t('featured.watchTrailer') : t('featured.details')}
          </button>
          <button
            type="button"
            aria-pressed={isFavorite}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(game);
            }}
            className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 backdrop-blur-md transition ${
              isFavorite
                ? 'bg-amber-400/20 text-amber-200 ring-amber-400/50'
                : 'bg-white/10 text-white ring-white/20 hover:bg-white/20'
            }`}
          >
            <StarIcon filled={isFavorite} className="size-4" />
            {isFavorite ? t('featured.inRadar') : t('featured.addRadar')}
          </button>
        </div>
      </div>
    </article>
  );
}

/** Card do #2 ao #10: um clique abre o modal do jogo. */
function RankCard({ game, rank, onOpen, isFavorite, onToggleFavorite }) {
  const { release } = useI18n();
  return (
    <li className="group relative">
      <button
        type="button"
        onClick={() => onOpen(game)}
        className="relative flex h-full w-full items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/80 p-2.5 pr-11 text-left transition duration-300 hover:-translate-y-0.5 hover:border-amber-400/60 hover:bg-zinc-900 hover:shadow-[0_0_24px_rgba(251,191,36,0.10)] focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        {game.backdrop && (
          <img src={game.backdrop} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-25 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-40" />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 to-zinc-950/40" />
        <span className="relative w-7 shrink-0 text-center text-2xl font-extrabold text-white/25 tabular-nums transition group-hover:text-amber-300">
          {rank}
        </span>
        <div className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/15">
          <Cover game={game} compact className="size-full" />
        </div>
        <div className="relative min-w-0 flex-1">
          <h4 className="line-clamp-2 text-sm leading-snug font-semibold text-white">{game.name}</h4>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-300">
            <span>{release(game.releaseDate)}</span>
            <Status game={game} />
          </div>
        </div>
      </button>
      <StarButton active={isFavorite} onToggle={() => onToggleFavorite(game)} className="absolute top-2 right-2" />
    </li>
  );
}

const PAGE_SIZE = 3;

/**
 * Hero de destaques (Top 10): o #1 fixo num banner widescreen de largura total
 * e, logo abaixo, uma única fileira de 3 cards (#2–#4, #5–#7, #8–#10) que se
 * troca com as setas e os pontinhos do cabeçalho. O #1 nunca se repete e a
 * ordem não muda; qualquer card abre o modal.
 * `mode`: 'hype' (Mais Aguardados) | 'rating' (Mais Bem Avaliados, anos passados).
 */
export default function FeaturedHero({ games, mode = 'hype', title, subtitle, onOpen, isFavorite, onToggleFavorite }) {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  if (games.length === 0) return null;

  const [first, ...rest] = games;
  const rankLabel = t(mode === 'rating' ? 'featured.rankRating' : 'featured.rankHype', { n: 1 });
  const pages = Array.from({ length: Math.ceil(rest.length / PAGE_SIZE) }, (_, p) => rest.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE));
  // Se o filtro encolheu a lista, fica na última página que existe.
  const current = Math.min(page, Math.max(0, pages.length - 1));
  const go = (p) => setPage((p + pages.length) % pages.length);

  const arrow =
    'flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 ring-1 ring-white/10 transition hover:bg-amber-400/15 hover:text-amber-200 hover:ring-amber-400/50';

  return (
    <section aria-labelledby="featured-title">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id="featured-title" className="flex items-center gap-2 text-xl font-bold text-white">
            <FlameIcon className="size-5 text-amber-400" />
            {title ?? t('featured.title')}
          </h2>
          <p className="text-xs text-zinc-500">{subtitle ?? t('featured.subtitle', { n: games.length })}</p>
        </div>
        {pages.length > 1 && (
          <div className="flex shrink-0 items-center gap-3">
            <button type="button" onClick={() => go(current - 1)} aria-label={t('featured.prev')} title={t('featured.prev')} className={arrow}>
              <ChevronIcon direction="left" className="size-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {pages.map((items, p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  aria-label={t('featured.page', { from: p * PAGE_SIZE + 2, to: p * PAGE_SIZE + 1 + items.length })}
                  aria-current={p === current || undefined}
                  className={`h-2 rounded-full transition-all duration-300 ${p === current ? 'w-6 bg-amber-400' : 'w-2 bg-white/25 hover:bg-white/50'}`}
                />
              ))}
            </div>
            <button type="button" onClick={() => go(current + 1)} aria-label={t('featured.next')} title={t('featured.next')} className={arrow}>
              <ChevronIcon direction="right" className="size-4" />
            </button>
          </div>
        )}
      </div>

      <MainBanner
        game={first}
        rankLabel={rankLabel}
        onOpen={onOpen}
        isFavorite={isFavorite(first.id)}
        onToggleFavorite={onToggleFavorite}
      />

      {pages.length > 0 && (
        // Trilho com as páginas lado a lado: a troca desliza na horizontal.
        <div className="mt-4 overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {pages.map((items, p) => (
              <ol
                key={p}
                start={p * PAGE_SIZE + 2}
                inert={p !== current}
                aria-hidden={p !== current}
                className="grid w-full shrink-0 grid-cols-1 gap-4 md:grid-cols-3"
              >
                {items.map((game, i) => (
                  <RankCard
                    key={game.id}
                    game={game}
                    rank={p * PAGE_SIZE + i + 2}
                    onOpen={onOpen}
                    isFavorite={isFavorite(game.id)}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </ol>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
