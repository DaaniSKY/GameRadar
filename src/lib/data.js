/**
 * Carregamento dos dados em public/data, com cache em memória.
 *
 * Cada conjunto (ano ou TBA) é pedido uma única vez por sessão: a promessa fica
 * guardada no `cache`, por isso voltar a uma aba já visitada é instantâneo e
 * dois pedidos simultâneos do mesmo ano partilham o mesmo fetch. A aba "Todos"
 * reaproveita os anos que já estiverem em cache.
 */
import { enrichGame, mergeDatasets } from './games.js';

const BASE = import.meta.env.BASE_URL;

const range = (from, to) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => String(from + (to >= from ? i : -i)));

/** Anos futuros (aba "Próximos") e anos passados (menu "Arquivo", do mais recente para o mais antigo). */
export const UPCOMING_YEARS = range(2027, 2029);
export const ARCHIVE_YEARS = range(2026, 2015);

/**
 * Abas da interface, pela ordem em que aparecem.
 *  kind: 'all' (vários anos juntos, `years`) | 'year' | 'tba' | 'radar' (favoritos)
 *  `labelKey` é uma chave do i18n; os anos usam `label` diretamente.
 *  `archive: true` marca os anos passados, que ficam no menu "Arquivo".
 */
export const TABS = [
  { id: 'proximos', labelKey: 'tabs.upcoming', kind: 'all', years: UPCOMING_YEARS },
  ...UPCOMING_YEARS.map((y) => ({ id: y, label: y, kind: 'year' })),
  { id: 'tba', labelKey: 'tabs.tba', kind: 'tba' },
  ...ARCHIVE_YEARS.map((y) => ({ id: y, label: y, kind: 'year', archive: true })),
  { id: 'radar', labelKey: 'tabs.radar', kind: 'radar' },
];

export const DEFAULT_TAB = '2027';

/** Endereços antigos (?ano=todos) continuam a funcionar. */
const ALIASES = { todos: 'proximos' };

export const getTab = (id) => TABS.find((t) => t.id === (ALIASES[id] ?? id));

async function getJson(file) {
  const res = await fetch(`${BASE}${file}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} ao ler ${file}`);
  return res.json();
}

/** Lê o manifest; devolve null se ainda não existir (ex.: antes do primeiro `npm run fetch`). */
export function loadManifest() {
  return getJson('data/manifest.json').catch(() => null);
}

const cache = new Map();

function remember(key, factory) {
  if (!cache.has(key)) {
    const promise = factory();
    // Um erro não fica em cache: a próxima tentativa volta a pedir.
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return cache.get(key);
}

/** Carrega (ou devolve do cache) um ano ou o TBA, já com os campos derivados. */
export function loadDataset(id) {
  return remember(id, () =>
    getJson(`data/games-${id}.json`).then((data) => ({
      ...data,
      games: data.games.map(enrichGame),
    })),
  );
}

/**
 * Junta vários conjuntos (ex.: os anos de "Próximos"), deduplicando por id.
 * `updatedAt` é a atualização mais recente entre eles.
 */
export function loadAll(ids) {
  return remember(`todos:${ids.join(',')}`, async () => {
    const parts = await Promise.all(ids.map(loadDataset));
    const updatedAt = parts.map((p) => p.updatedAt).filter(Boolean).sort().at(-1) ?? null;
    return { dataset: 'todos', updatedAt, games: mergeDatasets(parts.map((p) => p.games)) };
  });
}
