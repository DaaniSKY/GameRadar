/**
 * Funções puras para preparar, filtrar, ordenar e agrupar os jogos vindos de
 * public/data/games-*.json. Funcionam com um ano só ou com vários anos juntos
 * (abas "Todos" e "Meu Radar").
 */


/** Nomes curtos para os badges (o nome completo aparece no modal). */
const PLATFORM_SHORT = {
  'PC (Microsoft Windows)': 'PC',
  'PlayStation 5': 'PS5',
  'PlayStation 4': 'PS4',
  'PlayStation VR2': 'PS VR2',
  'Xbox Series X|S': 'Xbox Series',
  'Xbox One': 'Xbox One',
  'Nintendo Switch 2': 'Switch 2',
  'Nintendo Switch': 'Switch',
  'Meta Quest 3': 'Quest 3',
  'Meta Quest 2': 'Quest 2',
  'Google Stadia': 'Stadia',
  'Web browser': 'Web',
};

export const shortPlatform = (name) => PLATFORM_SHORT[name] ?? name;

/** Família da plataforma, usada para colorir os badges. */
export function platformFamily(name) {
  if (/playstation/i.test(name)) return 'playstation';
  if (/xbox/i.test(name)) return 'xbox';
  if (/nintendo|switch|wii/i.test(name)) return 'nintendo';
  return 'neutral';
}

