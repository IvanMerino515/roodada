"use client";

// Configurador de la ficha (mock-up de KDNS v4, Edgar, 23 y 26-12-2026): fotos y precio final a la izquierda, opciones a la derecha.
// Lo elegido va en coral (choice: «lo tuyo, lo que eliges»). La lógica (qué se combina y cuánto cuesta) está en src/lib/configurador.ts.
import { createContext, use, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import { Gallery } from "./Gallery";
import { GeometryTable } from "./GeometryTable";
import { InfoTip } from "./InfoTip";
import { PriceChecked } from "./PriceChecked";
import { SpecRow } from "./SpecTable";
import type { BikeDetail } from "@/lib/catalog/load";
import type { Size } from "@/lib/catalog/types";
import {
  choca, conEnlace, disposicion, elegir, esTalla, faltan, hayStock, influye, llevaPotenciometro, montaje, opcion, precio, resumir, suplemento, visibles, type Configurador, type Eleccion, type Grupo, type Opcion,
} from "@/lib/configurador";
import { eur, eurExacto } from "@/lib/format";

type Ctx = { c: Configurador; fx: number; elegido: Eleccion; sel: Eleccion; serie: Eleccion; pon: (g: Grupo, v: string[]) => void };
const Contexto = createContext<Ctx | null>(null);
const useConf = () => use(Contexto)!;

/** `fx`: unidades de la moneda de la tienda por euro (1 si ya vende en euros) */
export function ConfiguradorProvider({ c, fx, children }: { c: Configurador; fx: number; children: ReactNode }) {
  const [elegido, setElegido] = useState<Eleccion>({});
  const valor = useMemo(
    () => ({ c, fx, elegido, sel: montaje(c, elegido), serie: montaje(c, {}), pon: (g: Grupo, v: string[]) => setElegido((e) => elegir(c, e, g, v)) }),
    [c, fx, elegido],
  );
  return <Contexto value={valor}>{children}</Contexto>;
}

const useEuros = () => {
  const { fx } = useConf();
  return (minor: number) => (fx === 1 ? eurExacto(minor) : eur(minor / fx));
};
const conSigno = (texto: (m: number) => string, m: number) => `${m > 0 ? "+" : "−"}${texto(Math.abs(m))}`;
const nombres = (g: Grupo, sel: Eleccion) => (sel[g.code] ?? []).map((x) => opcion(g, x)?.name ?? x).filter(Boolean).join(" + ");
const resumido = (g: Grupo, code: string) => resumir(g).get(code)?.corto ?? code;

export function PrecioDePartida() {
  const { c, serie } = useConf();
  const euros = useEuros();
  return <>{euros(precio(c, serie)!.minor)}</>;
}

/** Las fotos de la bici; si el color elegido trae la suya, esa primero */
export function FotosConfigurador({ photos, ...resto }: { photos: BikeDetail["photos"]; name: string; transitionName: string; bici: number }) {
  const { c, sel } = useConf();
  const foto = c.groups.flatMap((g) => (sel[g.code] ?? []).map((x) => opcion(g, x)?.photo_url)).find(Boolean);
  return (
    <div className="flex flex-col">
      <div className="flex-1 grid"><Gallery fill key={foto ?? ""} photos={foto ? [{ url: foto, alt: null }, ...photos.filter((p) => p.url !== foto)] : photos} {...resto} /></div>
      <p className="text-small text-text-muted border-t border-border px-2 py-1">La foto puede no ser del color o las piezas que elijas.</p>
    </div>
  );
}

const corto = (o: Opcion) => o.name.length <= 9;

/** Si caben, todas abiertas; si no, una fila por categoría, como las de las demás fichas, y se abre una cada vez */
export function Opciones({ tallas, buscador }: { tallas: Size[]; buscador: ReactNode }) {
  const { c, sel } = useConf();
  const plegable = useMemo(() => disposicion(c) === "larga", [c]);
  const grupos = visibles(c, sel);
  const [abierto, setAbierto] = useState<string | null>(grupos[0]?.code ?? null);
  return grupos.map((g) => (
    <Campo key={g.code} g={g} tallas={tallas} buscador={buscador}
      abierto={!plegable || abierto === g.code} alternar={plegable ? () => setAbierto((a) => (a === g.code ? null : g.code)) : undefined} />
  ));
}

/** Qué es, en llano, lo que no todo el mundo conoce */
function Explica({ g }: { g: Grupo }) {
  const detalles = [...resumir(g)].filter(([, x]) => x.detalle);
  const camaras = /c[áa]maras/i.test(g.name);
  const potencia = /potenci[óo]metro/i.test(g.name) || g.options!.some((o) => llevaPotenciometro(o.name));
  if (!detalles.length && !camaras && !potencia) return null;
  return (
    <div className="grid gap-1">
      {camaras && (
        <>
          <p>La cámara es el tubo con aire que va dentro de la cubierta. Las ligeras hacen lo mismo que las estándar, pero pesan menos.</p>
          <p>Tubeless es ir sin cámara: un líquido dentro de la cubierta tapa solo los pinchazos pequeños.</p>
        </>
      )}
      {potencia && <p>Un potenciómetro mide la fuerza que haces al pedalear, en vatios. Sirve para entrenar con datos; si no lo vas a usar, no lo necesitas.</p>}
      {detalles.length > 0 && (
        <ul className="m-0 p-0 list-none grid gap-0.5">
          {detalles.map(([code, x]) => <li key={code}><strong className="font-semibold">{x.corto}:</strong> {x.detalle}</li>)}
        </ul>
      )}
    </div>
  );
}

/** `alternar`: abre y cierra la categoría; sin él, siempre está abierta */
function Campo({ g, tallas, buscador, abierto, alternar }: { g: Grupo; tallas: Size[]; buscador: ReactNode; abierto: boolean; alternar?: () => void }) {
  const { c, elegido, sel, serie, pon } = useConf();
  const id = useId();
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  const euros = useEuros();
  const valor = sel[g.code] ?? [];
  const altura = esTalla(g) ? tallas.find((t) => t.label === opcion(g, valor[0])?.name) : undefined;
  const nombre = resumir(g);
  const ayuda = g.options && Explica({ g });
  const pide = valor.length ? "" : g.required ? "Elige una" : "Opcional";
  /** Abierta, lo elegido ya se ve marcado: arriba solo va lo que no se ve (la altura de la talla, el nombre del color) */
  const cabecera = (estado: string) => {
    if (alternar) {
      const d = suplemento(c, sel, serie, g);
      return (
        <div className="relative grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2 items-center min-h-6 py-1 hover:bg-bg -mx-2 px-2">
          <div className="flex items-center gap-1">
            <button type="button" onClick={alternar} aria-expanded={abierto} aria-controls={id} aria-describedby={`${id}v`} className="eyebrow text-left cursor-pointer after:absolute after:inset-0">{g.name}</button>
            {ayuda && (
              <button type="button" aria-label={`Más sobre: ${g.name}`} aria-expanded={abierto && ayudaAbierta} onClick={() => { setAyudaAbierta(!abierto || !ayudaAbierta); if (!abierto) alternar(); }}
                className="relative z-10 inline-flex items-center justify-center size-3 shrink-0 rounded-full border border-border text-small font-semibold leading-none cursor-pointer hover:bg-surface">i</button>
            )}
          </div>
          <div id={`${id}v`} className="flex items-center gap-1 min-w-0">
            <span className="line-clamp-2 min-w-0">{pide || valor.map((x) => resumido(g, x)).join(" + ")}</span>
            {d !== 0 && <span className="num shrink-0 ml-auto">{conSigno(euros, d)}</span>}
            <span aria-hidden="true" className={`shrink-0 size-1 border-r-2 border-b-2 border-current transition-transform ${d ? "" : "ml-auto"} ${abierto ? "rotate-225" : "rotate-45"}`} />
          </div>
        </div>
      );
    }
    return (
      <div className="flex items-baseline justify-between gap-2 mb-1">
        {ayuda ? (
          <InfoTip label={`Más sobre: ${g.name}`} text={ayuda}><span className="eyebrow">{g.name}</span></InfoTip>
        ) : <span className="eyebrow">{g.name}</span>}
        {estado && <span className="text-small text-right">{estado}</span>}
      </div>
    );
  };
  const clases = alternar ? "min-w-0 border-t border-border px-2" : "min-w-0 border-t border-border px-2 pt-1.5 pb-2";
  if (!abierto) return <div className={clases}>{cabecera("")}</div>;
  const detalle = alternar && ayuda && ayudaAbierta && <div className="text-small mb-1 border-l-2 border-border pl-1">{ayuda}</div>;
  const cuerpo = alternar ? "pt-0.5 pb-2" : "";

  if (g.type === "text") {
    return (
      <div className={clases}>
        {cabecera(pide)}
        <div id={id} className={cuerpo}>
        <input type="text" aria-label={g.name} maxLength={g.max_length} value={valor[0] ?? ""} onChange={(e) => pon(g, e.target.value ? [e.target.value] : [])} className="input" />
        {g.max_length && <p className="text-small text-text-muted">Hasta {g.max_length} caracteres.</p>}
        </div>
      </div>
    );
  }

  const ahora = precio(c, sel)?.minor;
  const cambia = influye(c, g);
  /** Lo que se lee al lado de cada opción: cuánto cambia el precio, si hay stock o con qué no se combina */
  const nota = (o: Opcion): { texto: string; no: boolean } => {
    const otro = choca(c, sel, g, o);
    const con = { ...sel, [g.code]: [o.code] };
    const agotada = c.stock_by?.includes(g.code) &&
      (hayStock(c, con) === false || (c.stock_by[0] === g.code && !Object.values(c.stock?.[o.code] ?? {}).some(Boolean)));
    if (agotada) return { texto: "Sin stock", no: true };
    if (otro) return { texto: `Cambia: ${otro.name.toLowerCase()}`, no: true };
    if (!cambia || valor.includes(o.code) || ahora === undefined) return { texto: "", no: false };
    // Con varias a la vez (portabidones), lo que suma añadirla
    const d = (g.multiple ? ahora + (o.extra_minor ?? 0) : (precio(c, montaje(c, elegir(c, elegido, g, [o.code])))?.minor ?? ahora)) - ahora;
    return { texto: d ? conSigno(euros, d) : "", no: false };
  };
  const ninguna: Opcion[] = !g.required && !g.multiple && !g.options!.some((o) => o.default) ? [{ code: "", name: "Ninguno" }] : [];
  const ops = [...ninguna, ...g.options!];
  const marca = (code: string) => {
    if (!g.multiple) return pon(g, code ? [code] : []);
    pon(g, valor.includes(code) ? valor.filter((x) => x !== code) : [...valor, code].slice(-g.multiple));
  };
  const colores = ops.some((o) => o.hex);

  if (!colores && ops.length > 6 && !ops.every(corto) && !g.multiple) {
    return (
      <div className={clases}>
        {cabecera(pide)}
        <div id={id} className={cuerpo}>
          {detalle}
          <select aria-label={g.name} value={valor[0] ?? ""} onChange={(e) => marca(e.target.value)} className={`w-full min-h-6 border border-border px-1 ${valor.length ? "bg-choice text-on-choice" : "bg-white"}`}>
            {g.required && !valor.length && <option value="" disabled>Elige una</option>}
            {ops.map((o) => {
              const n = nota(o).texto;
              return <option key={o.code} value={o.code}>{nombre.get(o.code)?.corto ?? o.name}{llevaPotenciometro(o.name) && !/potenci[óo]metro/i.test(o.name) && " · con potenciómetro"}{n && ` (${n})`}</option>;
            })}
          </select>
        </div>
      </div>
    );
  }

  // Muchos colores: solo las muestras, y el nombre del elegido arriba. Nombres cortos (tallas, medidas): casillas. El resto, lista
  const muestras = colores && ops.length > 6;
  const casillas = !muestras && !colores && ops.every(corto);
  return (
    <div role={g.multiple ? "group" : "radiogroup"} aria-label={g.name} className={clases}>
      {cabecera(valor.length ? (altura?.heightMin && altura.heightMax ? `${altura.heightMin}–${altura.heightMax} cm` : muestras ? nombres(g, sel) : "") : pide)}
      <div id={id} className={cuerpo}>
      {detalle}
      {alternar && altura?.heightMin && altura.heightMax && <p className="text-small mb-0.5">Para {altura.heightMin}–{altura.heightMax} cm de altura.</p>}
      <div className={`${muestras ? "flex flex-wrap gap-0.5" : casillas ? "grid grid-cols-[repeat(auto-fit,minmax(72px,1fr))] border-t border-l border-border" : "grid border-t border-l border-border"}`}>
        {ops.map((o) => {
          const n = nota(o);
          const fondo = o.hex && { background: o.hex.length > 1 ? `linear-gradient(135deg, ${o.hex[0]} 50%, ${o.hex[1]} 50%)` : o.hex[0] };
          return (
            <label key={o.code} title={muestras ? [o.name, n.texto].filter(Boolean).join(" · ") : undefined}
              className={`relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-accent ${muestras
                ? "size-5.5 border border-border p-0.5 bg-white hover:bg-bg has-checked:bg-choice has-checked:shadow-[0_0_0_2px_var(--ds-border)]"
                : `min-h-6 border-r border-b border-border px-1 py-0.5 flex gap-0.5 bg-white hover:bg-bg has-checked:bg-choice has-checked:text-on-choice ${casillas ? "flex-col items-center justify-center text-center" : "items-center justify-between"}`}`}>
              <input type={g.multiple ? "checkbox" : "radio"} name={g.code} value={o.code} checked={o.code ? valor.includes(o.code) : !valor.length}
                onChange={() => marca(o.code)} className="absolute inset-0 size-full opacity-0 m-0 cursor-pointer" />
              {muestras ? (
                <>
                  <span aria-hidden="true" className={`block size-full border border-border ${n.no ? "opacity-30" : ""}`} style={fondo} />
                  <span className="sr-only">{o.name}{n.texto && `, ${n.texto}`}</span>
                </>
              ) : (
                <>
                  <span className={`flex items-center gap-1 min-w-0 leading-tight ${n.no ? "text-text-muted line-through" : ""}`}>
                    {fondo && <span aria-hidden="true" className="size-2.5 shrink-0 border border-border" style={fondo} />}
                    <span>
                      {nombre.get(o.code)?.corto ?? o.name}
                      {llevaPotenciometro(o.name) && !/potenci[óo]metro/i.test(o.name) && <span className="block text-small">Con potenciómetro</span>}
                    </span>
                  </span>
                  {n.texto && <span className="text-small num shrink-0">{n.texto}</span>}
                </>
              )}
            </label>
          );
        })}
      </div>
      {esTalla(g) && buscador && (
        <details className="mt-1">
          <summary className="text-small cursor-pointer underline underline-offset-4 py-1">¿No sabes tu talla?</summary>
          {buscador}
        </details>
      )}
      </div>
    </div>
  );
}

type Oferta = {
  slug: string; tienda: string; hayStock: boolean;
  /** La marca vende por tiendas: su web no dice si hay */
  porConfirmar: boolean;
  /** La marca publica un precio estimado (Berria) */
  estimado: boolean;
};

/** El precio final con su desglose, el stock y el botón. Mientras no se ve, una barra abajo recuerda el precio */
export function Resumen({ nombre, oferta, children }: { nombre: string; oferta: Oferta; children?: ReactNode }) {
  const { c, fx, sel, serie } = useConf();
  const euros = useEuros();
  const p = precio(c, sel);
  const base = precio(c, serie)!.minor;
  // Cada línea es lo que cambia respecto al precio base; lo que no es suplemento viene del montaje (grupo, batería, color…)
  const suma = (g: Grupo, s: Eleccion) => (s[g.code] ?? []).reduce((a, x) => a + (opcion(g, x)?.extra_minor ?? 0), 0);
  const extras = c.groups.map((g) => ({ k: g.code, texto: `${g.name}: ${(sel[g.code] ?? []).map((x) => resumido(g, x)).join(" + ") || "sin elegir"}`, m: suma(g, sel) - suma(g, serie) })).filter((x) => x.m);
  const resto = p ? p.minor - base - extras.reduce((a, x) => a + x.m, 0) : 0;
  if (resto) extras.unshift({ k: "montaje", texto: c.groups.filter((g) => c.price_by.includes(g.code) && sel[g.code]).map((g) => nombres(g, sel)).join(" · "), m: resto });
  const pendientes = faltan(c, sel).map((g) => g.name.toLowerCase());
  const stock = hayStock(c, sel);
  const agotada = stock === false || !oferta.hayStock;
  const talla = c.groups.find(esTalla);
  const textoStock = agotada
    ? `🔴 Sin stock${stock === false ? " en ese color y talla. Prueba otra combinación" : ""}.`
    : stock ? "🟢 En stock en ese color y talla."
    : c.stock && talla && !sel[talla.code] ? "Elige talla para saber si hay stock."
    : oferta.porConfirmar ? "🟡 Stock por confirmar en tiendas." : "🟢 En stock.";
  const directo = conEnlace(c);
  const href = `/ir/${oferta.slug}${directo ? `?${new URLSearchParams(Object.entries(sel).map(([k, v]) => [k, v[0]]))}` : ""}`;
  return (
    <section aria-label="Tu montaje y su precio" className="border-t border-border p-2 grid gap-1">
      <h2 className="eyebrow">Tu {nombre}</h2>
      <dl className="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5 text-small num">
        <dt>Precio base</dt><dd className="m-0 text-right">{euros(base)}</dd>
        {extras.map((x) => (
          <div key={x.k} className="contents"><dt>{x.texto}</dt><dd className="m-0 text-right">{conSigno(euros, x.m)}</dd></div>
        ))}
      </dl>
      <p aria-live="polite" className="font-display text-h2 num leading-tight">{p ? `${p.desde ? "Desde " : ""}${euros(p.minor)}` : "Sin precio para esta combinación"}</p>
      <p aria-live="polite" className="text-small">{textoStock}{pendientes.length > 0 && ` Te falta elegir: ${pendientes.join(", ")}.`}</p>
      <a href={href} rel="sponsored nofollow noopener" target="_blank" className="btn btn-solid btn-lg w-full">
        {agotada ? "Ver en la web oficial" : "Comprar en la web oficial"}
        <span aria-hidden="true">↗</span>
        <span className="sr-only">(se abre en otra pestaña)</span>
      </a>
      <p className="text-small text-text-muted">
        {directo ? `Se abre la web de ${oferta.tienda} con estas opciones ya elegidas.` : `Se abre la web de ${oferta.tienda}: allí tendrás que volver a marcar tus opciones.`}{" "}
        {fx !== 1 && "Precio convertido a euros: el cambio puede variar. "}{oferta.estimado && `Precio estimado: el final lo confirma ${oferta.tienda}. `}Opciones y precios de su web. <PriceChecked iso={c.read_at} />
      </p>
      {children}
    </section>
  );
}

/** Va al final de la página: se queda pegada abajo mientras el resumen no está a la vista */
export function BarraPrecio({ resumen }: { resumen: string }) {
  const { c, sel } = useConf();
  const euros = useEuros();
  const barra = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = document.getElementById(resumen);
    if (!el) return;
    const o = new IntersectionObserver(([e]) => barra.current?.classList.toggle("invisible", e.isIntersecting));
    o.observe(el);
    return () => o.disconnect();
  }, [resumen]);
  const p = precio(c, sel);
  return (
    <div ref={barra} className="invisible sticky bottom-0 z-20 flex items-center justify-between gap-2 bg-white border border-border px-2 py-1">
      <p><span className="eyebrow block">Tu precio</span><span className="font-display text-h4 num">{p ? `${p.desde ? "Desde " : ""}${euros(p.minor)}` : "—"}</span></p>
      <a href={`#${resumen}`} className="btn">Ver resumen</a>
    </div>
  );
}

