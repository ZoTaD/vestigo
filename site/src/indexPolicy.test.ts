import { describe, expect, it } from "vitest";
import { isIndexable } from "./indexPolicy";
import { renderHtml, type PrerenderPage } from "./prerender";

describe("isIndexable", () => {
  it("deja las pestañas, las portadas y las páginas de cada héroe", () => {
    for (const p of [
      "/en",
      "/es",
      "/en/deadlock/tier-list",
      "/en/deadlock/graves",
      "/en/deadlock/heroes/graves",
      "/en/deadlock/heroes/records/graves",
      "/en/deadlock/heroes/lane",
      "/en/deadlock/heroes/lane/dynamo",
      "/en/deadlock/builds/graves",
      "/en/deadlock/items/frenzy",
      "/en/deadlock/patches/2026-11-20",
      "/en/valheim/weapons/abyssal-harpoon",
      "/en/project-zomboid/traits/adrenaline-junkie",
      "/en/project-zomboid/items",
      "/en/cs2/cases/kilowatt-case",
      "/en/coh3/units/goon_gun_pit_us",
      "/en/coh2/commanders/x",
      "/en/aoe2/civilizations/aztecs",
    ]) {
      expect(isIndexable(p), p).toBe(true);
    }
  });

  it("saca las builds sueltas, los dúos y las fichas finas, en los dos idiomas", () => {
    for (const p of [
      "/en/deadlock/builds/graves/872212",
      "/es/deadlock/builds/graves/872212",
      "/en/deadlock/heroes/duos/seven",
      "/en/deadlock/heroes/lane/dynamo-vs-shiv",
      "/es/deadlock/heroes/lane/dynamo-vs-shiv",
      "/en/valheim/materials/abomination-trophy",
      "/en/valheim/building/adze",
      "/en/project-zomboid/items/12g-round",
      "/es/project-zomboid/objetos/12g-round",
      "/en/project-zomboid/recipes/add-cigarette-to-pack",
      "/en/stardew-valley/items/wild-horseradish",
      "/en/cs2/skins/ak-47-autoexec",
      "/en/cs2/players/910",
      "/en/coh3/weapons/88mm_at_gun_ak",
      "/en/coh2/units/x",
      "/en/coh1/maps/x",
      "/en/aoe2/technologies/x",
    ]) {
      expect(isIndexable(p), p).toBe(false);
    }
  });
});

describe("renderHtml con noindex", () => {
  const base = '<html lang="en"><head><title>x</title><meta name="description" content="x"><meta name="robots" content="index"></head><body><div id="root"></div></body></html>';
  const page: PrerenderPage = {
    path: "/en/deadlock/builds/graves/1",
    title: "t",
    description: "d",
    canonical: "https://vestigo.gg/en/deadlock/builds/graves/1",
    alternates: [],
    lang: "en",
    locale: "en_US",
    image: "https://vestigo.gg/og.png",
    ogType: "website",
    jsonLd: [],
  };

  it("pone una sola etiqueta robots cuando la página va fuera del índice", () => {
    const html = renderHtml(base, { ...page, noindex: true }, "Vestigo");
    expect(html.match(/<meta name="robots"[^>]*>/g)).toEqual(['<meta name="robots" content="noindex, follow">']);
  });

  it("no pone robots en las que se indexan", () => {
    expect(renderHtml(base, page, "Vestigo")).not.toContain('name="robots"');
  });
});
