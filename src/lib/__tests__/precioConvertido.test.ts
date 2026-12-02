import { describe, expect, it } from "vitest";

import { priceLabel } from "../format";
import { convertedHelp } from "../priceOrigin";

describe("precio convertido a € (2-12-2026)", () => {
  it("la nota dice la moneda y el importe original, con el aviso del cambio y sin el cambio", () => {
    const t = convertedHelp({ currency: "USD", originalMinor: 429900 });
    expect(t).toContain("convertido a euros porque el proveedor vende en dólares estadounidenses (4.299 US$)");
    expect(t).toContain("El tipo de cambio puede haber variado en el momento de la consulta.");
    expect(t).not.toContain("1,0907");
    expect(convertedHelp({ currency: "GBP", originalMinor: 529900 })).toContain("libras esterlinas (5.299 £)");
  });

  it("en listados sale «Desde X €»", () => {
    expect(priceLabel({ priceCents: 394151, priceState: "convertido" })).toMatch(/^Desde 3\.94[12]/);
  });
});
