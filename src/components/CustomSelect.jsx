import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, ChevronIcon } from './Icons.jsx';

const PANEL_MAX_HEIGHT = 288; // px (max-h-72)
const GAP = 8;

/**
 * Dropdown escuro que substitui o <select> nativo.
 *
 * - `options`: [{ value, label, count? }]
 * - `renderValue(option)`: texto do botão (por padrão, o `label` da opção escolhida)
 * - Fecha ao clicar fora, com Esc ou Tab; setas, Home/End, Enter/Espaço e
 *   digitação da primeira letra navegam pela lista.
 *
 * O painel é renderizado num portal com `position: fixed`, porque a barra de
 * filtros rola na horizontal (overflow) e cortaria um painel absoluto.
 */
export default function CustomSelect({ value, onChange, options, label, renderValue, active = false, disabled = false }) {
  const id = useId();
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const [pos, setPos] = useState(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = options[selectedIndex] ?? options[0];

  const place = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - GAP;
    const up = below < Math.min(PANEL_MAX_HEIGHT, options.length * 40) && r.top > below;
    setPos({
      left: r.left,
      minWidth: r.width,
      ...(up ? { bottom: window.innerHeight - r.top + GAP } : { top: r.bottom + GAP }),
    });
  }, [options.length]);

  const openList = () => {
    if (disabled) return;
    setHighlight(Math.max(0, selectedIndex));
    place();
    setOpen(true);
  };

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  const choose = (i) => {
    const o = options[i];
    if (o && o.value !== value) onChange(o.value);
    close();
  };

  // Acompanha a posição do botão (a barra é sticky) e fecha ao clicar fora.
  useLayoutEffect(() => {
    if (!open) return undefined;
    listRef.current?.focus({ preventScroll: true });
    const onMove = () => place();
    const onDown = (e) => {
      if (buttonRef.current?.contains(e.target) || listRef.current?.contains(e.target)) return;
      close(false);
    };
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, place]);

  // Depois de medir o painel, encosta-o dentro da tela se passar da borda direita.
  useLayoutEffect(() => {
    if (!open || !pos || !listRef.current) return;
    const { right, width } = listRef.current.getBoundingClientRect();
    const overflow = right - (window.innerWidth - GAP);
    if (overflow > 0.5) setPos((p) => ({ ...p, left: Math.max(GAP, window.innerWidth - GAP - width) }));
  }, [open, pos]);

  // Mantém o item destacado visível dentro da lista.
  useEffect(() => {
    if (!open || highlight < 0) return;
    listRef.current?.children[highlight]?.scrollIntoView({ block: 'nearest' });
  }, [open, highlight]);

  const onButtonKey = (e) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };

  const onListKey = (e) => {
    const last = options.length - 1;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlight((h) => Math.min(last, h + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlight((h) => Math.max(0, h - 1));
        break;
      case 'Home':
        e.preventDefault();
        setHighlight(0);
        break;
      case 'End':
        e.preventDefault();
        setHighlight(last);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(highlight);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        close(false);
        break;
      default:
        // Digitar uma letra salta para a próxima opção que começa por ela.
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const k = e.key.toLowerCase();
          const n = options.length;
          for (let step = 1; step <= n; step += 1) {
            const i = (highlight + step) % n;
            if (String(options[i].label).toLowerCase().startsWith(k)) {
              setHighlight(i);
              break;
            }
          }
        }
    }
  };

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={label}
        title={label}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
        className={`flex h-9 w-full max-w-60 min-w-[160px] items-center gap-2 rounded-full pr-3 pl-3.5 text-left text-sm ring-1 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 disabled:cursor-not-allowed disabled:opacity-40 ${
          active || open
            ? 'bg-amber-400/[0.08] text-amber-300 ring-amber-400/50'
            : 'bg-white/[0.05] text-zinc-200 ring-white/10 hover:bg-white/[0.08]'
        }`}
      >
        <span className="min-w-0 flex-1 truncate">{renderValue ? renderValue(selected) : selected?.label}</span>
        <ChevronIcon
          className={`size-3.5 shrink-0 text-zinc-400 transition-transform duration-200 ${open ? '-rotate-90' : 'rotate-90'}`}
        />
      </button>

      {open &&
        pos &&
        createPortal(
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={highlight >= 0 ? `${id}-o${highlight}` : undefined}
            onKeyDown={onListKey}
            style={{ position: 'fixed', ...pos }}
            className="dark-scroll z-50 max-h-72 max-w-[18rem] overflow-y-auto rounded-2xl border border-white/10 bg-zinc-900/95 p-1.5 shadow-2xl backdrop-blur-xl outline-none"
          >
            {options.map((o, i) => {
              const isSelected = o.value === selected?.value;
              return (
                <li
                  key={String(o.value)}
                  id={`${id}-o${i}`}
                  role="option"
                  aria-selected={isSelected}
                  onPointerEnter={() => setHighlight(i)}
                  onClick={() => choose(i)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-amber-400/10 text-amber-400'
                      : i === highlight
                        ? 'bg-white/5 text-white'
                        : 'text-zinc-300 hover:bg-white/5'
                  }`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    {isSelected && <CheckIcon className="size-3.5" />}
                  </span>
                  <span className="flex-1">{o.label}</span>
                  {o.count != null && (
                    <span className={`text-xs tabular-nums ${isSelected ? 'text-amber-400/70' : 'text-zinc-500'}`}>{o.count}</span>
                  )}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}
