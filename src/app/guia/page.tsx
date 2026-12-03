import type { Metadata } from "next";

import { BienvenidaGuia } from "@/components/BienvenidaGuia";
import { JsonLd } from "@/components/JsonLd";
import { QueNecesitas } from "@/components/QueNecesitas";
import { getAccesorios } from "@/lib/accesorios/load";
import { getCatalog } from "@/lib/catalog/load";
import { aLaVenta } from "@/lib/landings";
import { guiaJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  // «Qué bici comprar» y «recomendador» es lo que se busca (28-11-2026)
  title: "Recomendador de bicis: qué bici comprar según tu uso, tu altura y tu presupuesto",
  description:
    "Responde unas pocas preguntas y te decimos qué bicis te encajan, en qué talla y por qué, con datos reales de cada marca. Gratis y sin registrarte.",
  alternates: { canonical: "/guia" },
};

const n = (v: number) => v.toLocaleString("es-ES", { useGrouping: "always" });

export default async function GuidePage() {
  // Mismo número que en toda la web: bicis a la venta (aLaVenta)
  const venta = aLaVenta(await getCatalog({ sizes: false }));
  const marcas = new Set(venta.map((b) => b.brandSlug)).size;
  // Si fallan los accesorios, el recomendador de bicis sigue funcionando
  const accesorios = await getAccesorios().catch(() => []);
  return (
    <div className="wrap pt-4 pb-8">
      <JsonLd data={guiaJsonLd()} />
      <BienvenidaGuia />
      {/* Primera pregunta: bici o accesorio (recomendador único, 3-12-2026) */}
      <QueNecesitas bicis={n(venta.length)} marcas={n(marcas)} accesorios={accesorios} />
    </div>
  );
}
