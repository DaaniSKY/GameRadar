#!/usr/bin/env node
/**
 * scripts/fetch-games.js
 *
 * Coleta os jogos de um ou mais anos (ou os jogos sem data) na IGDB (API v4),
 * deduplica por jogo e grava em `public/data/`:
 *
 *   games-{ano}.json   um ficheiro por ano
 *   games-tba.json     jogos ainda sem data de lançamento
 *   manifest.json      lista dos conjuntos disponíveis, com total e updatedAt
 *
 * Uso:
 *   node scripts/fetch-games.js            # 2027 (padrão)
 *   node scripts/fetch-games.js 2028       # um ano qualquer (AAAA)
 *   node scripts/fetch-games.js tba        # só os jogos sem data
 *   node scripts/fetch-games.js all        # 2015 a 2029 e TBA
 *   node scripts/fetch-games.js upcoming   # 2027, 2028, 2029 e TBA
 *   node scripts/fetch-games.js archive    # 2015 a 2026 (anos passados)
 *   node scripts/fetch-games.js manifest   # só regenera o manifest a partir dos ficheiros
 *
 * Credenciais: TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET (via .env, ver .env.example).
 * O .env só é carregado quando há algo para buscar na API; o modo `manifest`
 * não precisa de credenciais.
 *
 * Requer Node.js 18+ (usa o `fetch` nativo).
 */

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------------------

const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const IGDB_URL = 'https://api.igdb.com/v4';

/** Anos incluídos em `all`: 2015 a 2029. */
const FIRST_YEAR = 2015;
const LAST_YEAR = 2029;
/** Até este ano (inclusive) os anos contam como "arquivo" (já passados). */
const LAST_ARCHIVE_YEAR = 2026;
const yearsBetween = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
const ALL_YEARS = yearsBetween(FIRST_YEAR, LAST_YEAR);
const ARCHIVE_YEARS = yearsBetween(FIRST_YEAR, LAST_ARCHIVE_YEAR);
const UPCOMING_YEARS = yearsBetween(LAST_ARCHIVE_YEAR + 1, LAST_YEAR);
const DEFAULT_TARGET = '2027';
const TBA_ID = 'tba';

/** Tamanho máximo de página permitido pela IGDB. */
const PAGE_SIZE = 500;

/** A IGDB permite 4 req/s; ~300ms entre chamadas mantém uma margem de segurança. */
const REQUEST_DELAY_MS = 300;

/** Tentativas extras quando a IGDB responde 429 (Too Many Requests) ou 5xx. */
const MAX_RETRIES = 3;

const COVER_URL_TEMPLATE = 'https://images.igdb.com/igdb/image/upload/t_cover_big/{image_id}.jpg';
/** Banner do modal: primeiro screenshot em 1280x720. */
const BACKDROP_URL_TEMPLATE = 'https://images.igdb.com/igdb/image/upload/t_screenshot_huge/{image_id}.jpg';

/**
 * Classificação dos `websites.url` pelo domínio (o domínio ou qualquer
 * subdomínio dele). Fica só o primeiro link de cada tipo.
 */
const STORE_DOMAINS = {
  steam: ['store.steampowered.com'],
  playstation: ['store.playstation.com', 'playstation.com'],
  xbox: ['xbox.com', 'microsoft.com'],
  epic: ['epicgames.com'],
  gog: ['gog.com'],
  itch: ['itch.io'],
  appstore: ['apps.apple.com'],
  googleplay: ['play.google.com'],
};

/** A Nintendo usa um domínio por país (nintendo.com, nintendo.co.uk, nintendo.de…). */
const NINTENDO_RE = /(^|\.)nintendo\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/;

/**
 * Domínios que não são lojas nem site oficial (redes sociais, wikis, streaming).
 * O primeiro URL que não for loja nem estiver aqui conta como "Site Oficial".
 */
const NOT_OFFICIAL_DOMAINS = [
  'twitter.com', 'x.com', 'facebook.com', 'instagram.com', 'youtube.com', 'youtu.be',
  'twitch.tv', 'discord.gg', 'discord.com', 'reddit.com', 'wikipedia.org', 'fandom.com',
  'wikia.com', 'tiktok.com', 'bsky.app', 'threads.net', 'linkedin.com', 'vk.com',
  'weibo.com', 'bilibili.com', 'patreon.com', 'kickstarter.com', 'indiegogo.com',
  'steamcommunity.com', 'steampowered.com', 'github.com', 't.me', 'igdb.com',
];

