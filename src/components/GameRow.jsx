import Cover from './Cover.jsx';
import { PlatformBadges, ScoreBadge, StarButton } from './Badges.jsx';
import { useI18n } from '../i18n/index.jsx';

/** Linha da visualização em lista compacta. */
export default function GameRow({ game, onOpen, isFavorite, onToggleFavorite }) {
  const { release, genre } = useI18n();
  return (
    <li className="group flex items-center gap-2 [contain-intrinsic-size:auto_80px] [content-visibility:auto]">
      <button
        type="button"
        onClick={() => onOpen(game)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-white/10">
          <Cover game={game} compact className="size-full transition-transform duration-500 group-hover:scale-105" />
        </div>
        <div className="w-24 shrink-0 text-xs font-semibold text-zinc-300 tabular-nums sm:w-28">{release(game.releaseDate)}</div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium text-zinc-100">{game.name}</h3>
          {game.genres.length > 0 && <p className="truncate text-[11px] text-zinc-500">{game.genres.map(genre).join(' · ')}</p>}
        </div>
        <div className="hidden max-w-xs md:block">
          <PlatformBadges platforms={game.platforms} max={4} />
        </div>
        <div className="w-16 shrink-0 text-right">
          <ScoreBadge game={game} />
        </div>
      </button>
      <StarButton active={isFavorite} onToggle={() => onToggleFavorite(game)} className="shrink-0" />
    </li>
  );
}
