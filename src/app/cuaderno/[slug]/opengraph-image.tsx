import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { CATEGORIAS, post, POSTS, SECCION } from "@/lib/cuaderno";

// Imagen para compartir cada post (WhatsApp, X, Facebook, LinkedIn…), 30-11-2026. Gemela de la portada automática
// (PortadaPost): fondo amarillo, la sección arriba, el título grande y el logotipo abajo. Si el post tiene foto, la
// foto ocupa la imagen y el título va en una franja debajo.
// ImageResponse no lee las variables CSS: colores copiados de design-system/tokens (amarillo editorial, textos, fondo).
const AMARILLO = "#FFC35C";
const TEXTO = "#373435";
const FONDO = "#EEE7E9";

export const alt = `${SECCION} de Roodada`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

const leer = (ruta: string) => readFile(join(process.cwd(), ruta));
const comoDataUrl = (buf: Buffer, tipo: string) => `data:${tipo};base64,${buf.toString("base64")}`;

export default async function Imagen({ params }: { params: Promise<{ slug: string }> }) {
  const p = post((await params).slug);
  const [extraBold, medium, logo] = await Promise.all([
    leer("assets/fonts/Poppins-ExtraBold.ttf"),
    leer("assets/fonts/Poppins-Medium.ttf"),
    leer("public/logo.png"),
  ]);
  const titulo = p?.titulo ?? SECCION;
  const etiqueta = p ? `${SECCION} · ${CATEGORIAS[p.categoria].nombre}` : "Roodada";
  const foto = p?.imagen ? comoDataUrl(await leer(`public${p.imagen.src}`), p.imagen.src.endsWith(".png") ? "image/png" : "image/jpeg") : null;
  // Títulos largos, letra más pequeña: que quepa en 3 líneas
  const cuerpo = titulo.length > 60 ? 60 : titulo.length > 40 ? 72 : 84;

  return new ImageResponse(
    foto ? (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: FONDO }}>
        <img src={foto} alt="" width={1200} height={450} style={{ objectFit: "cover" }} />
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", padding: "0 56px", color: TEXTO }}>
          <div style={{ fontFamily: "Poppins", fontWeight: 800, fontSize: 44, textTransform: "uppercase", lineHeight: 1.05, maxWidth: 860 }}>{titulo}</div>
          <img src={comoDataUrl(logo, "image/png")} alt="" width={192} height={48} />
        </div>
      </div>
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: AMARILLO,
          color: TEXTO,
          border: `2px solid ${TEXTO}`,
        }}
      >
        <div style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 26, letterSpacing: 2, textTransform: "uppercase" }}>{etiqueta}</div>
        <div style={{ fontFamily: "Poppins", fontWeight: 800, fontSize: cuerpo, textTransform: "uppercase", lineHeight: 1.02, maxWidth: 1040 }}>
          {titulo}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <img src={comoDataUrl(logo, "image/png")} alt="" width={224} height={56} />
          <div style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 26, letterSpacing: 2 }}>roodada.com</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Poppins", data: extraBold, weight: 800, style: "normal" },
        { name: "Poppins", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
