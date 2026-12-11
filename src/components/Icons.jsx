/** Ícones SVG inline (sem dependências). Herdam a cor via `currentColor`. */

export const StarIcon = ({ filled = false, className = 'size-4' }) => (
  <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
    <path
      d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.6L10 14.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const FlameIcon = ({ className = 'size-3' }) => (
  <svg viewBox="0 0 16 16" className={`fill-current ${className}`} aria-hidden="true">
    <path d="M8.5 1c.3 2.2-.6 3.5-1.6 4.7C5.8 7 4.5 8.4 4.5 10.6A3.6 3.6 0 0 0 8 14.5a3.7 3.7 0 0 0 3.5-3.8c0-1.4-.6-2.4-1.2-3.2-.2 1-.7 1.7-1.4 2 .4-2.6-.3-5.9-.4-8.5Z" />
  </svg>
);

export const CloseIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-current ${className}`} aria-hidden="true">
    <path d="m4.1 3 3.9 3.9L11.9 3 13 4.1 9.1 8l3.9 3.9-1.1 1.1L8 9.1 4.1 13 3 11.9 6.9 8 3 4.1z" />
  </svg>
);

export const PlayIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-current ${className}`} aria-hidden="true">
    <path d="M5 3.5v9l8-4.5z" />
  </svg>
);

export const ExternalIcon = ({ className = 'size-3.5' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.6" aria-hidden="true">
    <path d="M9 3h4v4M13 3 7 9M11 9.5V13H3V5h3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronIcon = ({ direction = 'right', className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="2" aria-hidden="true">
    <path d={direction === 'right' ? 'm6 3 5 5-5 5' : 'm10 3-5 5 5 5'} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SearchIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-current ${className}`} aria-hidden="true">
    <path d="M6.5 1a5.5 5.5 0 0 1 4.4 8.8l3.6 3.7-1 1-3.7-3.6A5.5 5.5 0 1 1 6.5 1Zm0 1.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
  </svg>
);

export const GridIcon = ({ className = 'size-3.5' }) => (
  <svg viewBox="0 0 16 16" className={`fill-current ${className}`} aria-hidden="true">
    <path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z" />
  </svg>
);

export const ListIcon = ({ className = 'size-3.5' }) => (
  <svg viewBox="0 0 16 16" className={`fill-current ${className}`} aria-hidden="true">
    <path d="M1 2h14v2H1zM1 7h14v2H1zM1 12h14v2H1z" />
  </svg>
);

export const ShareIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.6" aria-hidden="true">
    <circle cx="12" cy="3.5" r="2" />
    <circle cx="4" cy="8" r="2" />
    <circle cx="12" cy="12.5" r="2" />
    <path d="m5.8 7 4.4-2.5M5.8 9l4.4 2.5" />
  </svg>
);

export const CalendarIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.6" aria-hidden="true">
    <rect x="2" y="3" width="12" height="11" rx="2" />
    <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" strokeLinecap="round" />
  </svg>
);

export const DownloadIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.6" aria-hidden="true">
    <path d="M8 2v8m0 0-3-3m3 3 3-3M3 13.5h10" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const TranslateIcon = ({ className = 'size-3.5' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.5" aria-hidden="true">
    <path d="M2 3.5h7M5.5 2v1.5M4 3.5c.5 2.5 2 4.5 4.5 5.5M7 3.5C6.5 6 5 8 2.5 9.5M9 14l2.5-6 2.5 6M9.8 12.2h3.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GlobeIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.5" aria-hidden="true">
    <circle cx="8" cy="8" r="6.2" />
    <path d="M1.8 8h12.4M8 1.8c1.8 1.7 2.7 3.8 2.7 6.2S9.8 12.5 8 14.2C6.2 12.5 5.3 10.4 5.3 8S6.2 3.5 8 1.8Z" />
  </svg>
);

/**
 * Pictogramas simples por loja (não são os logótipos oficiais), coloridos
 * pela cor associada a cada plataforma.
 */
export function StoreIcon({ store, className = 'size-4' }) {
  switch (store) {
    case 'steam':
      return (
        <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.5" aria-hidden="true">
          <circle cx="10.5" cy="5.5" r="3" />
          <circle cx="10.5" cy="5.5" r="1" className="fill-current" />
          <circle cx="4.5" cy="11.5" r="2" />
          <path d="m8.3 7.6-2.4 2.5" strokeLinecap="round" />
        </svg>
      );
    case 'playstation':
      // Os quatro símbolos dos botões de um comando.
      return (
        <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.4" aria-hidden="true">
          <path d="m8 1.8 2 3.2H6Z" strokeLinejoin="round" />
          <circle cx="12.4" cy="8" r="1.7" />
          <path d="m2.4 6.6 2.8 2.8m0-2.8L2.4 9.4" strokeLinecap="round" />
          <rect x="6.4" y="11" width="3.2" height="3.2" rx=".4" />
        </svg>
      );
    case 'xbox':
      return (
        <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="6.2" />
          <path d="m5.2 5.2 5.6 5.6m0-5.6-5.6 5.6" strokeLinecap="round" />
        </svg>
      );
    case 'nintendo':
      // Dois comandos lado a lado.
      return (
        <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.4" aria-hidden="true">
          <path d="M7.3 2H4.8A2.8 2.8 0 0 0 2 4.8v6.4A2.8 2.8 0 0 0 4.8 14h2.5ZM8.7 2h2.5A2.8 2.8 0 0 1 14 4.8v6.4a2.8 2.8 0 0 1-2.8 2.8H8.7Z" strokeLinejoin="round" />
          <circle cx="4.9" cy="5.4" r=".9" className="fill-current" />
          <circle cx="11.1" cy="9.8" r=".9" className="fill-current" />
        </svg>
      );
    case 'official':
      return <GlobeIcon className={className} />;
    default:
      // Saco de compras genérico (Epic, GOG, itch, App Store, Google Play).
      return (
        <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="1.5" aria-hidden="true">
          <path d="M3 5h10l-.8 8.2a1 1 0 0 1-1 .8H4.8a1 1 0 0 1-1-.8Z" strokeLinejoin="round" />
          <path d="M5.8 5V4a2.2 2.2 0 0 1 4.4 0v1" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Marca GameRadar: radar minimalista (círculos concêntricos, feixe de varredura
 * e um alvo) desenhado em `currentColor` para ir sobre o badge dourado.
 */
export const RadarLogoIcon = ({ className = 'size-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="radar-sweep" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="currentColor" stopOpacity="0" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0.45" />
      </linearGradient>
    </defs>
    <g fill="none" stroke="currentColor" strokeWidth="1.3">
      <circle cx="12" cy="12" r="9.5" strokeOpacity="0.35" />
      <circle cx="12" cy="12" r="5.75" strokeOpacity="0.6" />
    </g>
    <path d="M12 12V2.5a9.5 9.5 0 0 1 9.13 6.88Z" fill="url(#radar-sweep)" />
    <path d="m12 12 7.6-5.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    <circle cx="16.4" cy="8.1" r="2" fill="currentColor" />
  </svg>
);

export const CheckIcon = ({ className = 'size-4' }) => (
  <svg viewBox="0 0 16 16" className={`fill-none stroke-current ${className}`} strokeWidth="2.2" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
