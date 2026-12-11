import { useEffect, useRef, useState } from 'react';
import Cover from './Cover.jsx';
import { HypeBadge, PlatformBadge, RatingBadge, StarButton } from './Badges.jsx';
import { CloseIcon, ExternalIcon, PlayIcon, StoreIcon, TranslateIcon } from './Icons.jsx';
import { useI18n } from '../i18n/index.jsx';
import {
  STORE_LINKS,
  countdown,
  igdbUrl,
  isReleased,
  youtubeEmbedUrl,
  youtubeThumbUrl,
  youtubeTrailerUrl,
} from '../lib/games.js';
import { sameLanguage, translateText } from '../lib/translate.js';

const linkButton =
  'inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium ring-1 transition';

/** Cor de cada loja (fundo/realce discretos). */
const STORE_STYLES = {
  steam: 'bg-sky-500/10 text-sky-200 ring-sky-400/25 hover:bg-sky-500/20',
  playstation: 'bg-blue-600/15 text-blue-200 ring-blue-400/25 hover:bg-blue-600/25',
  xbox: 'bg-emerald-500/10 text-emerald-200 ring-emerald-400/25 hover:bg-emerald-500/20',
  nintendo: 'bg-red-500/10 text-red-200 ring-red-400/25 hover:bg-red-500/20',
};
const NEUTRAL_STYLE = 'bg-white/[0.05] text-zinc-100 ring-white/10 hover:bg-white/10 hover:ring-white/20';

const sectionTitle = 'mb-2 text-[11px] font-semibold tracking-[0.14em] text-zinc-500 uppercase';

/**
 * Player do trailer: mostra a miniatura do YouTube e só carrega o iframe
 * (youtube-nocookie) quando o utilizador clica em "Assistir trailer".
 */
function Trailer({ id, name }) {
  const { t } = useI18n();
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
      {playing ? (
        <iframe
          src={youtubeEmbedUrl(id, true)}
          title={t('modal.trailerTitle', { name })}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 flex items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-400"
        >
          <img src={youtubeThumbUrl(id)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-80 transition group-hover:opacity-100" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <span className="relative inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_30px_-6px_rgb(220_38_38/0.7)] transition group-hover:scale-105 group-hover:bg-red-500">
            <PlayIcon className="size-4" />
            {t('modal.watchTrailer')}
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * Sinopse traduzida automaticamente para o idioma da interface. O idioma de
 * origem é detectado pelo tradutor (inglês, chinês, japonês, coreano…).
 * Mostra o original enquanto a tradução carrega, se ela falhar ou se o texto
 * já estiver no idioma escolhido.
 *
 * status: 'idle' | 'loading' | 'done' | 'same' (já no idioma) | 'error'
 */
function useTranslatedSummary(game, target) {
  const enabled = Boolean(game.summary);
  const key = enabled ? `${target}:${game.id}` : null;
  const [result, setResult] = useState({ key: null, status: 'idle', text: null, source: null });

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    setResult({ key, status: 'loading', text: null, source: null });
    translateText(game.summary, target)
      .then(({ text, source }) => {
        if (!alive) return;
        const same = sameLanguage(source, target) || text.trim() === game.summary.trim();
        setResult({ key, status: same ? 'same' : 'done', text: same ? null : text, source });
      })
      .catch(() => alive && setResult({ key, status: 'error', text: null, source: null }));
    return () => {
      alive = false;
    };
  }, [enabled, key, game.summary, target]);

  if (!enabled) return { status: 'idle', text: null, source: null };
  if (result.key !== key) return { status: 'loading', text: null, source: null };
  return result;
}

function Summary({ game }) {
  const { t, lang, translateCode } = useI18n();
  const translation = useTranslatedSummary(game, translateCode);
  const [showOriginal, setShowOriginal] = useState(false);

  if (!game.summary) return <p className="text-sm leading-relaxed text-zinc-500">{t('modal.noSummary')}</p>;

  const translated = translation.status === 'done' && !showOriginal;
  // Em inglês a maioria das sinopses já está no idioma: não anuncia "Traduzindo…" à toa.
  const showLoading = translation.status === 'loading' && lang !== 'en';
  return (
    <div>
      <p
        lang={translated ? undefined : (translation.source ?? undefined)}
        className="text-sm leading-relaxed whitespace-pre-line text-zinc-300"
      >
        {translated ? translation.text : game.summary}
      </p>
      {showLoading && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500" aria-live="polite">
          <span className="size-2.5 animate-spin rounded-full border border-current border-t-transparent" aria-hidden="true" />
          {t('modal.translating')}
        </p>
      )}
      {translation.status === 'done' && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-600">
          {!showOriginal && (
            <span className="inline-flex items-center gap-1">
              <TranslateIcon className="size-3" />
              {t('modal.translatedBy')}
            </span>
          )}
          {!showOriginal && <span aria-hidden="true">·</span>}
          <button
            type="button"
            onClick={() => setShowOriginal((v) => !v)}
            className="text-zinc-500 underline-offset-2 transition hover:text-amber-300 hover:underline"
          >
            {showOriginal ? t('modal.showTranslation') : t('modal.showOriginal')}
          </button>
        </p>
      )}
    </div>
  );
}

