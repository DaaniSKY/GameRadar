/**
 * Compartilhamento do "Meu Radar" sem login: um link com os ids (?radar=1,2,3)
 * e a exportação dos jogos com data exata para um calendário .ics.
 */

export const SHARE_PARAM = 'radar';

/** Ids lidos de ?radar= na URL atual (vazio se não houver). */
export function readSharedIds() {
  const raw = new URLSearchParams(window.location.search).get(SHARE_PARAM) ?? '';
  return [...new Set(raw.split(',').map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n > 0))];
}

/** Remove ?radar= da URL sem recarregar. */
export function clearSharedParam() {
  const url = new URL(window.location.href);
  url.searchParams.delete(SHARE_PARAM);
  window.history.replaceState(null, '', url);
}

export function shareUrl(ids) {
  // Montado à mão para as vírgulas ficarem legíveis (URLSearchParams usaria %2C).
  return `${window.location.origin}${window.location.pathname}?${SHARE_PARAM}=${ids.join(',')}`;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback para contextos sem a Clipboard API (ex.: http fora de localhost).
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    el.remove();
    return ok;
  }
}

// ---------------------------------------------------------------------------
// iCalendar (RFC 5545)
// ---------------------------------------------------------------------------

/** Jogos com dia exato real (exclui a data provisória de 1 de janeiro). */
export const hasExactDate = (g) => g.releaseDate.precision === 'day' && g.releaseDate.timestamp != null && !g._placeholder;

const escapeText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

const ymd = (date) =>
  `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}`;

const stamp = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Dobra linhas com mais de 75 octetos, como pede o RFC 5545. */
function fold(line) {
  const bytes = new TextEncoder();
  if (bytes.encode(line).length <= 75) return line;
  const out = [];
  let chunk = '';
  for (const ch of line) {
    if (bytes.encode(chunk + ch).length > (out.length ? 74 : 75)) {
      out.push(chunk);
      chunk = ch;
    } else {
      chunk += ch;
    }
  }
  out.push(chunk);
  return out.join('\r\n ');
}

/**
 * Gera o conteúdo .ics: um evento de dia inteiro por jogo com data exata.
 * `labels` = { calendar, platforms }.
 */
export function buildIcs(games, labels) {
  const now = stamp(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//games-calendar-2027//Meu Radar//PT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(labels.calendar)}`,
  ];
  for (const g of games) {
    const start = new Date(g.releaseDate.timestamp * 1000);
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 1));
    const url = g.slug ? `https://www.igdb.com/games/${g.slug}` : null;
    const description = [
      g.platforms.length ? `${labels.platforms}: ${g.platforms.join(', ')}` : null,
      url,
    ].filter(Boolean).join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:igdb-${g.id}@games-calendar-2027`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${ymd(start)}`,
      `DTEND;VALUE=DATE:${ymd(end)}`,
      `SUMMARY:${escapeText(`🎮 ${g.name}`)}`,
      ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
      ...(url ? [`URL:${url}`] : []),
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
