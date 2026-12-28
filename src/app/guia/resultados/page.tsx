import type { Metadata } from "next";
import { FotoBici } from "@/components/FotoBici";
import Link from "next/link";
import { Suspense, ViewTransition } from "react";

import { BikeCard } from "@/components/BikeCard";
import { FilterRow, FilterSelect } from "@/components/FilterBar";
import { FilterForm } from "@/components/FilterForm";
import { LinkPending } from "@/components/LinkPending";
import { QualityBadge } from "@/components/QualityBadge";
import { CompareProvider, CompareToggle } from "@/components/Compare";
import { ContentEnter, ResultsSkeleton } from "@/components/Skeletons";
import { TrackEvent } from "@/components/TrackEvent";
import { alturaTramo, presupuestoTramo } from "@/lib/actividad/eventos";
import { getCatalog } from "@/lib/catalog/load";
import { eur, priceLabel } from "@/lib/format";
import { ORDEN_RESTO, ordenarResto, recommend, ROLE_LABELS, type OrdenResto, type Recommendation, type RequisitoInfo } from "@/lib/recommender";
import type { Scored } from "@/lib/recommender/score";
import {
  answersToSearch, CUESTAS, ELECTRIC, grupoFor, GRUPOS, GUARDAR, IMPRESCINDIBLES, KM_DIA, LEVELS, platoFor, PLATOS, MANDA, PRIORITIES, superior, TERRENOS, terrenosDe, usoLabel, parseAnswers, type Answers,
} from "@/lib/recommender/questions";

export const metadata: Metadata = {
  title: "Tus bicis recomendadas",
  robots: { index: false }, // cada combinación de respuestas es una URL distinta
};

export default function ResultsPage({ searchParams }: PageProps<"/guia/resultados">) {
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      {searchParams.then((sp) => (
        <ContentEnter>
          <Results params={sp} />
        </ContentEnter>
      ))}
    </Suspense>
  );
}

async function Results({ params }: { params: Record<string, string | string[] | undefined> }) {
  const answers = parseAnswers(params);
  if (!answers) {
    return (
      <div className="wrap grid-swiss py-8">
        <h1 className="col-span-4 md:col-span-6 font-display text-h2">Faltan respuestas</h1>
        <p className="col-span-4 md:col-span-6 mt-2">
          No hemos podido leer tus respuestas. <Link href="/guia" className="link">Vuelve a la guía</Link>.
        </p>
      </div>
    );
  }

  const { results, matched, resto, requisito } = recommend(await getCatalog(), answers);
  const shown = results.length;
  // Con pocas que encajen se añaden otras que no cumplen todo: no se cuentan como suyas (Edgar, 28-12-2026)
  const pasadas = results.filter((r) => r.overBudget).length;
  const incompletas = results.filter((r) => r.falta && !r.overBudget).length;
  const pocas = matched < shown || incompletas > 0;
  const suyas = pocas ? shown - pasadas - incompletas : shown;
  const query = answersToSearch(answers);

  return (
    <>
      {/* Presupuesto y altura en tramos, nunca la cifra exacta */}
      <TrackEvent
        key={query}
        nombre="resultados_mostrados"
        datos={{
          bicis: results.map((r) => r.bike.id),
          encajan: matched,
          nivel: answers.nivel,
          electrica: answers.electrica,
          uso: answers.uso,
          presupuesto: presupuestoTramo(answers.presupuesto),
          altura: alturaTramo(answers.altura),
          prioridades: answers.prioridades,
          manda: answers.manda ?? null,
          terreno: answers.terreno ?? null,
          terreno2: answers.terreno2 ?? null,
          imprescindibles: answers.imprescindibles ?? [],
          con_bici_actual: Boolean(answers.bici),
          requisito: requisito ? (requisito.nivel ? (requisito.relajado ? "relajado" : "cumple") : "ninguna") : null,
        }}
      />
      <div className="wrap grid-swiss gap-y-2 pt-4 pb-3 items-end">
        <h1 className="col-span-4 md:col-span-5 lg:col-span-8 text-display uppercase">
          {!shown ? "Sin resultados" : suyas === 0 ? "Ninguna encaja del todo" : suyas === 1 ? "Tu bici" : <>Tus <span className="num">{suyas}</span> bicis</>}
          {suyas < shown && <span className="block text-h3">{suyas ? "y " : ""}{shown - suyas === 1 ? "1 que se queda cerca" : `${shown - suyas} que se quedan cerca`}</span>}
        </h1>
        <p className="col-span-4 md:col-span-3 lg:col-span-4 text-small">
          {matched > shown
            ? `De ${matched} bicis que encajan contigo, estas son las ${shown} que mejor cumplen lo que nos has contado.`
            : `${matched || "Ninguna"} ${matched > 1 ? "bicis encajan" : "bici encaja"} con tus respuestas.`}{" "}
          {suyas < shown && `Añadimos ${[
            pasadas ? `${pasadas} que ${pasadas === 1 ? "se pasa" : "se pasan"} un poco de tu presupuesto` : "",
            incompletas ? `${incompletas} a ${incompletas === 1 ? "la" : "las"} que le${incompletas === 1 ? "" : "s"} falta algo de lo que marcaste` : "",
          ].filter(Boolean).join(" y ")}. `}
          Cada una con su papel, lo bueno y lo malo.
        </p>
      </div>

      <Summary answers={answers} />
      {requisito && <RequisitoAviso info={requisito} presupuesto={answers.presupuesto} />}

      {shown === 0 ? (
        <div className="wrap grid-swiss py-8">
          <p className="col-span-4 md:col-span-6 font-display text-h2">Ninguna bici encaja con todo.</p>
          <p className="col-span-4 md:col-span-6 mt-2">
            Prueba a subir el presupuesto, a cambiar si la quieres eléctrica, a revisar tu altura
            {answers.imprescindibles?.length || answers.grupo?.length || answers.platos || answers.descartar?.length ? " o a quitar algún imprescindible o descarte" : ""}.{" "}
            <Link href="/guia" className="link">Cambiar respuestas</Link>
          </p>
        </div>
      ) : (
        <CompareProvider>
          <ol className="wrap list-none my-0 py-2 grid grid-cols-[minmax(0,1fr)] gap-2">
            {results.map((r, i) => (
              // Llegan una tras otra: 80 ms entre cada una
              <li key={r.bike.id} className="llegar" style={{ animationDelay: `${i * 80}ms` }}>
                <Pick r={r} n={i + 1} href={`/bici/${r.bike.slug}?${query}`} top={i === 0} />
              </li>
            ))}
          </ol>
          {resto.length > 0 && (
            <Resto resto={resto} mostradas={shown} query={query} ver={Number(params.ver) || 0} orden={params.orden} marca={params.marca} infantil={answers.uso === "infantil"} presupuesto={answers.presupuesto} aMedias={requisito?.nivel === null} />
          )}
        </CompareProvider>
      )}
    </>
  );
}

