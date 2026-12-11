import { platformFamily, shortPlatform } from '../lib/games.js';
import { useI18n } from '../i18n/index.jsx';
import { FlameIcon, StarIcon } from './Icons.jsx';

/** Cores discretas por família: azul PlayStation, verde Xbox, vermelho Nintendo, neutro o resto. */
const FAMILY_STYLES = {
  playstation: 'bg-blue-500/10 text-blue-300 ring-blue-400/20',
  xbox: 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/20',
  nintendo: 'bg-red-500/10 text-red-300 ring-red-400/20',
  neutral: 'bg-white/[0.04] text-zinc-300 ring-white/10',
};

/** Variante "vidro": fundo translúcido neutro, para usar por cima de imagens. */
const GLASS_STYLE = 'bg-white/10 text-zinc-200 ring-white/10';

export function PlatformBadge({ name, full = false, glass = false }) {
  return (
    <span
      title={name}
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${glass ? GLASS_STYLE : FAMILY_STYLES[platformFamily(name)]}`}
    >
      {full ? name : shortPlatform(name)}
    </span>
  );
}

/** Mostra até `max` plataformas e um "+N" para as restantes. */
export function PlatformBadges({ platforms, max = 3, glass = false }) {
  const shown = platforms.slice(0, max);
  const rest = platforms.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((p) => (
        <PlatformBadge key={p} name={p} glass={glass} />
      ))}
      {rest > 0 && (
        <span
          title={platforms.slice(max).join(', ')}
          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ring-white/10 ${glass ? 'bg-white/5 text-zinc-300' : 'text-zinc-500'}`}
        >
          +{rest}
        </span>
      )}
    </div>
  );
}

export function HypeBadge({ hypes, className = '' }) {
  const { t, num } = useI18n();
  if (!hypes) return null;
  return (
    <span
      title={t('badges.hypes', { n: num(hypes) })}
      className={`inline-flex items-center gap-1 rounded-full bg-zinc-950/75 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30 backdrop-blur ${className}`}
    >
      <FlameIcon />
      {num(hypes)}
    </span>
  );
}

/** Cor da nota: verde ≥ 75, âmbar ≥ 50, vermelho abaixo disso. */
const ratingStyle = (n) =>
  n >= 75 ? 'text-emerald-300 ring-emerald-400/40' : n >= 50 ? 'text-amber-300 ring-amber-400/40' : 'text-red-300 ring-red-400/40';

/** Nota agregada da IGDB, ex.: "★ 89". */
export function RatingBadge({ rating, className = '' }) {
  const { t } = useI18n();
  if (rating == null) return null;
  return (
    <span
      title={t('badges.rating', { n: rating })}
      className={`inline-flex items-center gap-1 rounded-full bg-zinc-950/80 px-2 py-0.5 text-[11px] font-bold tabular-nums ring-1 backdrop-blur ${ratingStyle(rating)} ${className}`}
    >
      <span aria-hidden="true">★</span>
      {rating}
    </span>
  );
}

/** No canto dos cards: a nota (jogos com nota) ou os hypes. */
export const ScoreBadge = ({ game, className = '' }) =>
  game.rating != null ? <RatingBadge rating={game.rating} className={className} /> : <HypeBadge hypes={game.hypes} className={className} />;

/** Botão de estrela que adiciona/remove o jogo do "Meu Radar". */
export function StarButton({ active, onToggle, className = '', size = 'md' }) {
  const { t } = useI18n();
  const dims = size === 'lg' ? 'size-10' : 'size-8';
  const label = active ? t('badges.removeRadar') : t('badges.addRadar');
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`flex ${dims} items-center justify-center rounded-full ring-1 backdrop-blur-md transition duration-200 focus-visible:outline-2 focus-visible:outline-amber-400 ${
        active
          ? 'bg-amber-400 text-zinc-950 ring-amber-300 shadow-[0_0_18px_-2px_rgb(245_158_11/0.7)]'
          : 'bg-black/50 text-zinc-100 ring-white/15 hover:bg-black/70 hover:text-amber-300'
      } ${className}`}
    >
      <StarIcon filled={active} className={size === 'lg' ? 'size-5' : 'size-4'} />
    </button>
  );
}
