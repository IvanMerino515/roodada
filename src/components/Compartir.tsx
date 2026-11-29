"use client";

import { useState, useSyncExternalStore } from "react";

import { Icon } from "../../design-system/react";

/** El menú de compartir del sistema no cambia mientras la página está abierta: no hay nada a lo que suscribirse */
const sinCambios = () => () => {};

/**
 * Botones para compartir (28-11-2026). Son enlaces normales a cada red: no se carga ningún script de terceros, así
 * que no hay cookies ni hace falta permiso. Cada enlace lleva utm_source=<red> y utm_medium=compartir: el registro
 * de actividad apunta de dónde llega quien abre el enlace compartido.
 * En el móvil sale además «Compartir», que abre el menú del sistema (Instagram, mensajes, AirDrop…).
 */
export function Compartir({ url, titulo }: { url: string; titulo: string }) {
  // En el servidor no se sabe si el dispositivo tiene menú de compartir: sale tras cargar, si lo tiene
  const nativo = useSyncExternalStore(
    sinCambios,
    () => typeof navigator.share === "function",
    () => false,
  );
  const [copiado, setCopiado] = useState(false);

  const con = (red: string) => {
    const u = new URL(url);
    u.searchParams.set("utm_source", red);
    u.searchParams.set("utm_medium", "compartir");
    return u.toString();
  };
  const e = encodeURIComponent;
  const redes = [
    { nombre: "WhatsApp", href: `https://wa.me/?text=${e(`${titulo} ${con("whatsapp")}`)}` },
    { nombre: "Telegram", href: `https://t.me/share/url?url=${e(con("telegram"))}&text=${e(titulo)}` },
    { nombre: "X", href: `https://x.com/intent/post?text=${e(titulo)}&url=${e(con("x"))}` },
    { nombre: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${e(con("facebook"))}` },
    { nombre: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${e(con("linkedin"))}` },
  ];

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(con("enlace"));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // Sin permiso para el portapapeles: no pasa nada, el enlace sigue en la barra de direcciones
    }
  };

  const celda =
    "inline-flex items-center gap-1 min-h-6 px-2 border border-border -ml-px -mt-px eyebrow no-underline cursor-pointer bg-white hover:bg-accent hover:text-on-accent focus-inset transition-colors duration-200 ease-ds motion-reduce:transition-none";

  return (
    <div className="grid gap-1">
      <p className="eyebrow">Compartir</p>
      <ul className="flex flex-wrap list-none m-0 p-0 pl-px pt-px">
        {nativo && (
          <li>
            <button
              type="button"
              className={celda}
              onClick={() => navigator.share({ title: titulo, url: con("movil") }).catch(() => {})}
            >
              <Icon name="share" size={16} /> Compartir
            </button>
          </li>
        )}
        {redes.map((r) => (
          <li key={r.nombre}>
            <a href={r.href} target="_blank" rel="noopener noreferrer" className={celda}>
              {r.nombre}
              <span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </li>
        ))}
        <li>
          <a href={`mailto:?subject=${e(titulo)}&body=${e(`${titulo}\n\n${con("email")}`)}`} className={celda}>
            <Icon name="mail" size={16} /> Email
          </a>
        </li>
        <li>
          <button type="button" className={celda} onClick={copiar}>
            {copiado ? <Icon name="check" size={16} /> : null}
            {copiado ? "Copiado" : "Copiar enlace"}
          </button>
        </li>
      </ul>
      <p className="sr-only" aria-live="polite">{copiado ? "Enlace copiado" : ""}</p>
    </div>
  );
}