/** Remove acentos e passa para minúsculas, para a pesquisa. */
export const normalize = (text) =>
  (text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/*
 * Secções no modo "Data de lançamento". O rank combina o ano e um "slot":
 *   rank = ano * 20 + slot
 *   slot 0–11  meses (dia exato ou só o mês)
 *   slot 12–15 Q1–Q4
 *   slot 16    apenas o ano
 * Jogos sem data recebem TBD_RANK e ficam no fim.
 */
const SLOTS_PER_YEAR = 20;
const TBD_RANK = Number.MAX_SAFE_INTEGER;

/** Precisão (quanto menor, mais precisa), usada também para deduplicar anos. */
const PRECISION_ORDER = { day: 0, month: 1, quarter: 2, year: 3, tbd: 4, unknown: 5 };

function sectionRank(game) {
  const { category, timestamp } = game.releaseDate;
  if (timestamp == null || category === 7) return TBD_RANK;
  const d = new Date(timestamp * 1000);
  const base = d.getUTCFullYear() * SLOTS_PER_YEAR;
  if (category === 0 || category === 1) return base + d.getUTCMonth();
  if (category >= 3 && category <= 6) return base + 12 + (category - 3);
  return base + 16;
}

function periodOf(game) {
  switch (game.releaseDate.precision) {
    case 'day': return 'exact';
    case 'month': return 'month';
    case 'quarter': return 'window';
    default: return 'tba';
  }
}

/**
 * 1 de janeiro com dia exato, sem hypes e sem capa: costuma ser uma data
 * provisória da IGDB, não uma data confirmada.
 */
function isPlaceholderDate(game) {
  const { precision, timestamp } = game.releaseDate;
  if (precision !== 'day' || timestamp == null || game.hypes > 0 || game.cover) return false;
  const d = new Date(timestamp * 1000);
  return d.getUTCMonth() === 0 && d.getUTCDate() === 1;
}

/** Acrescenta campos derivados (prefixo `_`) usados pela interface. */
export function enrichGame(game) {
  const rank = sectionRank(game);
  const slot = rank === TBD_RANK ? null : rank % SLOTS_PER_YEAR;
  const placeholder = isPlaceholderDate(game);
  const period = periodOf(game);
  return {
    ...game,
    _search: normalize(game.name),
    _period: period,
    _rank: rank,
    _month: slot !== null && slot < 12 ? slot : null,
    _placeholder: placeholder,
    // Dia do mês (1–31) das datas exatas, para ordenar dentro do mês.
    _day: period === 'exact' ? new Date(game.releaseDate.timestamp * 1000).getUTCDate() : null,
    // Grupo dentro de um mês: 0 data exata confirmada → 1 data provisória → 2 só o mês.
    _sub: placeholder ? 1 : period === 'month' ? 2 : 0,
  };
}

/** Remove os campos derivados (para guardar no localStorage). */
export function stripDerived(game) {
  return Object.fromEntries(Object.entries(game).filter(([k]) => !k.startsWith('_')));
}

/**
 * Junta vários conjuntos (anos + TBA) num só, deduplicando por `id`.
 * Fica a data mais relevante: a mais precisa e, em empate, a mais antiga;
 * as plataformas dos dois registos são somadas.
 */
export function mergeDatasets(lists) {
  const byId = new Map();
  for (const list of lists) {
    for (const game of list) {
      const current = byId.get(game.id);
      if (!current) {
        byId.set(game.id, game);
        continue;
      }
      const better = isMoreRelevant(game, current) ? game : current;
      const platforms = [...new Set([...current.platforms, ...game.platforms])].sort((a, b) => a.localeCompare(b));
      byId.set(game.id, { ...better, platforms });
    }
  }
  return [...byId.values()];
}

function isMoreRelevant(a, b) {
  const pa = PRECISION_ORDER[a.releaseDate.precision] ?? 9;
  const pb = PRECISION_ORDER[b.releaseDate.precision] ?? 9;
  if (pa !== pb) return pa < pb;
  return ts(a) < ts(b);
}

function countBy(games, field) {
  const counts = new Map();
  for (const g of games) {
    for (const p of g[field] ?? []) counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Lista de plataformas presentes, ordenada pela quantidade de jogos. */
export const countPlatforms = (games) => countBy(games, 'platforms');

/** Lista de gêneros presentes, ordenada pela quantidade de jogos. */
export const countGenres = (games) => countBy(games, 'genres');

/**
 * "Em destaque": jogos com hype na IGDB, ou com capa e uma data exata real
 * (não a data provisória de 1 de janeiro).
 */
export const isHighlighted = (g) =>
  g.hypes > 0 || g.rating != null || (Boolean(g.cover) && g.releaseDate.precision === 'day' && !g._placeholder);

export function filterGames(games, { query, platform, genre = 'all', period, month, featured }) {
  const q = normalize(query.trim());
  return games.filter((g) => {
    if (featured && !isHighlighted(g)) return false;
    if (q && !g._search.includes(q)) return false;
    if (platform !== 'all' && !g.platforms.includes(platform)) return false;
    if (genre !== 'all' && !g.genres.includes(genre)) return false;
    if (period !== 'all' && g._period !== period) return false;
    if (month !== 'all' && g._month !== Number(month)) return false;
    return true;
  });
}

const byHypes = (a, b) => b.hypes - a.hypes;

/** Timestamp para ordenação: jogos sem data (TBA) vão para o fim. */
const ts = (g) => g.releaseDate.timestamp ?? Number.MAX_SAFE_INTEGER;

/**
 * Ordem dentro de uma secção:
 *  1. datas exatas confirmadas, do dia 1 ao 31 (empate: mais hypes);
 *  2. datas provisórias (1 de janeiro sem hype nem capa);
 *  3. só o mês anunciado, por mais hypes.
 * Nas secções sem mês (trimestre, ano, TBA) fica a data e depois os hypes.
 */
function withinSection(a, b) {
  if (a._sub !== b._sub) return a._sub - b._sub;
  if (a._sub === 0 && a._day != null && b._day != null) return a._day - b._day || byHypes(a, b);
  if (a._sub === 2) return byHypes(a, b) || ts(a) - ts(b);
  return ts(a) - ts(b) || byHypes(a, b);
}

export function sortGames(games, sort) {
  const list = [...games];
  if (sort === 'hype') {
    return list.sort((a, b) => byHypes(a, b) || ts(a) - ts(b));
  }
  if (sort === 'rating') {
    // Sem nota vão para o fim; em empate, mais hypes.
    return list.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byHypes(a, b));
  }
  if (sort === 'az') {
    return list.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', undefined, { sensitivity: 'base', numeric: true }));
  }
  // Por data: secção (mês, trimestre…) e, dentro dela, a ordem de `withinSection`.
  return list.sort((a, b) => (a._rank > b._rank) - (a._rank < b._rank) || withinSection(a, b));
}

/** Os `count` jogos com mais hypes (só os que têm hypes > 0). */
export function topHyped(games, count = 6) {
  return games.filter((g) => g.hypes > 0).sort(byHypes).slice(0, count);
}

/** Mínimo de avaliações para uma nota contar nos "Mais Bem Avaliados". */
const MIN_RATINGS = 5;

/**
 * Destaques dos anos passados: maior nota primeiro (em empate, mais hypes).
 * Notas com poucas avaliações só entram se não houver jogos suficientes com
 * `MIN_RATINGS`; sem nenhuma nota, cai para os mais aguardados.
 */
export function topRated(games, count = 6) {
  const byRating = (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byHypes(a, b);
  const solid = games.filter((g) => g.rating != null && (g.ratingCount ?? 0) >= MIN_RATINGS);
  const pool = solid.length >= count ? solid : games.filter((g) => g.rating != null || g.hypes > 0);
  return [...pool].sort(byRating).slice(0, count);
}

/** Já lançado: tem data e ela já passou. Nestes jogos mostra-se a nota em vez da contagem regressiva. */
export const isReleased = (g, now = Date.now()) =>
  g.releaseDate.timestamp != null && g.releaseDate.precision !== 'tbd' && g.releaseDate.timestamp * 1000 <= now;

/**
 * Dados de uma secção: `slot` 0–11 mês, 12–15 trimestre, 16 só o ano,
 * null sem data. O título é montado na interface, no idioma escolhido.
 */
function sectionInfo(rank) {
  if (rank === TBD_RANK) return { year: null, slot: null, kind: 'window' };
  const slot = rank % SLOTS_PER_YEAR;
  return { year: Math.floor(rank / SLOTS_PER_YEAR), slot, kind: slot < 12 ? 'dated' : 'window' };
}

/**
 * Agrupa os jogos visíveis em secções. `allFiltered` serve para mostrar o total
 * de cada secção mesmo quando só parte dela já foi carregada.
 */
export function buildSections(visible, allFiltered, sort) {
  // Ordenações que não são por data: uma única secção corrida.
  if (sort !== 'date') {
    return [{ key: sort, sort, kind: 'flat', items: visible, total: allFiltered.length }];
  }

  const totals = new Map();
  for (const g of allFiltered) totals.set(g._rank, (totals.get(g._rank) ?? 0) + 1);

  const sections = [];
  for (const g of visible) {
    let current = sections[sections.length - 1];
    if (!current || current.rank !== g._rank) {
      current = { key: `r${g._rank}`, rank: g._rank, ...sectionInfo(g._rank), items: [], total: totals.get(g._rank) };
      sections.push(current);
    }
    current.items.push(g);
  }
  return sections;
}

const DAY_MS = 86_400_000;

/**
 * Contagem regressiva para jogos com dia exato. Devolve null quando a data
 * não é exata (trimestre, ano, TBA) ou é uma data provisória.
 */
export function countdown(game, now = Date.now()) {
  const { precision, timestamp } = game.releaseDate;
  if (precision !== 'day' || timestamp == null || game._placeholder) return null;
  const today = Math.floor(now / DAY_MS);
  const days = Math.floor((timestamp * 1000) / DAY_MS) - today;
  return { days };
}

export const igdbUrl = (slug) => `https://www.igdb.com/games/${slug}`;

export const youtubeTrailerUrl = (name) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} trailer`)}`;

export const youtubeEmbedUrl = (id, autoplay = false) =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0${autoplay ? '&autoplay=1' : ''}`;

export const youtubeThumbUrl = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;


/**
 * Ordem dos botões de loja no modal (chaves de `game.links`). `label` é o nome
 * da marca; o "Site oficial" é traduzido na interface.
 */
export const STORE_LINKS = [
  { key: 'steam', label: 'Steam' },
  { key: 'playstation', label: 'PlayStation Store' },
  { key: 'xbox', label: 'Xbox Store' },
  { key: 'nintendo', label: 'Nintendo eShop' },
  { key: 'epic', label: 'Epic Games' },
  { key: 'gog', label: 'GOG' },
  { key: 'itch', label: 'itch.io' },
  { key: 'appstore', label: 'App Store' },
  { key: 'googleplay', label: 'Google Play' },
  { key: 'official', label: null },
];
