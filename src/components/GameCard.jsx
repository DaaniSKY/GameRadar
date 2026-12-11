import Cover from './Cover.jsx';
import { HypeBadge, PlatformBadges, RatingBadge, StarButton } from './Badges.jsx';
import { useI18n } from '../i18n/index.jsx';
import { isReleased } from '../lib/games.js';

/**
 * Card da grade: a capa ocupa o card inteiro (2:3) e, por cima da parte de
 * baixo, um painel de vidro fosco com data/nota, título, plataformas e gêneros.
 *
 * `content-visibility: auto` faz o browser saltar o layout/pintura dos cards fora
 * do ecrã. A estrela é irmã (não filha) do botão principal: botões aninhados são HTML inválido.
 */
export default function GameCard({ game, onOpen, isFavorite, onToggleFavorite }) {
  const { release, genre } = useI18n();
  // Jogos já lançados com nota mostram "★ 89" em vez da data.
  const showRating = game.rating != null && isReleased(game);

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={() => onOpen(game)}
        className="relative block aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 text-left shadow-lg transition-all duration-300 [contain-intrinsic-size:auto_420px] [content-visibility:auto] hover:-translate-y-1 hover:border-amber-400/50 hover:shadow-[0_18px_40px_-14px_rgb(245_158_11/0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        <Cover game={game} className="absolute inset-0 size-full transition-transform duration-500 ease-out group-hover:scale-105" />

        {/* Gradiente de leitura por baixo do painel */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        {!showRating && <HypeBadge hypes={game.hypes} className="absolute top-2.5 left-2.5" />}

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 border-t border-white/10 bg-zinc-950/50 p-3.5 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            {showRating ? (
              <RatingBadge rating={game.rating} />
            ) : (
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums ring-1 ring-white/10">
                {release(game.releaseDate)}
              </span>
            )}
          </div>
          <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-white">{game.name}</h3>
          {game.platforms.length > 0 && <PlatformBadges platforms={game.platforms} max={3} glass />}
          {game.genres.length > 0 && (
            <p className="line-clamp-1 text-xs text-zinc-300/80">{game.genres.slice(0, 2).map(genre).join(' · ')}</p>
          )}
        </div>
      </button>
      <StarButton active={isFavorite} onToggle={() => onToggleFavorite(game)} className="absolute top-2.5 right-2.5" />
    </div>
  );
}