/** Cuántas se enseñan de cada vez: llena filas de 2, 3 y 4 */
const TANDA = 24;

/**
 * Al final de la lista (Edgar, 28-12-2026): todas las demás que encajan, de más a menos encaje, sin salir de la página.
 * `ver` va en la dirección para que al volver de una ficha siga abierta. `aMedias`: ninguna cumple lo que define su respuesta.
 */
function Resto({ resto, mostradas, query, ver, orden: pedido, marca: pedida, infantil, presupuesto, aMedias }: {
  resto: Scored[]; mostradas: number; query: string; ver: number; orden?: string | string[]; marca?: string | string[]; infantil: boolean; presupuesto: number; aMedias: boolean;
}) {
  const n = resto.length;
  const otras = n === 1 ? "la otra" : `las otras ${n}`;
  if (ver <= 0) {
    return (
      <section aria-labelledby="mas-bicis" className="wrap py-2">
        <div className="bg-surface text-text border border-border p-2 md:p-4 grid lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-8 grid gap-1">
            <h2 id="mas-bicis" className="font-display text-h2 uppercase leading-none">¿Te has quedado con ganas de más?</h2>
            <p className="max-w-[60ch]">
              {mostradas === 1 ? "Esta es nuestra favorita para ti" : `Estas ${mostradas} son nuestra selección para ti`}, pero no {n === 1 ? "es la única" : "son las únicas"}: hay{" "}
              <strong className="font-semibold num">{n} {n === 1 ? "bici" : "bicis"} más</strong> hasta {eur(presupuesto * 100)} que{" "}
              {n === 1 ? "encaja" : "encajan"} con {aMedias ? "lo demás que nos has contado" : "tus preferencias"}. Sigue rodando y échales un ojo.
            </p>
          </div>
          <Link href={`/guia/resultados?${query}&ver=${TANDA}#todas`} className="btn btn-solid btn-lg w-full relative lg:col-span-4">
            Ver {otras} <span aria-hidden="true">↓</span>
            <LinkPending />
          </Link>
        </div>
      </section>
    );
  }
  // La nota calidad-precio no se enseña en las infantiles: tampoco se ordena por ella
  const ordenes = Object.entries(ORDEN_RESTO).filter(([k]) => !infantil || k !== "calidad");
  const orden = (ordenes.find(([k]) => k === pedido)?.[0] ?? "encaje") as OrdenResto;
  const marcas = new Map<string, number>();
  for (const r of resto) marcas.set(r.bike.brand, (marcas.get(r.bike.brand) ?? 0) + 1);
  const marca = typeof pedida === "string" && marcas.has(pedida) ? pedida : undefined;
  const filtradas = ordenarResto(resto, orden, marca);
  const lista = filtradas.slice(0, Math.ceil(ver / TANDA) * TANDA);
  const quedan = filtradas.length - lista.length;
  const mas = new URLSearchParams(query);
  if (marca) mas.set("marca", marca);
  if (orden !== "encaje") mas.set("orden", orden);
  mas.set("ver", String(lista.length + TANDA));
  const cerrar = (clase: string) => (
    <Link href={`/guia/resultados?${query}#mas-bicis`} replace className={`btn relative ${clase}`}>
      Cerrar la lista <span aria-hidden="true">×</span>
      <LinkPending />
    </Link>
  );
  return (
    <section id="todas" aria-labelledby="todas-titulo" className="wrap py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-border pt-2 pb-2">
        <h2 id="todas-titulo" className="font-display text-h2 uppercase leading-none">{n === 1 ? "La otra que te encaja" : <>Las otras <span className="num">{n}</span> que te encajan</>}</h2>
        {cerrar("")}
      </div>
      <div className="bg-white border-x border-border mb-2">
        <FilterForm action="/guia/resultados" auto>
          {[...new URLSearchParams(query)].map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <input type="hidden" name="ver" value={TANDA} />
          <FilterRow label="Filtrar y ordenar">
            <FilterSelect id="marca" name="marca" label="Marca" defaultValue={marca ?? ""} className="lg:border-b-0">
              <option value="">Todas ({n})</option>
              {[...marcas].sort(([a], [b]) => a.localeCompare(b, "es")).map(([m, c]) => <option key={m} value={m}>{m} ({c})</option>)}
            </FilterSelect>
            <FilterSelect id="orden" name="orden" label="Orden" defaultValue={orden} className="border-b-0 md:border-r-0">
              {ordenes.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </FilterSelect>
          </FilterRow>
          <noscript><button type="submit" className="btn w-full">Aplicar</button></noscript>
        </FilterForm>
      </div>
      <p role="status" className="sr-only">{filtradas.length} {filtradas.length === 1 ? "bici" : "bicis"}{marca && ` de ${marca}`}. Orden: {ORDEN_RESTO[orden]}</p>
      <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-1 md:gap-2 list-none m-0 p-0">
        {lista.map((r) => (
          <li key={r.bike.id}>
            <BikeCard bike={r.bike} href={`/bici/${r.bike.slug}?${query}`} corner={<CompareToggle slug={r.bike.slug} name={`${r.bike.brand} ${r.bike.name}`} />}>
              <p className="border-t border-border pt-1">Encaje <span className="num font-semibold">{r.score}/100</span></p>
            </BikeCard>
          </li>
        ))}
      </ul>
      {quedan > 0 && (
        <Link href={`/guia/resultados?${mas}`} replace scroll={false} className="btn btn-lg w-full mt-2 relative">
          Ver {Math.min(TANDA, quedan)} más <span className="num">({lista.length} de {filtradas.length})</span>
          <LinkPending />
        </Link>
      )}
      {cerrar("w-full mt-1")}
    </section>
  );
}

/** Una recomendación: número, foto, datos y acciones, y a favor / en contra. La primera, en color. */
function Pick({ r, n, href, top }: { r: Recommendation; n: number; href: string; top: boolean }) {
  const name = `${r.bike.brand} ${r.bike.name}`;
  return (
    <article className={`casilla grid lg:grid-cols-12 border border-border ${top ? "bg-choice text-on-choice" : "bg-white"}`} aria-labelledby={`pick-${r.bike.id}`}>
      <div className="lg:col-span-4 grid grid-cols-[auto_1fr] border-b lg:border-b-0 lg:border-r border-border">
        <p className="font-display text-h1 num leading-none p-2 border-r border-border" aria-hidden="true">{String(n).padStart(2, "0")}</p>
        <Link href={href} tabIndex={-1} aria-hidden="true" className="bg-white flex items-center justify-center p-2">
          <ViewTransition name={`foto-${r.bike.id}`} share="foto-bici" default="none">
            <FotoBici src={r.bike.imageUrl} bici={r.bike.id} alt="" width={600} height={400} sizes="(min-width: 1024px) 25vw, 80vw" className="product w-full h-auto object-contain" preload={n <= 2} />
          </ViewTransition>
        </Link>
      </div>

      <div className="lg:col-span-4 p-2 md:p-3 grid gap-2 content-start border-b lg:border-b-0 lg:border-r border-border">
        {/* El papel de la bici en la lista y por qué está */}
        <p className={`eyebrow w-fit px-1 py-0.5 ${top ? "bg-white text-on-choice" : "bg-accent text-on-accent"}`}>
          {ROLE_LABELS[r.role]}{!r.falta && <> · <span className="num">{r.score}/100</span></>}
        </p>
        <p className="text-small">{r.why}</p>
        <h2 id={`pick-${r.bike.id}`} className="font-display text-h3 uppercase leading-tight">
          <span className="block eyebrow normal-case">{r.bike.brand}</span>
          {r.bike.name}
        </h2>
        <p className="flex items-baseline justify-between gap-2 border-t border-border pt-1">
          <span className="font-display text-h3 num">{priceLabel(r.bike)}</span>
          <QualityBadge bike={r.bike} />
        </p>
        <div className="grid gap-1">
          <Link href={href} className="btn btn-solid w-full relative">
            Por qué es para ti <span aria-hidden="true">→</span>
            <LinkPending />
          </Link>
          <a href={`/ir/${r.bike.slug}`} rel="sponsored nofollow noopener" target="_blank" className="btn w-full">
            Web oficial de {r.bike.brand} <span aria-hidden="true">↗</span>
            <span className="sr-only">(se abre en otra pestaña)</span>
          </a>
          <div className="border border-border w-fit">
            <CompareToggle slug={r.bike.slug} name={name} />
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 p-2 md:p-3 grid gap-3 content-start text-small">
        <section aria-label={`A favor de ${name}`}>
          <h3 className="eyebrow mb-1">A favor</h3>
          <ul className="grid gap-1 list-none m-0 p-0">
            {r.pros.map((p) => (
              <li key={p} className="grid grid-cols-[auto_1fr] gap-1"><span aria-hidden="true">+</span>{p}</li>
            ))}
          </ul>
        </section>
        {r.cons.length > 0 && (
          <section aria-label={`En contra de ${name}`}>
            <h3 className="eyebrow mb-1">En contra</h3>
            <ul className="grid gap-1 list-none m-0 p-0">
              {r.cons.map((c) => (
                <li key={c} className="grid grid-cols-[auto_1fr] gap-1"><span aria-hidden="true">−</span>{c}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}

/**
 * Lo que define tu respuesta (plegable, de carga, el recorrido de tu tipo de montaña…) y no se cumple: lo decimos
 * claro, con desde cuánto hay y, si la querías eléctrica, cuántas sin motor sí lo cumplen.
 */
function RequisitoAviso({ info, presupuesto }: { info: RequisitoInfo; presupuesto: number }) {
  if (info.nivel && !info.relajado) return null;
  if (info.nivel && info.relajado) {
    return (
      <div className="wrap py-2">
        <p className="text-small border-l-2 border-border pl-1 m-0 max-w-[65ch]">
          Hay pocas plegables de tu talla en tu presupuesto: también te enseñamos bicis normales de 13 kg o menos, que se
          pueden subir en brazos.
        </p>
      </div>
    );
  }
  const { desde, sinMotor } = info.aviso ?? { desde: null, sinMotor: null };
  return (
    <div className="wrap py-2">
      <div role="status" className="border border-border bg-surface p-2 grid gap-1 max-w-[80ch]">
        <p className="m-0 font-display text-h4 uppercase">Ninguna bici {info.label} de tu talla hasta {eur(presupuesto * 100)}</p>
        <p className="m-0 text-small">
          {desde ? `La primera cuesta ${eur(desde.priceCents)}: ${desde.name}${desde.peso ? `, ${desde.peso}` : ""}. ` : "No tenemos ninguna de tu talla. "}
          {sinMotor
            ? `Sin motor sí hay ${sinMotor.n} en tu presupuesto: la más barata, ${sinMotor.name}, por ${eur(sinMotor.priceCents)}. `
            : ""}
          Abajo tienes las que mejor encajan con lo demás que nos has contado, aunque no cumplan esto.
        </p>
        <Link href="/guia" className="link text-small w-fit">Cambiar respuestas</Link>
      </div>
    </div>
  );
}

/** Tus respuestas, como la barra de filtros del catálogo. */
function Summary({ answers: a }: { answers: Answers }) {
  // [etiqueta, valor, valor que se entiende sin etiqueta (la línea de móvil)]
  type Item = [string, string, string?];
  const items: Item[] = [
    ["Roodador", LEVELS[a.nivel].label.replace("Roodador ", ""), LEVELS[a.nivel].label],
    ...(a.uso === "infantil" ? [] : [["Eléctrica", ELECTRIC[a.electrica], MOBILE_ELECTRIC[a.electrica]] as Item]),
    ["Hasta", eur(a.presupuesto * 100), `Hasta ${eur(a.presupuesto * 100)}`],
    ["Uso", usoLabel(a.uso, a.nivel)],
    ["Altura", `${a.altura} cm`, `Mides ${a.altura} cm`],
    ...(a.entrepierna ? [["Entrepierna", `${a.entrepierna} cm`, `entrepierna ${a.entrepierna} cm`] as Item] : []),
    ...(a.prioridades.length ? [["Prioridad", a.prioridades.map((p) => PRIORITIES[p].label).join(", ")] as Item] : []),
    ...(a.manda ? [["Pesa más", MANDA[a.manda].label] as Item] : []),
    ...(a.km ? [["Al día", KM_DIA[a.km].label] as Item] : []),
    ...(a.cuestas ? [["Cuestas", CUESTAS[a.cuestas]] as Item] : []),
    ...(a.guardar ? [["Guardar", GUARDAR[a.guardar].label] as Item] : []),
    ...(a.salida ? [["Por salida", `${a.salida} km`, `${a.salida} km por salida`] as Item] : []),
    ...(a.bici ? [["Tu bici", "Comparada con la tuya", "Comparada con tu bici"] as Item] : []),
    ...(a.mibici ? [["Tu bici", a.mibici, `Comparada con tu ${a.mibici}`] as Item] : []),
    ...(a.stack && a.reach ? [["Geometría", `${a.stack} / ${a.reach} mm`, `Stack ${a.stack} / reach ${a.reach}`] as Item] : []),
    ...(terrenosDe(a).length ? [["Terreno", terrenosDe(a).map((t) => TERRENOS[t].label).join(" + ")] as Item] : []),
    ...((a.imprescindibles ?? []).length || grupoFor(a).length
      ? [["Imprescindible", [...(a.imprescindibles ?? []).map((k) => IMPRESCINDIBLES[k]), ...grupoFor(a).map((k) => `${GRUPOS[k].label}${superior(k) ? " o superior" : ""}`)].join(", ")] as Item]
      : []),
    ...(platoFor(a) ? [["Platos", PLATOS[platoFor(a)!].label, `Platos: ${PLATOS[platoFor(a)!].label.toLowerCase()}`] as Item] : []),
    ...((a.descartar ?? []).length ? [["Descartadas", `${a.descartar!.length} marcas`] as Item] : []),
  ];
  // En móvil, una línea de valores ("Novato · 1.500 € · Ciudad…") para no empujar las bicis bajo el pliegue;
  // desde lg, la barra con etiqueta y valor como la de filtros del catálogo
  return (
    <div className="border-y border-border flex items-stretch">
      <dl className="flex-1 flex flex-wrap items-center gap-x-1 px-2 py-1 m-0 lg:gap-0 lg:p-0">
        {items.map(([k, v, alone], i) => (
          <div key={k} className="flex items-center gap-1 lg:min-h-6 lg:px-2 lg:border-r border-border">
            <dt className="eyebrow sr-only lg:not-sr-only">{k}:</dt>
            <dd className="m-0 eyebrow">
              <span className="lg:hidden">{alone ?? v}</span>
              <span className="hidden lg:inline">{v}</span>
              {i < items.length - 1 && <span aria-hidden="true" className="lg:hidden"> ·</span>}
            </dd>
          </div>
        ))}
      </dl>
      <Link href="/guia" className="eyebrow flex items-center justify-center text-center min-h-6 px-2 bg-accent text-on-accent hover:underline">
        Cambiar<span className="sr-only lg:not-sr-only">&nbsp;respuestas</span>
      </Link>
    </div>
  );
}

const MOBILE_ELECTRIC: Record<keyof typeof ELECTRIC, string> = { si: "Eléctrica", no: "Sin motor", igual: "Eléctrica o no" };
