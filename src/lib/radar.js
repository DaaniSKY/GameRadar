/**
 * "Meu Radar": jogos favoritos guardados no localStorage.
 *
 * Guarda-se uma cópia do jogo (sem os campos derivados `_*`), para que a aba
 * funcione sem ter de carregar todos os anos. A cópia é atualizada sempre que
 * o jogo volta a ser favoritado.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { enrichGame, stripDerived } from './games.js';

const STORAGE_KEY = 'meu-radar:v1';

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // localStorage cheio ou indisponível (ex.: navegação privada): ignora.
  }
}

export function useRadar() {
  const [list, setList] = useState(read);

  // Sincroniza entre separadores do browser abertos ao mesmo tempo.
  useEffect(() => {
    const onStorage = (e) => e.key === STORAGE_KEY && setList(read());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const ids = useMemo(() => new Set(list.map((g) => g.id)), [list]);

  const toggle = useCallback((game) => {
    setList((current) => {
      const next = current.some((g) => g.id === game.id)
        ? current.filter((g) => g.id !== game.id)
        : [...current, stripDerived(game)];
      write(next);
      return next;
    });
  }, []);

  /** Adiciona vários jogos de uma vez (importação de um radar compartilhado). Devolve quantos eram novos. */
  const addMany = useCallback((games) => {
    const current = read();
    const known = new Set(current.map((g) => g.id));
    const fresh = games.filter((g) => !known.has(g.id)).map(stripDerived);
    if (fresh.length) {
      const next = [...current, ...fresh];
      write(next);
      setList(next);
    }
    return fresh.length;
  }, []);

  const games = useMemo(() => list.map(enrichGame), [list]);

  return { ids, games, toggle, addMany, isFavorite: (id) => ids.has(id) };
}