const matchesDomain = (host, domain) => host === domain || host.endsWith(`.${domain}`);

function storeOf(host) {
  if (NINTENDO_RE.test(host)) return 'nintendo';
  return Object.entries(STORE_DOMAINS).find(([, domains]) => domains.some((d) => matchesDomain(host, d)))?.[0] ?? null;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'public', 'data');
const MANIFEST_FILE = path.join(DATA_DIR, 'manifest.json');

/** Ficheiros de dados reconhecidos pelo manifest: games-AAAA.json e games-tba.json. */
const DATASET_FILE_RE = /^games-(\d{4}|tba)\.json$/;

/**
 * Campos pedidos no endpoint /release_dates (um registo por plataforma/região).
 *
 * `category` foi marcado como obsoleto pela IGDB em favor de `date_format`
 * (mesmos valores numéricos); os dois são pedidos e usa-se o que vier preenchido.
 */
const RELEASE_DATE_FIELDS = [
  'game.name',
  'game.slug',
  'game.summary',
  'game.hypes',
  'game.total_rating',
  'game.total_rating_count',
  'game.cover.image_id',
  'game.genres.name',
  'game.videos.video_id',
  'game.videos.name',
  'game.screenshots.image_id',
  'game.websites.url',
  'platform.name',
  'date',
  'human',
  'category',
  'date_format',
].join(', ');

/** Campos pedidos no endpoint /games para os jogos sem data. */
const TBA_GAME_FIELDS = [
  'name',
  'slug',
  'summary',
  'hypes',
  'total_rating',
  'total_rating_count',
  'cover.image_id',
  'genres.name',
  'platforms.name',
  'videos.video_id',
  'videos.name',
  'screenshots.image_id',
  'websites.url',
].join(', ');

/**
 * Jogos sem data: nenhuma release date com data definida (`first_release_date`
 * fica null quando todas as `release_dates.date` são null ou quando o jogo não
 * tem release dates) e com `hypes > 0`, para deixar de fora milhares de
 * registos abandonados. Jogos já lançados têm `first_release_date` preenchido
 * e por isso não entram.
 */
const TBA_WHERE = 'first_release_date = null & hypes > 0';

/**
 * Nos anos passados há dezenas de milhares de registos sem interesse (jogos
 * mobile abandonados, duplicados, etc.). Ficam só os que alguém avaliou,
 * aguardou ou segue na IGDB.
 */
const RELEVANCE_WHERE = '(game.total_rating_count > 0 | game.hypes > 0 | game.follows > 0)';
/** `follows` está obsoleto na IGDB; se a API o rejeitar, usa-se este filtro. */
const RELEVANCE_WHERE_NO_FOLLOWS = '(game.total_rating_count > 0 | game.hypes > 0)';

/**
 * Precisão de cada `category`/`date_format` da IGDB (quanto menor, mais precisa).
 *   0 = YYYYMMMMDD (dia exato)  1 = YYYYMMMM (mês)  2 = YYYY (ano)
 *   3..6 = YYYYQ1..Q4 (trimestre) 7 = TBD
 * Trimestre é mais preciso que ano, então recebe rank menor que 2.
 */
const PRECISION_RANK = { 0: 0, 1: 1, 3: 2, 4: 2, 5: 2, 6: 2, 2: 3, 7: 4 };

