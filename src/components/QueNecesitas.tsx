"use client";

import { useState } from "react";

import { Guide } from "./Guide";
import { GuiaAccesorios } from "./GuiaAccesorios";
import type { Accesorio } from "@/lib/accesorios/tipos";

type Que = "bici" | "accesorio";

/**
 * Recomendador único (propuesta B del lienzo, decisión de Edgar 3-12-2026): primera pregunta «¿Qué necesitas hoy?»
 * con dos puertas, como la propuesta A de la portada. «Una bici» abre el recomendador de bicis de siempre (Guide, sin tocar);
 * «Un accesorio» abre el de accesorios (ciclocomputadores, luces y rodillos).
 */
export function QueNecesitas({ bicis, marcas, accesorios }: { bicis: string; marcas: string; accesorios: Accesorio[] }) {
  const [que, setQue] = useState<Que | null>(null);
  // La caja pulsada se pone oscura un momento antes de pasar a la siguiente pantalla (en el móvil no hay «hover»)
  const [pulsada, setPulsada] = useState<Que | null>(null);
  const elegir = (q: Que) => {
    setPulsada(q);
    setTimeout(() => setQue(q), 200);
  };

  // Sin accesorios publicados no hay nada que elegir: directo a la guía de bicis, como antes (sin clic de más)
  if (!accesorios.length) return <Guide />;
  if (que === "bici") {
    return (
      <div className="grid gap-3">
        <Volver onClick={() => setQue(null)} texto="Buscas una bici" />
        <Guide />
      </div>
    );
  }
  if (que === "accesorio") {
    return (
      <div className="grid gap-3">
        <Volver onClick={() => setQue(null)} texto="Buscas un accesorio" />
        <GuiaAccesorios productos={accesorios} />
      </div>
    );
  }

  return (
    <section aria-labelledby="pregunta" className="grid gap-3">
      <div className="grid gap-1">
        <span className="eyebrow">Recomendador · Paso 1</span>
        <h1 id="pregunta" tabIndex={-1} className="text-h1 uppercase">¿Qué necesitas hoy?</h1>
      </div>
      <div className="grid md:grid-cols-2 gap-2">
        <Puerta
          onClick={() => elegir("bici")}
          activa={pulsada === "bici"}
          eyebrow={`${bicis} bicis · ${marcas} marcas`}
          titulo="Bicicleta"
          subtitulo="Bianchi, Giant o incluso Winspace, te ayudamos a escoger"
          texto="Recomendador de bicicleta: según tus necesidades, te recomendamos una bicicleta."
          cta="Empezar con la bici"
        />
        <Puerta
          onClick={() => elegir("accesorio")}
          activa={pulsada === "accesorio"}
          eyebrow={`Ciclocomputadores · Luces${accesorios.some((a) => a.tipo === "rodillo") ? " · Rodillos" : " delanteras y traseras"}`}
          nuevo
          titulo="Accesorios"
          subtitulo="¿Voy a Garmin o pruebo Coospo o Magene? Te quitamos las dudas"
          texto="¿Te lías buscando el mejor ciclocomputador, la mejor luz o un radar? Te hacemos unas preguntas y te decimos cuál es el que mejor te encaja."
          cta="¿Qué accesorio necesitas?"
        />
      </div>
    </section>
  );
}

function Puerta({
  eyebrow, titulo, subtitulo, texto, cta, onClick, activa, nuevo,
}: { eyebrow: string; titulo: string; subtitulo: string; texto: string; cta: string; onClick: () => void; activa?: boolean; nuevo?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      // Blanca; oscura al pasar el ratón (ordenador) y al pulsarla (móvil: active + la elegida). Edgar, 3-12-2026
      className={`group grid content-between gap-4 min-h-[18rem] text-left border border-border p-2 md:p-3 cursor-pointer focus-inset transition-colors duration-150 ${
        activa ? "bg-[var(--ds-roodada-textos)] text-white" : "bg-white text-text"
      } hover:bg-[var(--ds-roodada-textos)] hover:text-white active:bg-[var(--ds-roodada-textos)] active:text-white`}
    >
      <span className="flex flex-wrap items-center gap-1">
        <span className="eyebrow">{eyebrow}</span>
        {nuevo && <span className="eyebrow bg-rebaja text-white px-0.5">Nuevo</span>}
      </span>
      <span className="grid gap-1">
        <span className="font-display text-display uppercase leading-none">{titulo}</span>
        <span className="font-display text-h4 text-balance">{subtitulo}</span>
      </span>
      <span>{texto}</span>
      <span className="eyebrow group-hover:underline">
        {cta} <span aria-hidden="true">→</span>
      </span>
    </button>
  );
}

function Volver({ onClick, texto }: { onClick: () => void; texto: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-1 text-small">
      <span className="eyebrow">{texto}</span>
      <button type="button" onClick={onClick} className="link cursor-pointer">
        <span aria-hidden="true">←</span> Cambiar
      </button>
    </p>
  );
}