/** Piezas de la ficha que dejan de valer al elegir otra, por el nombre del grupo del configurador */
const RUEDAS = ["wheels", "wheel_front", "wheel_rear", "rims"];
const CUBIERTAS = ["tyres", "tyre_front", "tyre_rear"];
const DISCOS = ["rotors", "rotor_front", "rotor_rear"];
const PIEZAS: Record<string, string[]> = {
  Ruedas: RUEDAS, Rueda: RUEDAS, Cubiertas: CUBIERTAS, Cubierta: CUBIERTAS, "Discos de freno": DISCOS,
  Manillar: ["handlebar"], "Manillar y potencia": ["handlebar", "stem"], "Manillar integrado (potencia/ancho)": ["handlebar", "stem"],
  Potencia: ["stem"], Sillín: ["saddle"], "Tija de sillín": ["seatpost"], Tija: ["seatpost"], Cassette: ["cassette"], Bielas: ["crankset"],
  Platos: ["chainring"], Cadena: ["chain"], "Horquilla de suspensión": ["fork"], Horquilla: ["fork"], "Cinta de manillar": ["grips"], Batería: ["battery"],
  Grupo: ["shifters", "rear_derailleur", "front_derailleur", "crankset", "cassette", "chain", "brakes", "brake_front", "brake_rear", "brake_levers", ...DISCOS],
};
/** «170 mm» o «50x34» es una medida de la misma pieza, no otra pieza */
const esPieza = (nombre: string) => /[a-záéíóú]{3,}/i.test(nombre);

