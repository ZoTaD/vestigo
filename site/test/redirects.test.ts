import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { redirectRules } from "../scripts/redirectRules.mjs";
import { ruleFor } from "../worker/redirects";
import { redirectsFile, type SitemapData } from "../src/sitemap";
import { GAME_GROUPS } from "../src/gameGroups";
import { parseRoute, routePath, type View } from "../src/route";

/**
 * Las redirecciones de producción (2026-12-11), con lo mismo que usa el Worker: las reglas de `netlify.toml` y las de
 * `redirectsFile`, traducidas como en `scripts/cloudflare.mjs`, sin compilar el sitio. El Worker sólo las mira
 * cuando no hay un archivo con esa dirección.
 */
const toml = readFileSync(new URL("../../netlify.toml", import.meta.url), "utf-8");
const { rules } = redirectRules(toml, redirectsFile({} as SitemapData));
const get = (path: string) => ruleFor(rules, path);

describe("los juegos que salieron van a la portada de su idioma", () => {
  for (const game of ["poe2", "d2r", "warframe", "rust", "terraria"]) {
    it(game, () => {
      for (const rest of ["", "/", "/algo", "/algo/ficha/otra", "/art/x.webp"]) {
        expect(get(`/${game}${rest}`), rest).toEqual({ status: 301, to: "/en" });
        expect(get(`/en/${game}${rest}`), rest).toEqual({ status: 301, to: "/en" });
        expect(get(`/es/${game}${rest}`), rest).toEqual({ status: 301, to: "/es" });
      }
    });
  }

  it("sin loops: las portadas no las toca ninguna regla", () => {
    for (const home of ["/en", "/es"]) expect(get(home)).toBeNull();
  });
});

describe("Company of Heroes y Age of Empires II sin idioma", () => {
  it("van a la versión en inglés, y de ahí no salen", () => {
    for (const game of ["coh3", "coh2", "coh1", "aoe2"]) {
      expect(get(`/${game}`)).toEqual({ status: 301, to: `/en/${game}` });
      expect(get(`/${game}/`)).toEqual({ status: 301, to: `/en/${game}` });
      expect(get(`/${game}/stats/x`)).toEqual({ status: 301, to: `/en/${game}/stats/x` });
      expect(get(`/en/${game}`)?.status).not.toBe(301);
      expect(routePath(parseRoute(`/en/${game}`))).toBe(`/en/${game}`);
    }
  });
});

describe("la página 404", () => {
  const html = readFileSync(new URL("../public/404.html", import.meta.url), "utf-8");
  const links = [...html.matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);

  it("enlaza los juegos del menú, y sólo esos", () => {
    const games = links.filter((l) => l.split("/").length > 2).map((l) => parseRoute(l).view);
    expect([...games].sort()).toEqual(GAME_GROUPS.flatMap((g) => g.games as View[]).sort());
  });
});

it("`redirectsFile` sólo manda la raíz de Deadlock a la tier list", () => {
  expect(redirectsFile({} as SitemapData)).toBe("/en/deadlock  /en/deadlock/tier-list  301\n/es/deadlock  /es/deadlock/tier-list  301\n");
  for (const g of ["poe2", "d2r", "warframe"]) expect(existsSync(new URL(`../public/${g}`, import.meta.url))).toBe(false);
});
