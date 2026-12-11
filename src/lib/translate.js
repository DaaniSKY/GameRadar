/**
 * Tradução automática da sinopse pelo endpoint público do Google Tradutor.
 * O idioma de origem é detectado (`sl=auto`): a IGDB costuma ter sinopses em
 * inglês, mas há jogos com o texto em chinês, japonês, coreano, etc.
 *
 * Cada par idioma+texto é pedido uma única vez por sessão: a promessa fica
 * num Map em memória.
 */
const cache = new Map();

const endpoint = (text, target) =>
  `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text)}`;

/**
 * Resposta: [[["trecho traduzido", "trecho original", ...], ...], null, "idioma detectado", ...].
 * O texto vem partido em frases; juntam-se todos os trechos.
 */
function parse(data) {
  const parts = Array.isArray(data?.[0]) ? data[0] : [];
  const text = parts.map((part) => (Array.isArray(part) ? (part[0] ?? '') : '')).join('');
  const source = typeof data?.[2] === 'string' ? data[2] : null;
  return { text, source };
}

/** Mesmo idioma base? ("pt" e "pt-BR", "zh-CN" e "zh" contam como iguais.) */
export const sameLanguage = (a, b) => Boolean(a && b) && a.split('-')[0].toLowerCase() === b.split('-')[0].toLowerCase();

/**
 * Traduz `text` para `target`. Resolve com { text, source }, onde `source` é o
 * idioma detectado (ex.: "en", "ja", "zh-CN").
 */
export function translateText(text, target) {
  const key = `${target}\u0000${text}`;
  if (!cache.has(key)) {
    const promise = fetch(endpoint(text, target))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const result = parse(data);
        if (!result.text) throw new Error('Resposta vazia');
        return result;
      });
    // Um erro não fica em cache: a próxima abertura do modal tenta de novo.
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return cache.get(key);
}