/** Montaje completo: arriba, en coral, lo elegido; debajo, las piezas de serie que siguen valiendo */
export function MontajeElegido({ piezas }: { piezas: { role: string; label: string; description: string }[] }) {
  const { c, sel, serie } = useConf();
  const grupos = visibles(c, sel).filter((g) => sel[g.code]?.length);
  // Las piezas que publica la marca son las de su montaje de serie
  const deSerie = (g: Grupo) => g.options?.find((o) => o.default)?.code ?? serie[g.code]?.join();
  const fuera = new Set(
    grupos.filter((g) => sel[g.code].join() !== deSerie(g) && esPieza(nombres(g, sel))).flatMap((g) => PIEZAS[g.name] ?? []),
  );
  const filas = [
    ...grupos.map((g) => ({ k: g.code, label: g.name, texto: nombres(g, sel), tuya: true })),
    ...piezas.filter((p) => !fuera.has(p.role)).map((p, i) => ({ k: `${p.role}-${i}`, label: p.label, texto: p.description, tuya: false })),
  ];
  return (
    <>
      <p className="text-small border-t border-border px-2 py-1">En coral, lo que eliges arriba. El resto son las piezas de serie que publica la marca.</p>
      <dl className="m-0 lg:columns-2 lg:gap-0 lg:[column-rule:1px_solid_var(--ds-border)]">
        {filas.map((f) => (
          <div key={f.k} className="break-inside-avoid">
            <SpecRow label={f.label} className={f.tuya ? "shadow-[inset_6px_0_0_var(--color-choice)]" : ""}>{f.texto}</SpecRow>
          </div>
        ))}
      </dl>
    </>
  );
}

export function GeometriaElegida({ geometry }: { geometry: BikeDetail["geometry"] }) {
  const { c, sel } = useConf();
  const g = c.groups.find(esTalla);
  return <GeometryTable geometry={geometry} highlight={g && opcion(g, sel[g.code]?.[0])?.name} />;
}
