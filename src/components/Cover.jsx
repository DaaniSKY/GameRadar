import { useI18n } from '../i18n/index.jsx';
import { RadarLogoIcon } from './Icons.jsx';

/**
 * Capa do jogo com lazy loading. Sem imagem, mostra um placeholder com
 * gradiente escuro e um ícone de radar sutil (o título já aparece no card).
 */
export default function Cover({ game, className = '', compact = false }) {
  const { t } = useI18n();
  if (!game.cover) {
    return (
      <div
        role="img"
        aria-label={t('badges.coverAlt', { name: game.name })}
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-950/20 ${className}`}
      >
        {/* Anéis de radar bem sutis atrás do ícone */}
        <div aria-hidden="true" className="absolute aspect-square w-[85%] rounded-full border border-amber-400/[0.06]" />
        <div aria-hidden="true" className="absolute aspect-square w-[55%] rounded-full border border-amber-400/[0.08]" />
        <div aria-hidden="true" className="absolute -top-1/4 -right-1/4 size-3/4 rounded-full bg-amber-500/[0.07] blur-2xl" />
        <RadarLogoIcon className={`relative text-amber-400/30 ${compact ? 'size-5' : 'size-12'}`} />
      </div>
    );
  }
  return (
    <img
      src={game.cover}
      alt={t('badges.coverAlt', { name: game.name })}
      loading="lazy"
      decoding="async"
      className={`bg-zinc-900 object-cover ${className}`}
    />
  );
}
