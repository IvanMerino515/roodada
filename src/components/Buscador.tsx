"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { Icon } from "../../design-system/react";
import type { Grupo } from "@/lib/buscar";

/**
 * Caja de búsqueda con sugerencias (23-12-2026, maqueta del menú nuevo). Patrón combobox de WAI-ARIA: flechas para moverse
 * por las sugerencias, Intro para abrir la marcada (o ver todos los resultados si no hay ninguna), Esc para cerrar. Sin
 * JavaScript sigue siendo un formulario GET a /buscar. Pide /api/buscar 150 ms después de la última tecla.
 */
export function Buscador({ id, className = "", autoFocus = false, alIr }: { id: string; className?: string; autoFocus?: boolean; alIr?: () => void }) {
  const router = useRouter();
  const lista = useId();
  const [q, setQ] = useState("");
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);
  const caja = useRef<HTMLDivElement>(null);

  const items = grupos.flatMap((g) => g.items);
  const ver = `/buscar?q=${encodeURIComponent(q.trim())}`;

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/buscar?q=${encodeURIComponent(t)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { grupos: [] }))
        .then((d: { grupos: Grupo[] }) => {
          setGrupos(d.grupos);
          setActivo(-1);
        })
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [q]);

  // Se cierra al pulsar fuera
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);

  function ir(href: string) {
    setAbierto(false);
    alIr?.();
    router.push(href);
  }

  function teclas(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && items.length) {
      e.preventDefault();
      setAbierto(true);
      setActivo((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp" && items.length) {
      e.preventDefault();
      setActivo((a) => (a <= 0 ? items.length - 1 : a - 1));
    } else if (e.key === "Escape" && abierto) {
      // Que no cierre también el menú del móvil o el panel de la cabecera
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
      setAbierto(false);
    } else if (e.key === "Enter" && abierto && activo >= 0) {
      e.preventDefault();
      ir(items[activo].href);
    }
  }

  const mostrar = abierto && q.trim().length >= 2;
  let n = -1;

  return (
    <div ref={caja} className={`relative ${className}`}>
      <form
        action="/buscar"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim().length >= 2) ir(ver);
        }}
      >
        <label htmlFor={id} className="sr-only">Busca bicis, accesorios o marcas</label>
        <div className="flex items-center gap-1 border border-current bg-white text-text px-1 min-h-5">
          <Icon name="search" size={18} />
          <input
            id={id}
            name="q"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={mostrar}
            aria-controls={lista}
            aria-activedescendant={mostrar && activo >= 0 ? `${lista}-${activo}` : undefined}
            autoComplete="off"
            autoFocus={autoFocus}
            minLength={2}
            maxLength={60}
            placeholder="Busca bicis, accesorios o marcas"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAbierto(true);
              if (e.target.value.trim().length < 2) setGrupos([]);
            }}
            onFocus={() => setAbierto(true)}
            onKeyDown={teclas}
            className="flex-1 min-w-0 bg-transparent text-small py-0.5 outline-none"
          />
        </div>
      </form>
      {mostrar && (
        <div className="absolute right-0 top-full z-40 w-full min-w-[min(32rem,calc(100vw-2rem))] bg-bg text-text border border-border shadow-[0_12px_24px_-16px_rgb(0_0_0/0.25)] llegar">
          <ul id={lista} role="listbox" aria-label="Sugerencias" className="list-none m-0 p-0 max-h-[70vh] overflow-y-auto">
            {grupos.map((g) => (
              <li key={g.tipo} role="presentation" className="border-b border-border">
                <p className="eyebrow px-1.5 pt-1" aria-hidden="true">{g.nombre}</p>
                <ul role="group" aria-label={g.nombre} className="list-none m-0 p-0 pb-0.5">
                  {g.items.map((r) => {
                    n++;
                    const i = n;
                    return (
                      <li
                        key={r.href}
                        id={`${lista}-${i}`}
                        role="option"
                        aria-selected={activo === i}
                        onPointerDown={(e) => e.preventDefault()}
                        onClick={() => ir(r.href)}
                        onPointerEnter={() => setActivo(i)}
                        className="grid px-1.5 py-0.5 min-h-5 content-center cursor-pointer aria-selected:bg-accent aria-selected:text-on-accent"
                      >
                        <span className="text-small font-semibold">{r.titulo}</span>
                        {r.sub && <span className="text-small num opacity-80">{r.sub}</span>}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
          <a
            href={ver}
            onClick={(e) => {
              e.preventDefault();
              ir(ver);
            }}
            className="eyebrow flex items-center justify-between gap-1 px-1.5 min-h-5 no-underline hover:bg-accent hover:text-on-accent"
          >
            {items.length ? `Ver todos los resultados de «${q.trim()}»` : `Buscar «${q.trim()}»`} <Icon name="arrow-right" size={16} />
          </a>
        </div>
      )}
    </div>
  );
}