/** Rótulo legível da precisão, usado pelo frontend. */
const PRECISION_LABEL = {
  0: 'day',
  1: 'month',
  2: 'year',
  3: 'quarter',
  4: 'quarter',
  5: 'quarter',
  6: 'quarter',
  7: 'tbd',
};

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente ${name} não definida. Veja o .env.example.`);
  }
  return value;
}

const precisionOf = (category) => PRECISION_RANK[category] ?? Number.MAX_SAFE_INTEGER;

const coverUrl = (imageId) => (imageId ? COVER_URL_TEMPLATE.replace('{image_id}', imageId) : null);

const backdropUrl = (screenshots) => {
  const id = (screenshots ?? []).find((s) => s?.image_id)?.image_id;
  return id ? BACKDROP_URL_TEMPLATE.replace('{image_id}', id) : null;
};

/**
 * Prioridade do vídeo pelo nome (menor = melhor):
 *   0 "official trailer"  1 "trailer"  2 "announcement"/"teaser"  3 qualquer outro.
 */
function videoPriority(name) {
  const n = (name ?? '').toLowerCase();
  if (n.includes('official trailer')) return 0;
  if (n.includes('trailer')) return 1;
  if (n.includes('announcement') || n.includes('teaser')) return 2;
  return 3;
}

/**
 * Escolhe o trailer: o vídeo com melhor prioridade pelo nome; em empate,
 * mantém a ordem da IGDB (sem palavras-chave, fica o primeiro vídeo).
 */
function pickTrailerId(videos) {
  let best = null;
  for (const v of videos ?? []) {
    if (!v?.video_id) continue;
    const priority = videoPriority(v.name);
    if (!best || priority < best.priority) best = { id: v.video_id, priority };
    if (priority === 0) break;
  }
  return best?.id ?? null;
}

/**
 * Converte a lista `websites` da IGDB em { steam, playstation, xbox, nintendo,
 * epic, gog, itch, appstore, googleplay, official } (só as chaves encontradas).
 */
function classifyLinks(websites) {
  const links = {};
  for (const site of websites ?? []) {
    let host;
    try {
      host = new URL(site.url).hostname.toLowerCase();
    } catch {
      continue;
    }
    const store = storeOf(host);
    if (store) {
      links[store] ??= site.url;
    } else if (!NOT_OFFICIAL_DOMAINS.some((d) => matchesDomain(host, d))) {
      links.official ??= site.url;
    }
  }
  return links;
}

const uniqueNames = (items) => [...new Set((items ?? []).map((i) => i?.name).filter(Boolean))];

const datasetFile = (id) => path.join(DATA_DIR, `games-${id}.json`);

/**
 * Intervalo Unix (segundos, UTC) de 01/01/{ano} 00:00:00 a 31/12/{ano} 23:59:59.
 * Ex.: 2027 → { start: 1798761600, end: 1830297599 }
 */
function yearRange(year) {
  const y = Number(year);
  return {
    start: Date.UTC(y, 0, 1) / 1000,
    end: Date.UTC(y + 1, 0, 1) / 1000 - 1,
  };
}

/**
 * Converte o argumento da CLI na lista de conjuntos a buscar.
 * `manifest` devolve uma lista vazia: só regenera o manifest.
 */
function parseTargets(arg = DEFAULT_TARGET) {
  const value = String(arg).trim().toLowerCase();
  if (value === 'all') return [...ALL_YEARS, TBA_ID];
  if (value === 'upcoming') return [...UPCOMING_YEARS, TBA_ID];
  if (value === 'archive') return [...ARCHIVE_YEARS];
  if (value === TBA_ID) return [TBA_ID];
  if (value === 'manifest') return [];
  if (/^\d{4}$/.test(value)) return [value];
  throw new Error(`Argumento inválido "${arg}". Use um ano (ex.: 2028), "tba", "all", "upcoming", "archive" ou "manifest".`);
}

// ---------------------------------------------------------------------------
// 1. Autenticação na Twitch
// ---------------------------------------------------------------------------

/** Obtém um app access token via OAuth client_credentials. */
async function getAccessToken(clientId, clientSecret) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'client_credentials',
  });

  const res = await fetch(TWITCH_TOKEN_URL, { method: 'POST', body });
  if (!res.ok) {
    throw new Error(`Falha na autenticação Twitch (${res.status}): ${await res.text()}`);
  }

  const data = await res.json();
  if (!data.access_token) throw new Error('Resposta da Twitch sem access_token.');
  return data.access_token;
}

// ---------------------------------------------------------------------------
// 2. Consulta à IGDB
// ---------------------------------------------------------------------------

/** POST com uma query Apicalypse, com retry para 429/5xx. */
async function igdbRequest(endpoint, query, { clientId, accessToken }) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${IGDB_URL}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Client-ID': clientId,
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        'Content-Type': 'text/plain',
      },
      body: query,
    });

    if (res.ok) return res.json();

    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < MAX_RETRIES) {
      const wait = REQUEST_DELAY_MS * 2 ** (attempt + 1);
      console.warn(`  IGDB respondeu ${res.status}; nova tentativa em ${wait}ms...`);
      await sleep(wait);
      continue;
    }

    throw new Error(`Erro na IGDB /${endpoint} (${res.status}): ${await res.text()}`);
  }
}

/**
 * Busca todas as páginas de um endpoint (limit 500, offset crescente) até vir
 * uma página com menos de 500 itens. `sort id asc` mantém a paginação estável.
 */
async function fetchAllPages(endpoint, { fields, where }, auth) {
  const all = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const query = [
      `fields ${fields};`,
      `where ${where};`,
      'sort id asc;',
      `limit ${PAGE_SIZE};`,
      `offset ${offset};`,
    ].join('\n');

    const page = await igdbRequest(endpoint, query, auth);
    all.push(...page);
    console.log(`  offset ${offset}: ${page.length} registos (total ${all.length})`);

    if (page.length < PAGE_SIZE) break;
    await sleep(REQUEST_DELAY_MS);
  }

  return all;
}

// ---------------------------------------------------------------------------
// 3a. Jogos de um ano (endpoint /release_dates)
// ---------------------------------------------------------------------------

/**
 * Decide se a release date `candidate` é melhor que a `current`:
 * a mais precisa vence (dia > mês > trimestre > ano > TBD); em empate, a mais antiga.
 */
function isBetterRelease(candidate, current) {
  if (!current) return true;
  const pc = precisionOf(candidate.category);
  const pd = precisionOf(current.category);
  if (pc !== pd) return pc < pd;
  return candidate.timestamp < current.timestamp;
}

/** Agrupa as release dates (uma por plataforma/região) por game.id. */
function groupByGame(releaseDates, { start, end }) {
  const byId = new Map();

  for (const rd of releaseDates) {
    const game = rd.game;
    if (!game || typeof game !== 'object' || !game.id) continue;
    if (typeof rd.date !== 'number' || rd.date < start || rd.date > end) continue;

    let entry = byId.get(game.id);
    if (!entry) {
      entry = { game, platforms: new Set(), release: null };
      byId.set(game.id, entry);
    }

    if (rd.platform?.name) entry.platforms.add(rd.platform.name);

    const release = {
      timestamp: rd.date,
      human: rd.human ?? null,
      category: rd.date_format ?? rd.category ?? null,
    };
    if (isBetterRelease(release, entry.release)) entry.release = release;
  }

  return [...byId.values()].map(({ game, platforms, release }) =>
    toGame(game, [...platforms], {
      ...release,
      precision: PRECISION_LABEL[release.category] ?? 'unknown',
    }),
  );
}

/** Formato final de um jogo, igual para os anos e para o TBA. */
function toGame(game, platforms, releaseDate) {
  return {
    id: game.id,
    name: game.name ?? null,
    slug: game.slug ?? null,
    summary: game.summary ?? null,
    hypes: game.hypes ?? 0,
    // Nota agregada da IGDB (crítica + utilizadores), 0–100.
    rating: typeof game.total_rating === 'number' ? Math.round(game.total_rating) : null,
    ratingCount: game.total_rating_count ?? 0,
    cover: coverUrl(game.cover?.image_id),
    genres: uniqueNames(game.genres),
    platforms: [...new Set(platforms)].sort((a, b) => a.localeCompare(b)),
    releaseDate,
    trailerId: pickTrailerId(game.videos),
    backdrop: backdropUrl(game.screenshots),
    links: classifyLinks(game.websites),
  };
}

/** Ordena por timestamp crescente e, em empate, por hypes decrescente. */
const byDateThenHypes = (a, b) =>
  a.releaseDate.timestamp - b.releaseDate.timestamp || b.hypes - a.hypes;

async function fetchYear(year, auth) {
  const range = yearRange(year);
  console.log(`\n[${year}] release dates de ${new Date(range.start * 1000).toISOString()} a ${new Date(range.end * 1000).toISOString()}`);

  const baseWhere = `date >= ${range.start} & date <= ${range.end} & game != null`;
  const isArchive = Number(year) <= LAST_ARCHIVE_YEAR;
  const query = (relevance) => fetchAllPages(
    'release_dates',
    { fields: RELEASE_DATE_FIELDS, where: relevance ? `${baseWhere} & ${relevance}` : baseWhere },
    auth,
  );

  let releaseDates;
  if (!isArchive) {
    releaseDates = await query(null);
  } else {
    console.log(`  (ano passado: só jogos com avaliações, hypes ou seguidores)`);
    try {
      releaseDates = await query(RELEVANCE_WHERE);
    } catch (err) {
      if (!/\(400\)/.test(err.message)) throw err;
      console.warn('  A IGDB recusou o filtro com `follows`; a repetir sem ele...');
      releaseDates = await query(RELEVANCE_WHERE_NO_FOLLOWS);
    }
  }

  const games = groupByGame(releaseDates, range).sort(byDateThenHypes);
  return { games, processed: releaseDates.length };
}

// ---------------------------------------------------------------------------
// 3b. Jogos sem data (endpoint /games)
// ---------------------------------------------------------------------------

const TBA_RELEASE = { timestamp: null, human: 'TBA', category: 7, precision: 'tbd' };

async function fetchTba(auth) {
  console.log(`\n[TBA] jogos sem data com hypes > 0`);

  const raw = await fetchAllPages('games', { fields: TBA_GAME_FIELDS, where: TBA_WHERE }, auth);

  const games = raw
    .map((g) => toGame(g, uniqueNames(g.platforms), { ...TBA_RELEASE }))
    .sort((a, b) => b.hypes - a.hypes || (a.name ?? '').localeCompare(b.name ?? ''));

  return { games, processed: raw.length };
}

// ---------------------------------------------------------------------------
// 4. Saída
// ---------------------------------------------------------------------------

async function saveDataset(id, games) {
  const payload = {
    dataset: id,
    year: id === TBA_ID ? null : Number(id),
    updatedAt: new Date().toISOString(),
    total: games.length,
    games,
  };
  await mkdir(DATA_DIR, { recursive: true });
  // JSON compacto: os ficheiros de dados são para o browser, não para leitura
  // humana (o de 2026 passa dos 20 MB com indentação).
  await writeFile(datasetFile(id), `${JSON.stringify(payload)}\n`, 'utf8');
}

/**
 * Regenera o manifest a partir dos ficheiros existentes em public/data, para
 * que reflita sempre o que está publicado (mesmo após buscar um único ano).
 */
async function writeManifest() {
  await mkdir(DATA_DIR, { recursive: true });
  const files = (await readdir(DATA_DIR)).filter((f) => DATASET_FILE_RE.test(f));

  const datasets = [];
  for (const file of files) {
    const id = file.match(DATASET_FILE_RE)[1];
    try {
      const data = JSON.parse(await readFile(path.join(DATA_DIR, file), 'utf8'));
      datasets.push({
        id,
        label: id === TBA_ID ? 'TBA' : id,
        file: `data/${file}`,
        total: Array.isArray(data.games) ? data.games.length : (data.total ?? 0),
        updatedAt: data.updatedAt ?? null,
      });
    } catch (err) {
      console.warn(`  Ignorado ${file}: ${err.message}`);
    }
  }

  // Anos em ordem crescente, TBA no fim.
  datasets.sort((a, b) => {
    if (a.id === TBA_ID) return 1;
    if (b.id === TBA_ID) return -1;
    return Number(a.id) - Number(b.id);
  });

  const manifest = {
    updatedAt: new Date().toISOString(),
    default: datasets.some((d) => d.id === DEFAULT_TARGET) ? DEFAULT_TARGET : (datasets[0]?.id ?? null),
    datasets,
  };
  await writeFile(MANIFEST_FILE, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const targets = parseTargets(process.argv[2]);
  const failures = [];

  if (targets.length > 0) {
    // Só carrega o .env quando é preciso falar com a API.
    await import('dotenv/config');
    const clientId = requireEnv('TWITCH_CLIENT_ID');
    const clientSecret = requireEnv('TWITCH_CLIENT_SECRET');

    console.log('A autenticar na Twitch...');
    const auth = { clientId, accessToken: await getAccessToken(clientId, clientSecret) };

    for (const [i, id] of targets.entries()) {
      if (i > 0) await sleep(REQUEST_DELAY_MS);
      try {
        const { games, processed } = id === TBA_ID ? await fetchTba(auth) : await fetchYear(id, auth);
        await saveDataset(id, games);
        console.log(`  ✓ ${games.length} jogos únicos guardados em public/data/games-${id}.json (${processed} registos processados)`);
      } catch (err) {
        // Um conjunto com erro não impede os restantes.
        failures.push(id);
        console.error(`  ✗ ${id}: ${err.message}`);
      }
    }
  }

  const manifest = await writeManifest();
  console.log('\nManifest atualizado (public/data/manifest.json):');
  for (const d of manifest.datasets) console.log(`  ${d.label.padEnd(5)} ${String(d.total).padStart(6)} jogos`);

  if (failures.length) {
    console.error(`\nFalharam: ${failures.join(', ')}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`\nErro: ${err.message}`);
  process.exitCode = 1;
});
