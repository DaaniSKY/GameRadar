import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';
import { buildIcs, copyText, downloadFile, hasExactDate, shareUrl } from '../lib/share.js';
import { CalendarIcon, ShareIcon } from './Icons.jsx';

const button =
  'inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold ring-1 transition disabled:cursor-not-allowed disabled:opacity-40';

/** Ações da aba "Meu Radar": compartilhar por link e exportar um calendário .ics. */
export default function RadarToolbar({ games }) {
  const { t, num } = useI18n();
  const [notice, setNotice] = useState(null); // { text, tone, link? }

  useEffect(() => {
    if (!notice || notice.link) return undefined;
    const id = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(id);
  }, [notice]);

  const exact = games.filter(hasExactDate);

  const share = async () => {
    const link = shareUrl(games.map((g) => g.id));
    const ok = await copyText(link);
    setNotice(ok ? { text: t('radar.copied'), tone: 'ok' } : { text: t('radar.copyFailed'), tone: 'warn', link });
  };

  const exportIcs = () => {
    if (exact.length === 0) {
      setNotice({ text: t('radar.noExact'), tone: 'warn' });
      return;
    }
    const ics = buildIcs(exact, { calendar: t('radar.icsCalendar'), platforms: t('radar.icsPlatforms') });
    downloadFile(`${t('radar.icsFile')}.ics`, ics, 'text/calendar;charset=utf-8');
    setNotice({ text: t('radar.exported', { n: num(exact.length) }), tone: 'ok' });
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={share}
          className={`${button} bg-gradient-to-b from-amber-300 to-amber-500 text-zinc-950 ring-amber-300 shadow-[0_6px_24px_-8px_rgb(245_158_11/0.6)] hover:brightness-110`}
        >
          <ShareIcon />
          {t('radar.share')}
        </button>
        <button
          type="button"
          onClick={exportIcs}
          title={exact.length === 0 ? t('radar.noExact') : undefined}
          className={`${button} bg-white/[0.04] text-zinc-100 ring-white/10 hover:bg-white/[0.08]`}
        >
          <CalendarIcon />
          {t('radar.exportIcs')}
          <span className="rounded-full bg-white/10 px-1.5 text-[11px] text-zinc-300 tabular-nums">{num(exact.length)}</span>
        </button>
      </div>

      <div className="min-w-0 text-xs sm:ml-auto sm:text-right" aria-live="polite">
        {notice ? (
          <div className={notice.tone === 'ok' ? 'text-emerald-300' : 'text-amber-300'}>
            {notice.text}
            {notice.link && (
              <input
                readOnly
                value={notice.link}
                onFocus={(e) => e.target.select()}
                className="mt-1 block w-full rounded-md bg-zinc-950 px-2 py-1 text-zinc-300 ring-1 ring-white/10 sm:w-80"
              />
            )}
          </div>
        ) : (
          <span className="text-zinc-500">{t('radar.saved')}</span>
        )}
      </div>
    </div>
  );
}
