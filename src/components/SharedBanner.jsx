import { useI18n } from '../i18n/index.jsx';
import { CloseIcon, DownloadIcon, StarIcon } from './Icons.jsx';

/**
 * Banner mostrado quando a página abre com ?radar=1,2,3 (radar de um amigo).
 * `status`: 'idle' | 'loading' | 'ready' | 'error'; `message` é o resultado da última ação.
 */
export default function SharedBanner({ count, status, viewing, done, message, onView, onBack, onImport, onDismiss }) {
  const { t, num } = useI18n();
  const busy = status === 'loading';

  return (
    <div className="relative mb-6 flex flex-col gap-3 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-400/[0.12] via-zinc-900/90 to-zinc-900/90 p-4 pr-12 shadow-[0_10px_40px_-20px_rgb(245_158_11/0.6)] sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/40">
          <StarIcon filled className="size-4" />
        </span>
        <div className="text-sm">
          <p className="font-semibold text-white">{t('shared.banner', { n: num(count) })}</p>
          {(message || busy) && (
            <p className="text-xs text-zinc-400" aria-live="polite">{busy ? t('shared.loading') : message}</p>
          )}
        </div>
      </div>

      {!done && (
      <div className="flex flex-wrap gap-2 sm:ml-auto">
        <button
          type="button"
          onClick={viewing ? onBack : onView}
          disabled={busy}
          className="h-9 rounded-lg bg-white/[0.06] px-3.5 text-sm font-medium text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/10 disabled:opacity-50"
        >
          {viewing ? t('shared.back') : t('shared.view')}
        </button>
        <button
          type="button"
          onClick={onImport}
          disabled={busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-3.5 text-sm font-bold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
        >
          <DownloadIcon className="size-3.5" />
          {t('shared.import')}
        </button>
      </div>
      )}

      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('shared.dismiss')}
        title={t('shared.dismiss')}
        className="absolute top-3 right-3 flex size-7 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
      >
        <CloseIcon className="size-3.5" />
      </button>
    </div>
  );
}