export default function GameModal({ game, onClose, isFavorite, onToggleFavorite }) {
  const { t, lang, release, countdown: countdownLabel, fullDate, genre } = useI18n();
  const closeRef = useRef(null);

  // Fecha com Esc, bloqueia a rolagem da página e foca o botão de fechar.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    const previousFocus = document.activeElement;
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const { releaseDate } = game;
  // Jogo já lançado: a nota substitui a contagem regressiva.
  const released = isReleased(game);
  const cd = released ? null : countdown(game);
  const stores = STORE_LINKS.filter((s) => game.links?.[s.key]);
  const hasBackdrop = Boolean(game.backdrop);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-modal-title"
        className="relative max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 shadow-2xl sm:rounded-3xl"
      >
        {/* Com screenshot: banner que se dissolve no fundo (máscara + gradiente, sem linha de corte). */}
        {hasBackdrop && (
          <div aria-hidden="true" className="relative h-44 sm:h-64">
            <img
              src={game.backdrop}
              alt=""
              className="size-full object-cover [mask-image:linear-gradient(to_bottom,black_45%,transparent)]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/50 to-transparent" />
          </div>
        )}

        <div className="absolute top-3 right-3 z-10 flex gap-2">
          <StarButton active={isFavorite} onToggle={() => onToggleFavorite(game)} size="lg" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t('modal.close')}
            className="flex size-10 items-center justify-center rounded-full bg-zinc-900/80 text-zinc-200 ring-1 ring-white/15 backdrop-blur-md hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <CloseIcon />
          </button>
        </div>

        <div
          className={`relative flex flex-col gap-6 px-5 pb-7 sm:flex-row sm:px-8 ${hasBackdrop ? '-mt-24 sm:-mt-28' : 'pt-16 sm:pt-8'}`}
        >
          <div className="aspect-[264/374] w-36 shrink-0 self-center overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/15 sm:w-48 sm:self-start">
            <Cover game={game} className="size-full" />
          </div>

          {/* Sem banner, o título fica alinhado ao topo da capa; o padding direito deixa espaço para os botões. */}
          <div className={`flex min-w-0 flex-1 flex-col gap-5 ${hasBackdrop ? 'sm:pt-20' : 'sm:pr-24'}`}>
            <div>
              <h2 id="game-modal-title" className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{game.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-amber-300">{release(releaseDate)}</span>
                <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-zinc-400">
                  {t(`precision.${releaseDate.precision}`) ?? t('precision.unknown')}
                </span>
                {released && <RatingBadge rating={game.rating} />}
                {cd && (
                  <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
                    {countdownLabel(cd)}
                  </span>
                )}
                <HypeBadge hypes={game.hypes} />
              </div>
              {releaseDate.precision === 'day' && releaseDate.timestamp != null && (
                <p className="mt-1 text-xs text-zinc-500 first-letter:uppercase">{fullDate(releaseDate.timestamp)}</p>
              )}
            </div>

            {/* A chave inclui o idioma: ao trocá-lo, volta a mostrar a tradução. */}
            <Summary key={`${game.id}:${lang}`} game={game} />

            {game.trailerId && <Trailer key={game.trailerId} id={game.trailerId} name={game.name} />}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <h3 className={sectionTitle}>{t('modal.platforms')}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {game.platforms.length
                    ? game.platforms.map((p) => <PlatformBadge key={p} name={p} full />)
                    : <span className="text-sm text-zinc-500">{t('modal.toBeAnnounced')}</span>}
                </div>
              </div>
              {game.genres.length > 0 && (
                <div>
                  <h3 className={sectionTitle}>{t('modal.genres')}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {game.genres.map((g) => (
                      <span key={g} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-zinc-300 ring-1 ring-inset ring-white/10">{genre(g)}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <h3 className={sectionTitle}>{t('modal.where')}</h3>
              <div className="flex flex-wrap gap-2">
                {stores.map((s) => (
                  <a
                    key={s.key}
                    href={game.links[s.key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${linkButton} ${STORE_STYLES[s.key] ?? NEUTRAL_STYLE}`}
                  >
                    <StoreIcon store={s.key} />
                    {s.label ?? t('modal.official')}
                  </a>
                ))}
                {!game.trailerId && (
                  <a
                    href={youtubeTrailerUrl(game.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-500"
                  >
                    <PlayIcon className="size-3.5" />
                    {t('modal.searchTrailer')}
                  </a>
                )}
                {game.slug && (
                  <a href={igdbUrl(game.slug)} target="_blank" rel="noopener noreferrer" className={`${linkButton} ${NEUTRAL_STYLE}`}>
                    IGDB
                    <ExternalIcon className="size-3 text-zinc-500" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
