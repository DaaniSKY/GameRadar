import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import YearTabs from './components/YearTabs.jsx';
import Header from './components/Header.jsx';
import Filters from './components/Filters.jsx';
import MonthNav from './components/MonthNav.jsx';
import FeaturedHero from './components/FeaturedHero.jsx';
import GameSections from './components/GameSections.jsx';
import GameModal from './components/GameModal.jsx';
import RadarToolbar from './components/RadarToolbar.jsx';
import SharedBanner from './components/SharedBanner.jsx';
import BackToTop from './components/BackToTop.jsx';
import { StarIcon } from './components/Icons.jsx';
import { buildSections, countGenres, countPlatforms, filterGames, sortGames, topHyped, topRated } from './lib/games.js';
import { DEFAULT_TAB, getTab, loadAll, loadDataset, loadManifest } from './lib/data.js';
import { useRadar } from './lib/radar.js';
import { clearSharedParam, readSharedIds } from './lib/share.js';
import { useI18n } from './i18n/index.jsx';

/** Jogos mostrados por vez; "Carregar mais jogos" acrescenta outro bloco. */
/** Opções de "Mostrar" na visão Todos (jogos por mês); 'all' = sem limite. */
const PER_MONTH_OPTIONS = [30, 60, 120, 'all'];
const PER_MONTH_KEY = 'por-mes:v1';
const readPerMonth = () => {
  try {
    const v = localStorage.getItem(PER_MONTH_KEY);
    return v === 'all' ? 'all' : PER_MONTH_OPTIONS.includes(Number(v)) ? Number(v) : 60;
  } catch {
    return 60;
  }
};
/** Hero: 1 banner principal + 3 cards compactos. */
const FEATURED_COUNT = 10;
/** Largura do conteúdo (a mesma da grade); a barra de filtros repete-a por dentro. */
const CONTAINER = 'mx-auto max-w-[90rem] px-4 sm:px-6';

const DEFAULT_FILTERS = {
  query: '',
  platform: 'all',
  genre: 'all',
  period: 'all',
  month: 'all',
  // Desligado por padrão: o site abre sem nenhum filtro ativo.
  featured: false,
  sort: 'date',
  view: 'grid',
};

/** Aba virtual com os jogos de um radar compartilhado (?radar=...). */
const SHARED_TAB = { id: 'shared', kind: 'shared' };

/** A aba inicial vem de ?ano= (ou ?year=) na URL (ex.: ?ano=2028, ?ano=proximos, ?ano=radar), ou 2027. */
function initialTab() {
  const params = new URLSearchParams(window.location.search);
  return getTab(params.get('ano') ?? params.get('year'))?.id ?? DEFAULT_TAB;
}

/** Filtros iniciais a partir da URL: ?q=, ?platform=, ?genre=. */
function initialFilters() {
  const params = new URLSearchParams(window.location.search);
  return {
    ...DEFAULT_FILTERS,
    query: params.get('q') ?? '',
    platform: params.get('platform') || 'all',
    genre: params.get('genre') || 'all',
  };
}

