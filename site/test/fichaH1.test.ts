/**
 * Un solo `<h1>` por página, y en una ficha es el nombre de lo que se mira (auditoría SEO del 2026-10-11): con el
 * título de la pestaña como h1, Google veía miles de fichas con el mismo encabezado.
 * Se renderiza con la entrada del build (`renderApp`), que es el HTML que lee el buscador.
 */
import { describe, expect, it } from "vitest";
import { renderApp } from "../src/entry-server";
import { parseRoute } from "../src/route";

const h1s = (html: string) => [...html.matchAll(/<h1[^>]*>(.*?)<\/h1>/gs)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
const render = (path: string) => renderApp(parseRoute(path));

describe("el h1 de una ficha es su nombre", () => {
  it("Deadlock: la ficha de un objeto lleva su nombre y la tier list deja de ser h1", async () => {
    const html = await render("/en/deadlock/items/frenzy");
    expect(h1s(html)).toEqual(["Frenzy"]);
    expect(html).toMatch(/<p class="sechead-title">/);
    expect(h1s(await render("/en/deadlock/items"))).toHaveLength(1);
    expect(await render("/en/deadlock/items")).toMatch(/<h1 class="sechead-title">/);
  });
});

describe("el aviso de no afiliación del pie sigue al juego", () => {
  it("Valheim nombra a Iron Gate y no a Valve", async () => {
    for (const lang of ["en", "es"]) {
      const html = await render(`/${lang}/valheim`);
      expect(html).toContain("Iron Gate");
      expect(html).not.toContain("Valve Corporation");
    }
  });
});
