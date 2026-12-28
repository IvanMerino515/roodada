// Webs desde las que se sirven las fotos de las bicis (fotos enlazadas desde cada marca; ninguna bloquea
// el hotlink, comprobado el 2026-10-11). Lo usan el optimizador de imágenes (next.config.ts), la CSP
// (img-src, porque las .avif y .svg se cargan sin optimizar) y scripts/comprobar-fotos.mts.
//
// Seguridad (auditoría del 25-11-2026, M2): en los dominios COMPARTIDOS por muchas empresas (Shopify,
// Google Cloud, Storyblok…) se permite solo la ruta de nuestras marcas. Si no, cualquiera con una
// tienda Shopify podría servir sus imágenes desde roodada.com/_next/image y agotar la cuota del plan.
//
// Al añadir una marca: ejecutar `npx tsx --env-file=.env.local scripts/comprobar-fotos.mts`, que dice qué
// web o ruta falta aquí. Si es un dominio compartido, añadir solo la ruta de la marca en `rutas`.

export type WebFotos = { host: string; rutas?: string[] };

export const FOTOS: WebFotos[] = [
  // Webs propias de cada marca: se permite cualquier ruta
  { host: "bhbikes.b-cdn.net" },
  { host: "resources.specialized.com" },
  { host: "media.trekbikes.com" },
  { host: "contents.mediadecathlon.com" },
  { host: "merida-cdn.m-c-g.net" },
  { host: "www.orbea.com" },
  { host: "dma.canyon.com" },
  { host: "www.canyon.com" },
  { host: "www.bianchi.com" },
  { host: "www.cannondale.com" },
  { host: "static.scott-sports.com" },
  { host: "file.cube.eu" },
  { host: "www.cervelo.com" },
  { host: "es.bmc-switzerland.com" },
  { host: "www.santacruzbicycles.com" },
  { host: "images2.giant-bicycles.com" },
  { host: "berriabikes.com" },
  { host: "conorbikes.com" },
  { host: "cdn.mondraker.com" },
  { host: "www.ktm-bikes.at" },
  { host: "images.cyclingfactory.be" },
  { host: "wilier-cdn.thron.com" },
  { host: "api.wilier.com" },
  { host: "www.commencal.com" },
  { host: "cdn.rosebikes.de" },
  { host: "storage.rosebikes.com" },
  { host: "www.bike-discount.de" },
  { host: "www.lookcycle.com" },
  { host: "www.yt-industries.com" },
  { host: "kdnsbikes.com" },
  { host: "www.stevensbikes.de" },
  { host: "www.elvesbikes.co.uk" },
  { host: "resource.pon.bike" }, // Gazelle
  { host: "es-eu.wahoofitness.com" }, // Wahoo
  { host: "res.garmin.com" }, // Garmin
  { host: "es.magene.com" }, // Magene
  { host: "sigma.bike" }, // Sigma
  { host: "www.winspace.cc" }, // Winspace
  { host: "images.pondigital.solutions" }, // BBB
  { host: "magicshine-shop.com" }, // Magicshine
  { host: "bumm.de" }, // Busch & Müller (luces)
  { host: "i02.appmifile.com" }, // Xiaomi (relojes)
  { host: "i05.appmifile.com" }, // Xiaomi (relojes)
  // Dominios compartidos: solo la ruta de cada marca
  {
    host: "cdn.shopify.com",
    rutas: [
      "/s/files/1/0665/9155/5735", // Kona
      "/s/files/1/0747/5861/9183", // Lapierre
      "/s/files/1/0965/1126/3068", // Haibike
      "/s/files/1/0982/3636/7126", // Ghost
      "/s/files/1/0568/3668/5907", // Sava
      "/s/files/1/0550/7858/4542", // Pivot
      "/s/files/1/0722/4360/9902", // 3T
      "/s/files/1/0828/8980/2039", // Colnago
      "/s/files/1/0690/0383/7664", // Avenger
      "/s/files/1/0912/6101/0215", // Winspace
      "/s/files/1/0995/9846/7411", // Lazer
      "/s/files/1/0652/6920/3105", // Hammerhead (SRAM)
      "/s/files/1/0714/6687/7176", // Bryton
      "/s/files/1/0859/6861/7790", // iGPSPORT
      "/s/files/1/0636/7749/7600", // Coospo
      "/s/files/1/0043/1246/5494", // Lezyne
      "/s/files/1/0413/9597/8398", // Cycplus
      "/s/files/1/0653/6773/6560", // Knog
      "/s/files/1/0924/4311/5864", // Lupine
      "/s/files/1/1550/7393", // See.Sense
      "/s/files/1/0549/0629/0211", // Ravemen
      "/s/files/1/0842/9112", // Rockbros (tienda global rockbros.com)
      "/s/files/1/0315/2222", // NiteRider
      "/s/files/1/0856/2760", // Exposure
      "/s/files/1/0658/6836", // Moon
      "/s/files/1/0096/7530/9156", // CBK
      "/s/files/1/1076/0968/6358", // Bianchi
      "/s/files/1/0978/0169/9702", // Withings
      "/s/files/1/1036/9777/6981", // Look
      "/s/files/1/0489/7642/9207", // Amazfit
      "/s/files/1/0651/4992/7604", // Mibro (relojes)
      "/s/files/1/0960/8449/2651", // ThinkRider
    ],
  },
  { host: "cdn.olightstore.es", rutas: ["/image"] }, // Olight España
  { host: "www.polar.com", rutas: ["/img/cms"] }, // Polar (relojes)
  { host: "www.suunto.com", rutas: ["/globalassets/productimages", "/globalassets/product-pages", "/contentassets"] }, // Suunto (relojes): las fotos de Race 3S, Run 2 y algunas principales van en product-pages y contentassets
  { host: "storage.googleapis.com", rutas: ["/argon18craft"] }, // Argon 18
  { host: "a.storyblok.com", rutas: ["/f/263970"] }, // Colnago
  { host: "cdn11.bigcommerce.com", rutas: ["/s-socd7uniqk", "/s-y6rxtt0m81"] },
  { host: "embed.widencdn.net", rutas: ["/img/dorelrl"] }, // Cannondale (Dorel)
  { host: "media.ffycdn.net", rutas: ["/eu/moustache-bikes"] }, // Moustache
  { host: "lh3.googleusercontent.com" }, // Google / Fitbit (relojes)
  { host: "img02.honorfile.com", rutas: ["/eu/es/honor/pms/product"] },
  { host: "api.elite-it.com" }, // Elite
  { host: "zycle.eu" }, // Zycle // Honor (relojes)
  { host: "static.magene.com" }, // Magene (rodillos)
  { host: "en.minoura.jp" }, // Minoura
];

/** Patrones para images.remotePatterns de Next: «/ruta/**» en los compartidos.
 * Next admite como mucho 50 patrones (error «Array must contain at most 50 element(s)», 2-12-2026): por eso
 * va UN patrón por web y, si tiene varias rutas, juntas con llaves «{ruta1,ruta2}/**» (picomatch, el mismo
 * que usa Next; probado: solo pasan esas carpetas completas, igual que antes). */
export const remotePatterns = [
  // Las webs sin ruta van juntas en un solo patrón, para no pasar de los 50 de Next
  { protocol: "https" as const, hostname: `{${FOTOS.filter((f) => !f.rutas).map((f) => f.host).join(",")}}` },
  ...FOTOS.flatMap(({ host, rutas }) =>
    rutas
      ? [{ protocol: "https" as const, hostname: host, pathname: rutas.length === 1 ? `${rutas[0]}/**` : `{${rutas.join(",")}}/**` }]
      : [],
  ),
];

/** ¿Se puede mostrar esta foto? (misma regla que remotePatterns) */
export function fotoPermitida(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const web = FOTOS.find((f) => f.host === u.hostname);
  if (!web) return false;
  return !web.rutas || web.rutas.some((r) => u.pathname.startsWith(`${r}/`));
}