/** Jogo a abrir no modal ao carregar a página (?game=<id da IGDB>). */
function initialGameId() {
  const id = Number(new URLSearchParams(window.location.search).get('game'));
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Textos do cabeçalho de cada tipo de aba. */
function headingFor(tab, t) {
  switch (tab.kind) {
    case 'all': return { title: t('heading.upcomingTitle'), eyebrow: t('heading.upcomingEyebrow') };
    case 'tba': return { title: t('heading.tbaTitle'), eyebrow: t('heading.tbaEyebrow') };
    case 'radar': return { title: t('heading.radarTitle'), eyebrow: t('heading.radarEyebrow') };
    case 'shared': return { title: t('heading.sharedTitle'), eyebrow: t('heading.sharedEyebrow') };
    default: return {
      title: t('heading.yearTitle', { year: tab.id }),
      eyebrow: t(tab.archive ? 'heading.archiveEyebrow' : 'heading.yearEyebrow', { year: tab.id }),
    };
  }
}

export default function App() {
  const { t, num } = useI18n();
  const [manifest, setManifest] = useState(undefined); // undefined = carregando, null = inexistente
  const [tabId, setTabId] = useState(initialTab);
  // Conjuntos já carregados: { [id]: { data } | { error } }. Junto com o cache
  // de lib/data.js, torna instantâneo voltar a uma aba já visitada.
  const [datasets, setDatasets] = useState({});
  const [filters, setFilters] = useState(initialFilters);
  // Visão "Todos": limite de jogos por mês (secção) e secções abertas com "Ver todos".
  const [perMonth, setPerMonthState] = useState(readPerMonth);
  const [expanded, setExpanded] = useState(() => new Set());
  const setPerMonth = (v) => {
    setPerMonthState(v);
    setExpanded(new Set());
    try {
      localStorage.setItem(PER_MONTH_KEY, String(v));
    } catch {
      /* sem armazenamento: vale só nesta sessão */
    }
  };
  const [selected, setSelected] = useState(null);
  // Jogo pedido em ?game= que ainda espera pelos dados para abrir no modal.
  const pendingGame = useRef(initialGameId());
  const columnRef = useRef(null);
  const radar = useRadar();

  // Radar compartilhado por um amigo (?radar=1,2,3).
  const [sharedIds, setSharedIds] = useState(readSharedIds);
  // status: idle | loading | ready | error; message: { key, vars } da última ação.
  const [shared, setShared] = useState({ status: 'idle', games: [], message: null, done: false });
  const [viewingShared, setViewingShared] = useState(false);

  const tab = viewingShared ? SHARED_TAB : getTab(tabId);
  const isFavoritesTab = tab.kind === 'radar' || tab.kind === 'shared';
  // 'year' (um ano) | 'tba' | 'multi' (Todos / Meu Radar / compartilhado: vários anos juntos)
  const mode = tab.kind === 'year' ? 'year' : tab.kind === 'tba' ? 'tba' : 'multi';
  const year = tab.kind === 'year' ? Number(tab.id) : null;
  const { title, eyebrow } = headingFor(tab, t);

  useEffect(() => {
    loadManifest().then(setManifest);
  }, []);

  // Carrega o conjunto da aba ativa (do cache, se já tiver sido pedido).
  useEffect(() => {
    if (tab.kind === 'radar' || tab.kind === 'shared') return;
    if (tab.kind === 'all' && manifest === undefined) return; // espera pelo manifest

    let alive = true;
    // "Próximos" junta só os anos dele que existirem no manifest.
    const years = tab.kind === 'all' && manifest ? tab.years.filter((y) => manifest.datasets.some((d) => d.id === y)) : [];
    const request =
      tab.kind === 'all'
        ? years.length
          ? loadAll(years)
          : Promise.reject(new Error('manifest.json não encontrado'))
        : loadDataset(tab.id);

    request
      .then((data) => alive && setDatasets((s) => ({ ...s, [tab.id]: { data } })))
      .catch((err) => alive && setDatasets((s) => ({ ...s, [tab.id]: { error: err.message } })));
    return () => {
      alive = false;
    };
  }, [tab.id, tab.kind, tab.years, manifest]);

  // Título da página acompanha a aba.
  useEffect(() => {
    document.title = `${title} · ${t('brand.name')}`;
  }, [title, t]);

  // Nas abas de favoritos os dados vêm do localStorage / do link, não de um ficheiro.
  const current =
    tab.kind === 'radar' ? { data: { games: radar.games, updatedAt: null } }
    : tab.kind === 'shared' ? { data: { games: shared.games, updatedAt: null } }
    : datasets[tab.id];
  const data = current?.data ?? null;
  const games = data?.games ?? [];

  // ?game=<id>: abre o modal assim que o jogo aparecer nos dados da aba. Se não
  // estiver nela (link antigo, ou jogo de outro ano), procura em todos os conjuntos.
  useEffect(() => {
    const id = pendingGame.current;
    if (id === null || !data) return;
    const found = games.find((g) => g.id === id);
    pendingGame.current = null;
    if (found) {
      setSelected(found);
      return;
    }
    loadManifest()
      .then((m) => (m ? loadAll(m.datasets.map((d) => d.id)) : null))
      .then((all) => {
        const game = all?.games.find((g) => g.id === id);
        if (game) setSelected(game);
      })
      .catch(() => {});
  }, [data, games]);

  const selectTab = (id) => {
    setViewingShared(false);
    if (id === tabId) return;
    setTabId(id);
    setExpanded(new Set());
  };

  const setFilter = useCallback((key, value) => {
    setFilters((f) => {
      const next = { ...f, [key]: value };
      if (key === 'period' && (value === 'window' || value === 'tba')) next.month = 'all';
      return next;
    });
    // Qualquer filtro novo (exceto trocar grade/lista) volta à primeira página.
    if (key !== 'view') setExpanded(new Set());
  }, []);

  const resetFilters = () => {
    setFilters((f) => ({ ...DEFAULT_FILTERS, view: f.view, sort: f.sort }));
    setExpanded(new Set());
  };

  /** Clique na barra de meses. */
  const selectNav = (key) => {
    const patch =
      key === 'all' ? { period: 'all', month: 'all' }
      : key === 'window' ? { period: 'window', month: 'all' }
      : key === 'tba' ? { period: 'tba', month: 'all' }
      // Um mês inclui os jogos com dia exato e os "Só o Mês" desse mês.
      : { period: 'all', month: String(key) };
    setFilters((f) => ({ ...f, ...patch }));
    setExpanded(new Set());

    // Volta ao topo da listagem se o usuário já tiver rolado para baixo.
    const top = columnRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: window.scrollY + top, behavior: 'smooth' });
  };

  // ---- Radar compartilhado ----------------------------------------------------

  /** Procura os ids compartilhados em todos os conjuntos (usa o cache de lib/data.js). */
  const resolveShared = useCallback(async () => {
    if (shared.status === 'ready') return shared.games;
    setShared((s) => ({ ...s, status: 'loading', message: null }));
    try {
      const m = manifest ?? (await loadManifest());
      if (!m) throw new Error('manifest');
      const all = await loadAll(m.datasets.map((d) => d.id));
      const wanted = new Set(sharedIds);
      const found = all.games.filter((g) => wanted.has(g.id));
      setShared({ status: 'ready', games: found, done: false, message: found.length ? null : { key: 'shared.notFound' } });
      return found;
    } catch {
      setShared({ status: 'error', games: [], done: false, message: { key: 'shared.error' } });
      return null;
    }
  }, [shared.status, shared.games, manifest, sharedIds]);

  const viewShared = async () => {
    const found = await resolveShared();
    if (found) {
      setViewingShared(true);
      setExpanded(new Set());
    }
  };

  const importShared = async () => {
    const found = await resolveShared();
    if (!found || found.length === 0) return;
    const added = radar.addMany(found);
    clearSharedParam();
    setShared((s) => ({
      ...s,
      done: true,
      message: added ? { key: 'shared.imported', vars: { n: added } } : { key: 'shared.alreadyAll' },
    }));
    setViewingShared(false);
    setTabId('radar');
    setExpanded(new Set());
  };

  const dismissShared = () => {
    clearSharedParam();
    setSharedIds([]);
    setViewingShared(false);
  };

  // ---- Filtros ----------------------------------------------------------------

  // A pesquisa usa um valor "adiado" para manter a digitação fluida.
  const deferredQuery = useDeferredValue(filters.query);

  // Mantém a URL sincronizada com a aba, os filtros e o jogo aberto, para que
  // copiar o link restaure a mesma visão. Os outros parâmetros (ex.: ?radar=) ficam.
  useEffect(() => {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const put = (key, value) => (value ? params.set(key, value) : params.delete(key));
    params.delete('year');
    put('ano', tabId === DEFAULT_TAB ? null : tabId);
    put('q', deferredQuery.trim());
    put('platform', filters.platform === 'all' ? null : filters.platform);
    put('genre', filters.genre === 'all' ? null : filters.genre);
    // Enquanto o jogo do link ainda carrega, o ?game= fica na URL.
    put('game', selected ? String(selected.id) : pendingGame.current ? String(pendingGame.current) : null);
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }, [tabId, deferredQuery, filters.platform, filters.genre, selected]);

  const platforms = useMemo(() => countPlatforms(games), [games]);
  const genres = useMemo(() => countGenres(games), [games]);

  /*
   * Filtros efetivos para a aba atual. O estado guardado não muda ao trocar
   * de aba, para que ao voltar tudo continue como estava:
   *  - uma plataforma ou gênero que não existe nesta aba é tratado como "Todos";
   *  - na aba TBA não há datas, por isso período e mês não se aplicam;
   *  - nos favoritos (Meu Radar / compartilhado) mostra-se tudo, sem "destaque".
   */
  const effective = useMemo(() => {
    const platform = platforms.some((p) => p.name === filters.platform) ? filters.platform : 'all';
    const genre = genres.some((g) => g.name === filters.genre) ? filters.genre : 'all';
    const featured = isFavoritesTab ? false : filters.featured;
    if (mode === 'tba') {
      return { ...filters, platform, genre, featured, period: filters.period === 'tba' ? 'tba' : 'all', month: 'all' };
    }
    return { ...filters, platform, genre, featured };
  }, [filters, platforms, genres, mode, isFavoritesTab]);

  const filterArgs = {
    query: deferredQuery,
    platform: effective.platform,
    genre: effective.genre,
    featured: effective.featured,
  };

  const filtered = useMemo(
    () => sortGames(filterGames(games, { ...filterArgs, period: effective.period, month: effective.month }), effective.sort),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [games, deferredQuery, effective.platform, effective.genre, effective.period, effective.month, effective.featured, effective.sort],
  );

  // Anos passados: "Mais Bem Avaliados" (nota / hypes); restantes: "Mais Aguardados" (hypes).
  const isArchive = Boolean(tab.archive);
  const featuredGames = useMemo(
    () => (isArchive ? topRated(filtered, FEATURED_COUNT) : topHyped(filtered, FEATURED_COUNT)),
    [filtered, isArchive],
  );
  const featuredText = isArchive
    ? { title: t('featured.topRatedTitle', { year }), subtitle: t('featured.topRatedSubtitle', { n: featuredGames.length }) }
    : {};

  // Contadores da navegação: respeitam pesquisa, plataforma, gênero e destaque, mas ignoram período/mês.
  const navCounts = useMemo(() => {
    const base = filterGames(games, { ...filterArgs, period: 'all', month: 'all' });
    const counts = { all: base.length, months: Array(12).fill(0), window: 0, tba: 0 };
    for (const g of base) {
      if (g._month !== null) counts.months[g._month]++;
      else if (g._period === 'window') counts.window++;
      else counts.tba++;
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [games, deferredQuery, effective.platform, effective.genre, effective.featured]);

  const navActive =
    effective.month !== 'all' ? Number(effective.month)
    : effective.period === 'window' ? 'window'
    : effective.period === 'tba' ? 'tba'
    : 'all';

  // Em "Todos" cada mês/secção mostra no máximo `perMonth` jogos; ao escolher um
  // mês, Trimestres ou TBA na barra de meses a secção aparece completa.
  const limit = navActive === 'all' && perMonth !== 'all' ? perMonth : Infinity;
  const sections = useMemo(
    () =>
      buildSections(filtered, filtered, effective.sort).map((sec) =>
        sec.items.length > limit && !expanded.has(sec.key) ? { ...sec, items: sec.items.slice(0, limit) } : sec,
      ),
    [filtered, effective.sort, limit, expanded],
  );
  const shownCount = sections.reduce((n, sec) => n + sec.items.length, 0);
  const expandSection = (key) => setExpanded((prev) => new Set(prev).add(key));

  const hasActive =
    effective.query !== '' ||
    effective.platform !== 'all' ||
    effective.genre !== 'all' ||
    effective.period !== 'all' ||
    effective.month !== 'all' ||
    (!isFavoritesTab && effective.featured !== DEFAULT_FILTERS.featured);

  const closeModal = useCallback(() => setSelected(null), []);
  const favoriteProps = { isFavorite: radar.isFavorite, onToggleFavorite: radar.toggle };

  const renderMain = () => {
    if (current?.error) {
      return (
        <div className="py-24 text-center">
          <p className="text-zinc-300">{t('main.loadError', { label: tab.labelKey ? t(tab.labelKey) : tab.label })}</p>
          <p className="mt-2 text-sm text-zinc-500">
            {current.error}. {t('main.generate')} <code className="text-zinc-300">npm run fetch:all</code>.
          </p>
        </div>
      );
    }
    if (!data) {
      return (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-label={t('main.loading')}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-2xl bg-white/[0.04]" />
          ))}
        </div>
      );
    }
    if (tab.kind === 'radar' && games.length === 0) {
      return (
        <div className="mx-auto max-w-md py-24 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-amber-400/10 text-amber-300 ring-1 ring-amber-400/30">
            <StarIcon className="size-6" />
          </div>
          <p className="font-display text-lg font-bold text-white">{t('main.radarEmptyTitle')}</p>
          <p className="mt-2 text-sm text-zinc-400">{t('main.radarEmptyText')}</p>
        </div>
      );
    }
    if (filtered.length === 0) {
      return (
        <div className="py-24 text-center">
          <p className="text-zinc-300">{t('main.noMatch')}</p>
          <button type="button" onClick={resetFilters} className="mt-3 text-sm font-medium text-amber-300 hover:underline">
            {t('filters.clear')}
          </button>
        </div>
      );
    }
    return (
      <>
        <GameSections sections={sections} view={effective.view} onOpen={setSelected} onExpand={expandSection} {...favoriteProps} />

        <p className="mt-14 text-center text-xs text-zinc-500 tabular-nums">
          {t('main.showing', { shown: num(shownCount), total: num(filtered.length) })}
        </p>
      </>
    );
  };

  const showBanner = sharedIds.length > 0;

  return (
    <div className="pt-5 pb-16 sm:pt-6">
      <div className={CONTAINER}>
      <YearTabs
        active={viewingShared ? null : tabId}
        onSelect={selectTab}
        manifest={manifest}
        loadingId={!isFavoritesTab && !current ? tabId : null}
        radarCount={radar.ids.size}
      />

      <div className="mt-10 sm:mt-14">
        {showBanner && (
          <SharedBanner
            count={sharedIds.length}
            status={shared.status}
            viewing={viewingShared}
            done={shared.done}
            message={shared.message ? t(shared.message.key, { n: num(shared.message.vars?.n ?? 0) }) : null}
            onView={viewShared}
            onBack={() => setViewingShared(false)}
            onImport={importShared}
            onDismiss={dismissShared}
          />
        )}

        <Header
          title={title}
          eyebrow={eyebrow}
          updatedAt={data?.updatedAt}
          total={games.length}
          filteredCount={filtered.length}
        />
      </div>

      {tab.kind === 'radar' && radar.games.length > 0 && (
        <div className="mt-8">
          <RadarToolbar games={radar.games} />
        </div>
      )}

      {data && featuredGames.length > 0 && (
        <div className="mt-10">
          <FeaturedHero
            games={featuredGames}
            mode={isArchive ? 'rating' : 'hype'}
            onOpen={setSelected}
            {...featuredText}
            {...favoriteProps}
          />
        </div>
      )}

      </div>

      {/* Listagem: filtros (sticky, de ponta a ponta da tela), barra de meses e a grade. */}
      <div ref={columnRef} className="mt-12">
        <Filters
          filters={effective}
          setFilter={setFilter}
          platforms={platforms}
          genres={genres}
          onReset={resetFilters}
          hasActive={hasActive}
          featuredDisabled={isFavoritesTab}
          perMonth={perMonth}
          perMonthOptions={PER_MONTH_OPTIONS}
          onPerMonth={data && navActive === 'all' ? setPerMonth : null}
        />

        <div className={CONTAINER}>
          <div className="mt-3">
            <MonthNav mode={mode} year={year} counts={navCounts} active={navActive} onSelect={selectNav} />
          </div>

          <main className="mt-8">{renderMain()}</main>
        </div>
      </div>

      <footer className={`${CONTAINER} mt-20`}>
        <div className="border-t border-white/[0.06] pt-6 text-center text-xs text-zinc-600">
        {t('footer')}{' '}
        <a href="https://www.igdb.com" target="_blank" rel="noopener noreferrer" className="hover:text-zinc-400">IGDB.com</a>
        </div>
      </footer>

      <BackToTop />

      {selected && (
        <GameModal
          game={selected}
          onClose={closeModal}
          isFavorite={radar.isFavorite(selected.id)}
          onToggleFavorite={radar.toggle}
        />
      )}
    </div>
  );
}
