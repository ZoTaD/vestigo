import { parseRoute, type Route } from "./route";

/**
 * Qué páginas le pedimos a Google que indexe (2026-12-09).
 *
 * Con un dominio nuevo y pocos enlaces de afuera, miles de fichas parecidas hacen que
 * Google no visite casi ninguna, tampoco las que importan.
 * Las que no pasan esta regla salen del sitemap y llevan `noindex, follow` en el
 * prerender. Siguen publicadas y sus enlaces se siguen, así que nada da 404 y Google
 * igual llega desde ellas a las páginas que sí importan.
 *
 * Sale lo fino o repetido: cada build suelta de Deadlock (cambian todos los días y le
 * pelean "<héroe> build" a la página del héroe), los dúos por héroe, los cruces de línea
 * de a dos (la página de línea de cada héroe sigue), y las fichas de
 * cientos o miles de cosas de los otros juegos (objetos, recetas, skins, armas…). Para
 * que una vuelva, se saca de acá.
 *
 * Ver `docs/plans/2026-12-09-seo-indexacion.md`.
 */
const NOINDEX_DETAIL: { [K in Route["view"]]?: (r: Route) => boolean } = {
  // `/builds/<héroe>/<id>` (la de un héroe solo, `/builds/<héroe>`, sigue), `/heroes/duos/<héroe>` y
  // `/heroes/lane/<a>-vs-<b>`.
  deadlock: (r) =>
    (r.dlSection === "builds" && !!r.detail?.includes("/")) ||
    (r.dlSection === "heroes" && !!r.detail && (r.detail.startsWith("duos/") || /^lane\/.+-vs-/.test(r.detail))),
  valheim: (r) => r.vhSection === "materials" || r.vhSection === "building",
  zomboid: (r) => r.pzSection === "items" || r.pzSection === "recipes",
  stardew: (r) => r.sdSection === "items",
  cs2: (r) => r.c2Section === "skins" || r.c2Section === "players",
  // CoH3: fuera las armas. CoH2 y CoH1 (juegos viejos): quedan sólo comandantes y doctrinas.
  coh3: (r) => r.c3Section === "weapons" || (!!r.cohGame && r.cohGame !== "coh3" && (r.c3Section === "units" || r.c3Section === "maps")),
  aoe2: (r) => r.a2Section === "technologies",
};

/** Si una dirección va al sitemap y se deja indexar. Las pestañas y portadas siempre. */
export function isIndexable(path: string): boolean {
  const route = parseRoute(path);
  if (!route.detail) return true;
  return !NOINDEX_DETAIL[route.view]?.(route);
}
