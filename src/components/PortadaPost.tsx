import Image from "next/image";

import { CATEGORIAS, SECCION, type Post } from "@/lib/cuaderno";

/**
 * Portada automática de un post sin foto (30-11-2026): rótulo grande sobre el amarillo editorial, como las piezas de
 * Instagram de Explicado fácil. Es HTML, no una imagen: nítida a cualquier tamaño y sin peso. La imagen para compartir
 * en redes es su gemela en PNG (src/app/cuaderno/[slug]/opengraph-image.tsx).
 */
export function PortadaPost({ post }: { post: Post }) {
  return (
    <div
      aria-hidden="true"
      className="aspect-video bg-surface text-text border border-border p-2 flex flex-col justify-between overflow-hidden"
    >
      <p className="eyebrow">
        {SECCION} · {CATEGORIAS[post.categoria].nombre}
      </p>
      <p className="font-display text-h2 uppercase leading-none text-balance">{post.rotulo}</p>
      <Image src="/logo.png" alt="" width={128} height={32} className="h-3 w-auto self-start" />
    </div>
  );
}
