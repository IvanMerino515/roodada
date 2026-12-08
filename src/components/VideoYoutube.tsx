"use client";

import { useState } from "react";

/**
 * Vídeo de YouTube que no conecta con YouTube hasta que lo pulsas (3-12-2026): antes solo se ve la miniatura (de
 * i.ytimg.com, sin cookies) y un botón; al pulsarlo se carga el reproductor de youtube-nocookie.com, que no guarda
 * cookies hasta que se reproduce. Así no hace falta pedir permiso en el aviso de cookies (ver /cookies).
 * Si se cambia el dominio, cambiarlo también en la CSP (next.config.ts).
 */
export function VideoYoutube({ id, titulo, pie }: { id: string; titulo: string; pie?: React.ReactNode }) {
  const [activo, setActivo] = useState(false);
  return (
    <figure className="m-0 grid gap-1 my-1">
      <div className="relative aspect-video border border-border bg-text overflow-hidden">
        {activo ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={titulo}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setActivo(true)}
            className="group absolute inset-0 w-full h-full cursor-pointer focus-inset"
            aria-label={`Reproducir el vídeo: ${titulo}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de YouTube, sin pasar por el optimizador */}
            <img
              src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <span className="absolute inset-0 grid place-items-center">
              <span className="btn bg-surface text-text border border-text group-hover:bg-accent group-hover:text-on-accent">
                ▶ Ver el vídeo
              </span>
            </span>
          </button>
        )}
      </div>
      {pie && <figcaption className="text-small">{pie}</figcaption>}
    </figure>
  );
}
