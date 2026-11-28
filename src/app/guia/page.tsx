import type { Metadata } from "next";

import { BienvenidaGuia } from "@/components/BienvenidaGuia";
import { Guide } from "@/components/Guide";
import { JsonLd } from "@/components/JsonLd";
import { guiaJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  // «Qué bici comprar» y «recomendador» es lo que se busca (28-11-2026)
  title: "Recomendador de bicis: qué bici comprar según tu uso, tu altura y tu presupuesto",
  description:
    "Responde unas pocas preguntas y te decimos qué bicis te encajan, en qué talla y por qué, con datos reales de cada marca. Gratis y sin registrarte.",
  alternates: { canonical: "/guia" },
};

export default function GuidePage() {
  return (
    <div className="wrap pt-4 pb-8">
      <JsonLd data={guiaJsonLd()} />
      <BienvenidaGuia />
      <Guide />
    </div>
  );
}
