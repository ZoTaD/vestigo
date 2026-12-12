import { QUESTION_SLUGS } from "./deadlockQuestionSlugs";
import type { RustPage } from "./rust/sitemapPages";
import { DLE_RANKING_OPEN } from "./dle/modes";
import { isIndexable } from "./indexPolicy";
import { AOE2_OCULTO } from "./gameGroups";
import { LANGS, DEADLOCK_PAGES, D2R_SECTIONS, POE2_SECTIONS, PZ_DETAIL_SECTIONS, PZ_DETAILS_PENDING, PZ_PUBLISHED,PZ_SEGMENT, RUST_PUBLISHED, RUST_SEGMENT, STARDEW_DETAIL_SECTIONS, STARDEW_PUBLISHED, STARDEW_SEGMENT, WF_DETAIL_SECTIONS, WF_PUBLISHED, WF_SEGMENT, CS2_SEGMENT, CS2_SECTIONS, CS2_DETAIL_SECTIONS, COH3_SEGMENT, COH3_SECTIONS, cohTabs, AOE2_SEGMENT, AOE2_SECTIONS, TERRARIA_PUBLISHED, TERRARIA_SEGMENT, SITE_ORIGIN, VALHEIM_TABS, CALC_TOOLS, parseRoute, routePath, slugify, type D2rTab, type PzTab, type ValheimTab } from "./route";

/**
 * The list of addresses we ask Google to crawl.
 *
 * Written as a pure function over the pipeline's own output rather than a file
 * kept by hand: a catalog change rewrites the data, and a sitemap that still
 * lists last patch's heroes is worse than none at all.
 *
 * It takes the data as arguments instead of importing it so the build script
 * can call it from Node — where the app's `@deadlock` alias does not exist —
 * while the tests call it with the real files. `sitemap.test.ts` checks the
 * slugs it produces against the ones the running app uses, so the two cannot
 * drift.
 *
 * Las direcciones de TFT (pestañas, bandas, unidades, ítems y comps) salieron
 * de acá el 2026-09-15 junto con el juego; `netlify.toml` las contesta con 301
 * a la portada para que Google las saque del índice.
 */

interface Localized {
  en: string;
}

/** Una edición de Vestigo News, tal como la lista `data/news.json`. */
export interface NewsEntry {
  /** La fecha de publicación, YYYY-MM-DD: es su dirección. */
  slug: string;
  /** "09-16-2026 Update". */
  title: string;
  date: string;
  headline?: string;
  score: { nerf: number; buff: number; mixed: number; fix: number };
}

/**
 * Lo que el sitemap necesita de Path of Exile 2 (2026-09-23): las ligas de la
 * economía, las fichas de la enciclopedia y las ediciones del diario de
 * parches, tal como las escriben los pipelines de `games/poe2`.
 */
export interface Poe2SitemapData {
  /** La primera es la de por defecto, que ya es `/poe2` a secas. */
  leagues: { slug: string; name: string }[];
  /** Cada ficha, con su id `<cat>/<slug>`, que es su dirección. */
  entries: { id: string; cat: string; en: string; es: string }[];
  editions: { slug: string; version: string; date: string; title: { en: string; es: string | null } }[];
}

/**
 * Lo que el sitemap necesita de Valheim (2026-09-24): las fichas del índice
 * de la sección y las ediciones de la Crónica, tal como las escriben
 * `games/valheim/pipeline/site.py` y `patches.py`.
 */
export interface ValheimSitemapData {
  entries: { slug: string; tab: ValheimTab; en: string; es: string }[];
  editions: { slug: string; version: string; date: string; title: { en?: string; es?: string } }[];
}

/**
 * Lo que el sitemap necesita de Diablo II (2026-09-29): el `meta.json` que
 * escribe `games/d2r/tools/extract.py`, más los índices de fichas (la wiki y los
 * jefes de la calculadora de drops) y los parches resumidos.
 */
export interface D2rSitemapData {
  build: string;
  patch: string;
  /** Cuándo cambiaron los datos de verdad (el extractor no la mueve si no cambió nada). */
  extractedAt: string;
  /**
   * Las fichas, con su pestaña: las de la wiki (`wiki/index.json`: runas, palabras rúnicas, únicos, conjuntos y clases) y
   * las de los jefes y superúnicos de la calculadora de drops (`drops/index.json`).
   */
  index?: { sec: D2rTab; id: string; en: string; es: string }[];
  /** Los parches resumidos (`patches/index.json`), con su fecha: es su `lastmod`. */
  patches?: { slug: string; version: string; date: string }[];
}

/** Lo que el sitemap necesita de Terraria (2026-10-12): `meta.json` y las fichas de `site/list.json` con sus nombres. */
export interface TerrariaSitemapData {
  version: string;
  generatedAt: string;
  /** Slug inglés, nombres y qué tiene la ficha (1 se fabrica, 2 se usa, 4 lo sueltan). */
  items?: { slug: string; en: string; es: string; has: number }[];
  /** Las versiones de Parches (`patches/index.json`): slug y número de versión. */
  patches?: { slug: string; v: string }[];
}

/**
 * Lo que el sitemap necesita de Stardew Valley (2026-10-22): `meta.json`, los objetos de `site/list.json` con sus
 * nombres y los aldeanos de `villagers.json`. Lo arma `stardew/sitemapData.ts`, que además anota los slugs en español.
 */
export interface StardewSitemapData {
  version: string;
  generatedAt: string;
  /** Slug inglés, nombres y qué tiene la ficha (los bits `HAS` de `stardew/data.ts`: 1 regalos, 2 paquetes, 4 máquinas, 8 recetas…). */
  items?: { slug: string; en: string; es: string; has: number }[];
  /** Los aldeanos con ficha: slug inglés y nombres. */
  villagers?: { slug: string; en: string; es: string }[];
  /** Los monstruos con ficha en Minas y combate (`mines.json`): slug inglés y nombres. */
  monsters?: { slug: string; en: string; es: string }[];
}

/**
 * Lo que el sitemap necesita de Warframe (2026-10-27): el sello de `meta.json` y la lista de cada pestaña con ficha (slug
 * inglés y nombres). Lo arma `warframe/sitemapData.ts`, que además anota los slugs en español.
 */
export interface WarframeSitemapData {
  generatedAt?: string;
  arsenal?: { slug: string; en: string; es: string }[];
  /** Los nombres van sin la palabra "Relic"/"Reliquia". */
  relics?: { slug: string; en: string; es: string }[];
  farming?: { slug: string; en: string; es: string }[];
  /** `arcane`: es un arcano y no un mod. */
  mods?: { slug: string; en: string; es: string; arcane?: true }[];
  /** Los nodos del mapa estelar, con su planeta y su tipo de misión (en inglés), que el título nombra. */
  "star-chart"?: { slug: string; en: string; es: string; planet: [en: string, es: string]; type: string }[];
  /** Fichas de mods que cambiaron de dirección (`mods/moved.json`): slug viejo -> nuevo, por idioma. */
  modsMoved?: { en: Record<string, string>; es: Record<string, string> };
}

/** Lo que el sitemap necesita de CS2 (2026-11-03): el sello del catálogo y cada ficha (nombre en inglés en los dos idiomas). */
export interface Cs2SitemapData {
  generatedAt?: string;
  skins: { slug: string; name: string }[];
  cases: { slug: string; name: string }[];
  collections: { slug: string; name: string }[];
  /** Las ediciones de Parches (etapa 5): `patches/index.json`. */
  patches?: { slug: string; date: string; kind: "patch" | "content"; title: string }[];
  /** Las fichas de la etapa 6b (`esports/index.json`): equipos, jugadores y torneos. */
  esports?: { teams: { slug: string; name: string }[]; players: { slug: string; id: string }[]; tours: { slug: string; name: string }[] };
}

/** Una ficha de CoH3 con su nombre en los dos idiomas. */
export interface Coh3Named {
  slug: string;
  name: { en: string; es: string };
}
/**
 * Lo que el sitemap necesita de Company of Heroes 3 (2026-11-04): el sello de `meta.json` y las fichas de cada pestaña
 * del explorador. Jugadores y partidas no van: son infinitas y no se prerenderizan.
 */
/** Age of Empires II: las civs (y en la Task 9, los mapas) con ficha indexable. */
export interface Aoe2SitemapData {
  generatedAt: string;
  civs: { slug: string; name: { en: string; es: string } }[];
  maps: { slug: string; name: { en: string; es: string } }[];
  /** Enciclopedia (2026-11-21): fichas de unidades y tecnologías; el árbol va por cada civ de `civs`. */
  units?: { slug: string; name: { en: string; es: string } }[];
  techs?: { slug: string; name: { en: string; es: string } }[];
  /** Parches (número) y build orders (2026-11-21). */
  patches?: string[];
  buildOrders?: { slug: string; name: { en: string; es: string } }[];
}

export interface Coh3SitemapData {
  generatedAt?: string;
  units: Coh3Named[];
  weapons: Coh3Named[];
  battlegroups: Coh3Named[];
  maps: Coh3Named[];
  patches: Coh3Named[];
  /** CoH2 (2026-11-06): las fichas de su enciclopedia (sólo slugs: el título sale del prerender). */
  coh2?: { units: string[]; weapons: string[]; commanders: string[]; maps: string[] };
  /** CoH1 (2026-11-06): igual, con doctrinas. */
  coh1?: { units: string[]; weapons: string[]; doctrines: string[]; maps: string[] };
}

/** Lo que el sitemap necesita de Rust (2026-10-05): el `meta.json` de `games/rust/tools/extract.py`. */
export interface RustSitemapData {
  build: number;
  /** Cuándo cambiaron los datos de verdad (el extractor no la mueve si no cambió nada). */
  extractedAt: string;
  /** Las fichas de Objetos (`games/rust/data/site/list.json`): slug inglés y nombres, para el sitemap y el `<head>`. */
  items?: { slug: string; en: string; es: string | null; c?: 1; s?: 1; l?: 1; r?: 1 }[];
  /** Las fichas de las pestañas de la etapa 2 (Granjas, Monumentos, Parches…; `rust/sitemapPages.ts`). */
  pages?: RustPage[];
  /** Los circuitos listos de Electricidad (2026-10-09), por slug inglés (`site/src/rust/electric/circuits.ts`). */
  circuits?: string[];
}

/**
 * Lo que el sitemap necesita de Project Zomboid (2026-09-30): el `meta.json` y el `index.json` que escribe
 * `games/zomboid/tools/extract.py`.
 */
export interface ZomboidSitemapData {
  version: string;
  /** Cuándo cambiaron los datos de verdad (el extractor no la mueve si no cambió nada). */
  extractedAt: string;
  /**
   * Cuándo cambió el mapa de verdad (el `extractedAt` de `data/map/meta.json`, que escribe `map.py` y no se mueve si el
   * mapa salió igual). El Mapa se alimenta de eso y no del extractor general, que se corre más seguido: con la fecha
   * general, el sitemap diría que el mapa cambió cada vez que cambió un objeto.
   */
  mapExtractedAt?: string;
  /**
   * Cuándo cambió el botín de verdad (el `extractedAt` de `data/loot/meta.json`, que escribe `loot.py` y no se mueve si
   * el botín salió igual). Mueve la fecha de Objetos (cada ficha dice dónde aparece) y la del Mapa (cada edificio dice
   * qué puede aparecer por habitación), y Fabricación (qué se junta y qué se fabrica sale de dónde aparece cada cosa), y
   * sólo ésas: la receta de un rasgo no cambia porque cambió una tabla de botín.
   */
  lootExtractedAt?: string;
  /**
   * Las fichas, con su pestaña (objetos, recetas, rasgos, profesiones, habilidades, moodles). El build arma con ellas
   * los slugs en español, y el sitemap lista las de cada pestaña a medida que se publica.
   */
  index?: { sec: PzTab; id: string; en: string; es: string; via?: { en: string[]; es: string[] } }[];
  /**
   * Las versiones de la pestaña Parches (`site/patches/index.json`, 2026-10-02): una página por versión, con el slug
   * igual en los dos idiomas. Su `lastmod` es `updated` (cuándo se tocó su Crónica o su diff) o, sin eso, su fecha.
   */
  patches?: { slug: string; version: string; date: string; updated?: string }[];
  /** Las direcciones de fichas que cambiaron con un parche: slug viejo → id de la ficha de hoy (`data/moved.json`). */
  moved?: Partial<Record<"en" | "es", Partial<Record<PzTab, Record<string, string>>>>>;
}

/** Las categorías de la enciclopedia, en el orden de sus pestañas. */
export const POE2_CATS = ["gems", "uniques", "bases", "currency"] as const;

export interface SitemapData {
  /** Deadlock's catalog: hero and item name, in both languages. */
  dlHeroes: Record<string, { name: Localized }>;
  dlItems: Record<string, { name: Localized }>;
  /** Which heroes/items have data in the published default band. */
  dlHeroIds: string[];
  dlItemIds: string[];
  /**
   * Las ediciones de Vestigo News, de la más nueva a la más vieja. Opcional
   * porque el índice puede no existir todavía en un checkout viejo.
   */
  dlNews?: NewsEntry[];
  /**
   * Builds (2026-11-15): por héroe, todas sus builds publicadas (`community-builds/<id>.json`), cada una con su ficha
   * prerenderizada. Opcional: un checkout sin el pipeline corrido no tiene fichas de builds.
   */
  dlBuilds?: Record<string, { id: number; name: string }[]>;
  /** Path of Exile 2. Opcional por lo mismo que `dlNews`. */
  p2?: Poe2SitemapData;
  /** Valheim. Opcional por lo mismo. */
  vh?: ValheimSitemapData;
  /** Diablo II: Resurrected. Opcional por lo mismo. */
  d2?: D2rSitemapData;
  /** Project Zomboid. Opcional por lo mismo. */
  zb?: ZomboidSitemapData;
  /** Rust. Opcional por lo mismo. */
  rs?: RustSitemapData;
  /** Terraria. Opcional por lo mismo. */
  tr?: TerrariaSitemapData;
  /** Stardew Valley. Opcional por lo mismo. */
  sd?: StardewSitemapData;
  /** Warframe. Opcional por lo mismo. */
  wf?: WarframeSitemapData;
  /** CS2. Opcional por lo mismo. */
  c2?: Cs2SitemapData;
  /** Company of Heroes 3. Opcional por lo mismo. */
  c3?: Coh3SitemapData;
  /** Age of Empires II (2026-11-20). Opcional por lo mismo. */
  a2?: Aoe2SitemapData;
  /**
   * Cuándo cambió de verdad cada juego, tal como lo sella su pipeline (ver
   * `sitemapLastmod`). Lo que no tiene sello va sin fecha.
   */
  dates?: { deadlock?: string; poe2Economy?: string; valheim?: string; d2r?: string; zomboid?: string; rust?: string; terraria?: string; stardew?: string; warframe?: string; cs2?: string; coh3?: string; aoe2?: string; coh2?: string; coh1?: string; coh2Data?: string; coh1Data?: string };
}

/**
 * Los sitemaps en que se parte el sitio: `main` y uno por juego.
 *
 * **`main` son las páginas principales de todo el sitio** (2026-10-11): la portada, la de cada juego, cada pestaña y
 * cada herramienta, o sea todo lo que no es la ficha de una cosa. Son ~130 de 24.500 y hasta ese día iban mezcladas
 * con las fichas en el sitemap de su juego, así que Search Console no decía cuántas de las que importan estaban
 * indexadas. El de cada juego se queda con sus fichas y sus ediciones de parches.
 */
/**
 * Los juegos escondidos (2026-11-05): PoE2, Diablo II y Warframe salen del sitemap, del menú y de la portada, pero sus
 * páginas siguen publicadas y prerenderizadas, así lo que Google ya conoce no da 404. Se borran el 2026-12-05 con 301 al
 * Home. `sitemapPaths` los sigue listando porque de ahí sale también el prerender.
 */
export const SITEMAP_HIDDEN: SitemapGroup[] = ["poe2", "d2r", "warframe", ...(AOE2_OCULTO ? (["aoe2"] as const) : [])];
// AoE2 también, mientras está oculto (2026-11-26, `AOE2_OCULTO` en `gameGroups.ts`).
const HIDDEN_SEGMENTS = new Set(["poe2", "d2r", WF_SEGMENT, ...(AOE2_OCULTO ? [AOE2_SEGMENT] : [])]);

/** Si una dirección es de un juego escondido (no va a ningún sitemap). */
export function isHiddenPath(path: string): boolean {
  return HIDDEN_SEGMENTS.has(path.split("/")[2]);
}

export const SITEMAP_GROUPS = ["main", "deadlock", "poe2", "valheim", "d2r", "zomboid", "rust", "terraria", "stardew", "warframe", "cs2", "coh3", "aoe2"] as const;
export type SitemapGroup = (typeof SITEMAP_GROUPS)[number];

function sitemapGroup(path: string): SitemapGroup {
  if (!parseRoute(path).detail) return "main";
  const game = path.split("/")[2];
  // Zomboid se llama distinto en la dirección (`/project-zomboid`) que en el grupo.
  if (game === PZ_SEGMENT) return "zomboid";
  if (game === RUST_SEGMENT) return "rust";
  if (game === TERRARIA_SEGMENT) return "terraria";
  if (game === STARDEW_SEGMENT) return "stardew";
  if (game === WF_SEGMENT) return "warframe";
  if (game === CS2_SEGMENT) return "cs2";
  if (game === COH3_SEGMENT || game === "coh2" || game === "coh1") return "coh3";
  if (game === AOE2_SEGMENT) return "aoe2";
  return game === "deadlock" || game === "poe2" || game === "valheim" || game === "d2r" ? game : "main";
}

/** La más nueva de unas fechas, o nada si no hay ninguna. */
function newest(dates: (string | undefined)[]): string | undefined {
  return dates.filter((d): d is string => !!d).sort().at(-1);
}

/**
 * La fecha en que cambió una página, o nada si no la sabemos.
 *
 * Hasta el 2026-09-26 todas las URLs llevaban la fecha de los datos de
 * Deadlock, que se regeneran cada día: el sitemap decía que las 10.500 páginas
 * (fichas de Valheim y PoE2 incluidas) cambiaron hoy. Google usa `lastmod` sólo
 * si es "consistently and verifiably accurate", y cuando no lo es deja de
 * leerlo en todo el sitio. Por eso cada página lleva la fecha de lo que la
 * alimenta, y la que no tiene sello va sin `lastmod` antes que con uno falso.
 */
export function sitemapLastmod(path: string, data: SitemapData): string | undefined {
  const [, , game, section, detail] = path.split("/");
  const day = (d: string | undefined) => d?.slice(0, 10) || undefined;
  if (game === "deadlock") {
    const news = data.dlNews ?? [];
    if (section === "patches") {
      return day(detail ? news.find((e) => e.slug === detail)?.date : newest(news.map((e) => e.date)));
    }
    return day(data.dates?.deadlock);
  }
  if (game === "poe2") {
    const editions = data.p2?.editions ?? [];
    if (section === "patches") {
      return day(detail ? editions.find((e) => e.slug === detail)?.date : newest(editions.map((e) => e.date)));
    }
    // `/poe2` a secas es la economía de la liga por defecto.
    if (!section || section === "economy") return day(data.dates?.poe2Economy);
    return undefined;
  }
  if (game === "valheim") {
    const editions = data.vh?.editions ?? [];
    if (section === "patches") {
      return day(detail ? editions.find((e) => e.slug === detail)?.date : newest(editions.map((e) => e.date)));
    }
    return day(data.dates?.valheim);
  }
  if (game === "d2r") {
    // En español la pestaña se llama "parches": se lee la ruta y no el segmento.
    const route = parseRoute(path);
    const patches = data.d2?.patches ?? [];
    if (route.d2Section === "patches") {
      return day(route.detail ? patches.find((p) => p.slug === route.detail)?.date : newest(patches.map((p) => p.date)));
    }
    return day(data.dates?.d2r);
  }
  if (game === PZ_SEGMENT) {
    // En español la pestaña se llama "mapa" y "objetos": se lee la ruta y no el segmento. Sin el sello del mapa, la
    // fecha de la sección antes que ninguna. El botín mueve la del Mapa y la de Objetos (lista y fichas): la más
    // reciente entre su sello y la propia de cada una; sin el sello del botín, queda como estaba.
    const route = parseRoute(path);
    const sec = route.pzSection;
    // Parches, como Diablo II: cada versión con la fecha en que se tocó su página, y la lista con la más nueva.
    if (sec === "patches") {
      const patches = data.zb?.patches ?? [];
      const when = (p: { date: string; updated?: string }) => p.updated ?? p.date;
      const p = route.detail ? patches.find((x) => x.slug === route.detail) : undefined;
      return day(route.detail ? (p && when(p)) : newest(patches.map(when)));
    }
    const loot = day(data.zb?.lootExtractedAt);
    const later = (a: string | undefined, b: string | undefined) => (a && b ? (a > b ? a : b) : a ?? b);
    if (sec === "map") return later(day(data.zb?.mapExtractedAt) ?? day(data.dates?.zomboid), loot);
    // Fabricación también: cada objeto dice si se encuentra tirado o se fabrica, y eso sale del botín.
    if (sec === "items" || sec === "crafting") return later(day(data.dates?.zomboid), loot);
    return day(data.dates?.zomboid);
  }
  if (game === TERRARIA_SEGMENT) return day(data.dates?.terraria);
  if (game === STARDEW_SEGMENT) return day(data.dates?.stardew);
  if (game === WF_SEGMENT) return day(data.dates?.warframe);
  // CS2: la fecha del catálogo. Los precios cambian todos los días y no mueven el `lastmod` (si no, cambiaría en todas).
  if (game === CS2_SEGMENT) return day(data.dates?.cs2);
  if (game === COH3_SEGMENT) return day(data.dates?.coh3);
  if (game === AOE2_SEGMENT) return day(data.dates?.aoe2);
  // CoH2 y CoH1: el día de sus estadísticas (las pestañas cambian con cada recolección diaria).
  if (game === "coh2" || game === "coh1") {
    // Las fichas de la enciclopedia van con la fecha de sus datos; las pestañas en vivo, con la de las estadísticas.
    const datos = game === "coh2" ? data.dates?.coh2Data : data.dates?.coh1Data;
    return parseRoute(path).detail ? day(datos ?? data.dates?.[game]) : day(data.dates?.[game]);
  }
  if (game === RUST_SEGMENT) {
    // Una ficha con fecha propia (un parche) va con la suya, y su pestaña con la más nueva de sus fichas o la de los
    // datos, la que sea más reciente. Lo demás, con la fecha de los datos de Rust.
    const route = parseRoute(path);
    const pages = (data.rs?.pages ?? []).filter((p) => p.tab === route.rsSection && p.date);
    if (route.detail) {
      const own = pages.find((p) => p.slug === route.detail)?.date;
      if (own) return day(own);
    } else if (pages.length) {
      const newestPage = newest(pages.map((p) => p.date!));
      const rust = data.dates?.rust;
      return day(newestPage && rust ? (newestPage > rust ? newestPage : rust) : newestPage ?? rust);
    }
    return day(data.dates?.rust);
  }
  return undefined;
}

/**
 * Slugs, deduplicated the same way the app does it: a repeat gets a numbered
 * suffix rather than overwriting the entry that got there first.
 */
function uniqueSlugs(names: string[]): string[] {
  const taken = new Set<string>();
  const out: string[] = [];
  for (const name of names) {
    const base = slugify(name);
    if (!base) continue;
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    out.push(slug);
  }
  return out;
}

/** Every hero/item detail slug the Deadlock pages should list. */
export function deadlockDetailSlugs(data: SitemapData): { heroes: string[]; items: string[] } {
  return {
    heroes: uniqueSlugs(data.dlHeroIds.map((id) => data.dlHeroes[id]?.name.en ?? id)),
    items: uniqueSlugs(data.dlItemIds.map((id) => data.dlItems[id]?.name.en ?? id)),
  };
}

/** Every path the site answers, in every language. */
export function sitemapPaths(data: SitemapData): string[] {
  const paths: string[] = [];

  // La pestaña de Deadlock es obligatoria en `Route`; fuera de Deadlock va con
  // su valor por defecto y no cambia ningún camino.
  const base = { dlSection: "meta" } as const;

  for (const lang of LANGS) {
    paths.push(routePath({ ...base, lang, view: "home" }));
    for (const view of ["privacy", "terms"] as const) {
      paths.push(routePath({ ...base, lang, view }));
    }

    // Las pestañas de Deadlock. La de meta sale como /deadlock a secas, que es
    // la URL que ya estaba indexada.
    for (const dlSection of DEADLOCK_PAGES) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection }));
    }
    // Una página por héroe y por ítem de la banda publicada por defecto. No
    // se recorre DL_DETAIL_SECTIONS genéricamente porque cada sección saca
    // sus slugs de un catálogo distinto (héroes vs. ítems).
    for (const slug of deadlockDetailSlugs(data).heroes) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "meta", detail: slug }));
    }
    // La ficha entera de cada héroe, la que se abre desde la pestaña Héroes.
    for (const slug of deadlockDetailSlugs(data).heroes) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "heroes", detail: slug }));
    }
    for (const slug of deadlockDetailSlugs(data).items) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "items", detail: slug }));
    }
    // El ranking (2026-11-17): sus sub-pestañas y el de cada héroe.
    for (const detail of ["stats", "one-tricks", "check"]) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "ladder", detail }));
    }
    for (const slug of deadlockDetailSlugs(data).heroes) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "ladder", detail: slug }));
    }
    // Dúos de línea (2026-11-25), sub-pestaña de Héroes: todos y los de cada héroe.
    paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "heroes", detail: "duos" }));
    for (const slug of deadlockDetailSlugs(data).heroes) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "heroes", detail: `duos/${slug}` }));
    }
    // Récords (2026-11-18), sub-pestaña de Héroes: la del mundo y la de cada héroe.
    paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "heroes", detail: "records" }));
    for (const slug of deadlockDetailSlugs(data).heroes) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "heroes", detail: `records/${slug}` }));
    }
    // Builds (2026-11-15): la biblioteca de cada héroe y las fichas de sus builds del índice.
    deadlockDetailSlugs(data).heroes.forEach((slug, i) => {
      const builds = data.dlBuilds?.[data.dlHeroIds[i]];
      if (!builds) return;
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "builds", detail: slug }));
      if (i === 0) paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "builds", detail: "roulette" }));
      for (const b of builds) paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "builds", detail: `${slug}/${b.id}` }));
    });
    // Una página por edición de Vestigo News (2026-09-18). Son las notas de
    // parche, que es lo que más se busca con fecha de vencimiento: si no están
    // indexadas la primera semana, no cuentan.
    for (const e of data.dlNews ?? []) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "patches", detail: e.slug }));
    }
    // Preguntas con datos (2026-12-11): una página por pregunta.
    for (const detail of QUESTION_SLUGS) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "questions", detail }));
    }
    // Los otros modos del Deadlockdle y su ranking (2026-11-04); `/deadlock/dle` es Heroes.
    for (const detail of DLE_RANKING_OPEN ? ["items", "abilities", "ranking"] : ["items", "abilities"]) {
      paths.push(routePath({ ...base, lang, view: "deadlock", dlSection: "dle", detail }));
    }

    // Path of Exile 2 entero (2026-09-23): cada pestaña, cada liga de la
    // economía salvo la de por defecto (que ya es /poe2), cada categoría y cada
    // ficha de la enciclopedia, y cada edición del diario de parches.
    if (data.p2) {
      const p2 = (p2Section: (typeof POE2_SECTIONS)[number], detail?: string) =>
        routePath({ ...base, lang, view: "poe2", p2Section, detail });
      for (const s of POE2_SECTIONS) paths.push(p2(s));
      for (const l of data.p2.leagues.slice(1)) paths.push(p2("economy", l.slug));
      for (const c of POE2_CATS) if (data.p2.entries.some((e) => e.cat === c)) paths.push(p2("encyclopedia", c));
      for (const e of data.p2.entries) paths.push(p2("encyclopedia", e.id));
      for (const e of data.p2.editions) paths.push(p2("patches", e.slug));
    }

    // Valheim entero (2026-09-24): la portada, las diez pestañas, cada ficha
    // (objetos, piezas, criaturas, biomas y jefes) y la Crónica con cada edición.
    if (data.vh) {
      paths.push(routePath({ ...base, lang, view: "valheim", vhSection: "home" }));
      for (const t of VALHEIM_TABS) paths.push(routePath({ ...base, lang, view: "valheim", vhSection: t }));
      for (const e of data.vh.entries) paths.push(routePath({ ...base, lang, view: "valheim", vhSection: e.tab, detail: e.slug }));
      paths.push(routePath({ ...base, lang, view: "valheim", vhSection: "patches" }));
      paths.push(routePath({ ...base, lang, view: "valheim", vhSection: "map" }));
      paths.push(routePath({ ...base, lang, view: "valheim", vhSection: "planner" }));
      paths.push(routePath({ ...base, lang, view: "valheim", vhSection: "progress" }));
      for (const tool of CALC_TOOLS) paths.push(routePath({ ...base, lang, view: "valheim", vhSection: "calculators", detail: tool === "food" ? undefined : tool }));
      for (const e of data.vh.editions) paths.push(routePath({ ...base, lang, view: "valheim", vhSection: "patches", detail: e.slug }));
    }

    // Diablo II: Resurrected (2026-09-29): la portada, cada pestaña, cada ficha (la wiki y los jefes de la calculadora de
    // drops) y cada parche resumido.
    if (data.d2) {
      paths.push(routePath({ ...base, lang, view: "d2r", d2Section: "home" }));
      for (const s of D2R_SECTIONS) paths.push(routePath({ ...base, lang, view: "d2r", d2Section: s }));
      for (const e of data.d2.index ?? []) paths.push(routePath({ ...base, lang, view: "d2r", d2Section: e.sec, detail: e.id }));
      for (const p of data.d2.patches ?? []) paths.push(routePath({ ...base, lang, view: "d2r", d2Section: "patches", detail: p.slug }));
    }

    // Project Zomboid (2026-09-30): la portada, las pestañas que ya tienen página (`PZ_PUBLISHED`) y las fichas de las
    // que las tienen. Una ficha de una pestaña sin publicar no entra: su dirección todavía abre la portada. Tampoco una
    // ficha que todavía no tiene página propia (`PZ_DETAILS_PENDING`, 2026-10-01): abriría la pestaña con otro título.
    if (data.zb) {
      paths.push(routePath({ ...base, lang, view: "zomboid", pzSection: "home" }));
      for (const s of PZ_PUBLISHED) paths.push(routePath({ ...base, lang, view: "zomboid", pzSection: s }));
      const withDetails = new Set(PZ_PUBLISHED.filter((s) => PZ_DETAIL_SECTIONS.includes(s)));
      for (const e of data.zb.index ?? []) {
        if (!withDetails.has(e.sec) || PZ_DETAILS_PENDING[e.sec as PzTab]?.includes(e.id)) continue;
        paths.push(routePath({ ...base, lang, view: "zomboid", pzSection: e.sec, detail: e.id }));
      }
      // Las versiones de Parches no están en el índice de fichas: salen de su propio índice.
      if (PZ_PUBLISHED.includes("patches")) {
        for (const p of data.zb.patches ?? []) paths.push(routePath({ ...base, lang, view: "zomboid", pzSection: "patches", detail: p.slug }));
      }
    }

    // Terraria (2026-10-12): la portada, las pestañas publicadas y una ficha por objeto.
    if (data.tr) {
      paths.push(routePath({ ...base, lang, view: "terraria", trSection: "home" }));
      for (const s of TERRARIA_PUBLISHED) paths.push(routePath({ ...base, lang, view: "terraria", trSection: s }));
      if (TERRARIA_PUBLISHED.includes("items")) {
        for (const it of data.tr.items ?? []) paths.push(routePath({ ...base, lang, view: "terraria", trSection: "items", detail: it.slug }));
      }
      if (TERRARIA_PUBLISHED.includes("patches")) {
        for (const pt of data.tr.patches ?? []) paths.push(routePath({ ...base, lang, view: "terraria", trSection: "patches", detail: pt.slug }));
      }
    }
    // Stardew Valley (2026-10-22): la portada, las pestañas publicadas y una ficha por objeto, por aldeano y por monstruo.
    if (data.sd) {
      paths.push(routePath({ ...base, lang, view: "stardew", sdSection: "home" }));
      for (const s of STARDEW_PUBLISHED) paths.push(routePath({ ...base, lang, view: "stardew", sdSection: s }));
      const fichas = { items: data.sd.items ?? [], villagers: data.sd.villagers ?? [], mines: data.sd.monsters ?? [] };
      for (const s of STARDEW_PUBLISHED) {
        if (!STARDEW_DETAIL_SECTIONS.includes(s) || !(s in fichas)) continue;
        for (const f of fichas[s as keyof typeof fichas]) paths.push(routePath({ ...base, lang, view: "stardew", sdSection: s, detail: f.slug }));
      }
    }
    // Warframe (2026-10-27): la portada, las pestañas publicadas y una ficha por parte del Arsenal, reliquia, recurso, mod o
    // arcano y nodo del mapa estelar.
    if (data.wf) {
      paths.push(routePath({ ...base, lang, view: "warframe", wfSection: "home" }));
      for (const s of WF_PUBLISHED) paths.push(routePath({ ...base, lang, view: "warframe", wfSection: s }));
      for (const s of WF_PUBLISHED) {
        if (!WF_DETAIL_SECTIONS.includes(s)) continue;
        for (const f of (data.wf as Partial<Record<string, { slug: string }[]>>)[s] ?? []) paths.push(routePath({ ...base, lang, view: "warframe", wfSection: s, detail: f.slug }));
      }
    }
    // CS2 (2026-11-03): la portada, las pestañas (Trade-up, de la etapa 2, sin fichas) y una ficha por skin, caja y colección.
    if (data.c2) {
      paths.push(routePath({ ...base, lang, view: "cs2", c2Section: "home" }));
      for (const s of CS2_SECTIONS) {
        paths.push(routePath({ ...base, lang, view: "cs2", c2Section: s }));
      }
      for (const s of CS2_DETAIL_SECTIONS) {
        for (const f of data.c2[s]) paths.push(routePath({ ...base, lang, view: "cs2", c2Section: s, detail: f.slug }));
      }
      // Etapa 5: una página por edición de Parches.
      for (const p of data.c2.patches ?? []) paths.push(routePath({ ...base, lang, view: "cs2", c2Section: "patches", detail: p.slug }));
      // Etapa 6b: una página por equipo, jugador y torneo.
      for (const x of data.c2.esports?.teams ?? []) paths.push(routePath({ ...base, lang, view: "cs2", c2Section: "teams", detail: x.slug }));
      for (const x of data.c2.esports?.players ?? []) paths.push(routePath({ ...base, lang, view: "cs2", c2Section: "players", detail: x.slug }));
      for (const x of data.c2.esports?.tours ?? []) paths.push(routePath({ ...base, lang, view: "cs2", c2Section: "esports", detail: x.slug }));
    }
    // Company of Heroes 3 (2026-11-04): la portada, las pestañas (Jugadores es el buscador; Partidas no tiene página sin
    // número) y una ficha por unidad, arma, battlegroup, mapa y parche. Las fichas de jugador y partida no van.
    if (data.c3) {
      paths.push(routePath({ ...base, lang, view: "coh3", c3Section: "home" }));
      for (const s of COH3_SECTIONS) if (s !== "matches") paths.push(routePath({ ...base, lang, view: "coh3", c3Section: s }));
      for (const s of ["units", "weapons", "battlegroups", "maps", "patches"] as const) {
        for (const f of data.c3[s]) paths.push(routePath({ ...base, lang, view: "coh3", c3Section: s, detail: f.slug }));
      }
      // CoH2 y CoH1 (2026-11-06): la portada y sus pestañas (sin Partidas, que no tiene página sin número).
      for (const g of ["coh2", "coh1"] as const) {
        paths.push(routePath({ ...base, lang, view: "coh3", cohGame: g, c3Section: "home" }));
        for (const s of cohTabs(g)) if (s !== "matches") paths.push(routePath({ ...base, lang, view: "coh3", cohGame: g, c3Section: s }));
      }
      for (const s of ["units", "weapons", "commanders", "maps"] as const) {
        for (const slug of data.c3.coh2?.[s] ?? []) paths.push(routePath({ ...base, lang, view: "coh3", cohGame: "coh2", c3Section: s, detail: slug }));
      }
      for (const s of ["units", "weapons", "doctrines", "maps"] as const) {
        for (const slug of data.c3.coh1?.[s] ?? []) paths.push(routePath({ ...base, lang, view: "coh3", cohGame: "coh1", c3Section: s, detail: slug }));
      }
    }
    // Age of Empires II (2026-11-20): la portada, las pestañas (Jugadores es el buscador; Partidas no tiene página sin
    // número) y una ficha
    // por civ y por mapa.
    if (data.a2) {
      paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "home" }));
      for (const s of AOE2_SECTIONS) if (s !== "matches") paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: s }));
      for (const c of data.a2.civs) paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "civilizations", detail: c.slug }));
      for (const m of data.a2.maps) paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "maps", detail: m.slug }));
      for (const u of data.a2.units ?? []) paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "units", detail: u.slug }));
      for (const x of data.a2.techs ?? []) paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "technologies", detail: x.slug }));
      for (const c of data.a2.civs) paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "tech-tree", detail: c.slug }));
      for (const p of data.a2.patches ?? []) paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "patches", detail: p }));
      for (const b of data.a2.buildOrders ?? []) paths.push(routePath({ ...base, lang, view: "aoe2", a2Section: "build-orders", detail: b.slug }));
    }
    // Rust (2026-10-05): la portada y las pestañas que ya tienen página (`RUST_PUBLISHED`).
    if (data.rs) {
      paths.push(routePath({ ...base, lang, view: "rust", rsSection: "home" }));
      for (const s of RUST_PUBLISHED) paths.push(routePath({ ...base, lang, view: "rust", rsSection: s }));
      if (RUST_PUBLISHED.includes("items")) {
        for (const it of data.rs.items ?? []) paths.push(routePath({ ...base, lang, view: "rust", rsSection: "items", detail: it.slug }));
      }
      for (const pg of data.rs.pages ?? []) {
        if (RUST_PUBLISHED.includes(pg.tab)) paths.push(routePath({ ...base, lang, view: "rust", rsSection: pg.tab, detail: pg.slug }));
      }
      if (RUST_PUBLISHED.includes("electricity")) {
        for (const slug of data.rs.circuits ?? []) paths.push(routePath({ ...base, lang, view: "rust", rsSection: "electricity", detail: slug }));
      }
    }
  }

  // Sin repetidas: una dirección dos veces es una página escrita dos veces y
  // una entrada de más en el sitemap (le pasó al índice de Valheim, 2026-09-24).
  return [...new Set(paths)];
}

/**
 * El `_redirects` de Netlify (2026-09-30): las páginas que se mudaron mandan con 301 a su dirección nueva. Sin esto la
 * vieja caía en la regla del final de `netlify.toml`, que sirve la portada con 200: una página duplicada para Google y
 * un enlace compartido que abría otra cosa. Netlify lee este archivo antes que las reglas de `netlify.toml`.
 *
 * - La tier list de Deadlock: `/deadlock` → `/deadlock/tier-list` (ver `DL_TIER_LIST`).
 * - Cada página de Diablo II en español con la dirección de las palabras en inglés (`/es/d2r/runewords/enigma`,
 *   publicada el 29/9) → la de ahora (`/es/d2r/palabras-runicas/enigma`).
 * - Las fichas de Project Zomboid que cambiaron de nombre (o se juntaron en otra) con un parche.
 * - La liga por defecto de PoE2 con su nombre (`/poe2/economy/forbidden-rites`) → `/poe2`, que es su página
 *   (2026-10-11): la app armaba esa dirección al elegir la liga y las fichas de únicos la enlazaban.
 */
export function redirectsFile(data: SitemapData): string {
  const lines = LANGS.map((lang) => `/${lang}/deadlock  ${routePath({ lang, view: "deadlock", dlSection: "meta" })}  301`);
  const league = data.p2?.leagues[0]?.slug;
  if (league) for (const lang of LANGS) lines.push(`/${lang}/poe2/economy/${league}  /${lang}/poe2  301`);
  for (const path of sitemapPaths(data)) {
    if (!path.startsWith("/es/d2r/")) continue;
    const old = "/es" + routePath({ ...parseRoute(path), lang: "en" }).slice("/en".length);
    if (old !== path) lines.push(`${old}  ${path}  301`);
  }
  // Warframe (2026-10-27): las variantes de mods que salieron de la pestaña, a la que quedó con su nombre.
  for (const lang of LANGS) {
    const root = routePath({ lang, view: "warframe", dlSection: "meta", wfSection: "mods" });
    for (const [from, to] of Object.entries(data.wf?.modsMoved?.[lang] ?? {})) lines.push(`${root}/${from}  ${root}/${to}  301`);
  }
  // Project Zomboid (2026-12-11): cada parche retoca las traducciones, y con el nombre cambia la dirección en español.
  for (const lang of LANGS) {
    for (const [sec, map] of Object.entries(data.zb?.moved?.[lang] ?? {}) as [PzTab, Record<string, string>][]) {
      const root = routePath({ lang, view: "zomboid", dlSection: "meta", pzSection: sec });
      for (const [from, id] of Object.entries(map)) {
        lines.push(`${root}/${from}  ${routePath({ lang, view: "zomboid", dlSection: "meta", pzSection: sec, detail: id })}  301`);
      }
    }
  }
  return lines.length ? lines.join("\n") + "\n" : "";
}

/**
 * The XML itself.
 *
 * Each URL carries its translations as `alternate` links, which is how Google
 * learns the two language versions are the same page rather than duplicates
 * competing with each other.
 */
export function sitemapXml(data: SitemapData, group?: SitemapGroup): string {
  const paths = sitemapPaths(data).filter((p) => !isHiddenPath(p) && isIndexable(p) && (!group || sitemapGroup(p) === group));
  // Group by the page, so both languages of one page list each other. La página
  // es la dirección en inglés de su ruta, no la dirección sin el idioma: desde el
  // 2026-09-30 Diablo II en español lleva otras palabras (`/es/d2r/unicos/…` es
  // `/en/d2r/uniques/…`) y, sacando sólo el idioma, cada una quedaba sola.
  const byPage = new Map<string, string[]>();
  for (const path of paths) {
    const key = routePath({ ...parseRoute(path), lang: "en" });
    byPage.set(key, [...(byPage.get(key) ?? []), path]);
  }

  const entries = [...byPage.values()]
    .flatMap((group) =>
      group.map((path) => {
        const alternates = group
          .map((alt) => {
            const lang = alt.slice(1, 3);
            return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${SITE_ORIGIN}${alt}"/>`;
          })
          .join("\n");
        const lastmod = sitemapLastmod(path, data);
        return (
          `  <url>\n` +
          `    <loc>${SITE_ORIGIN}${path}</loc>\n` +
          (lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : "") +
          `${alternates}\n` +
          `  </url>`
        );
      })
    )
    .join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
    `        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `${entries}\n` +
    `</urlset>\n`
  );
}

/** Dónde se publica el sitemap de cada grupo. */
export function sitemapFile(group: SitemapGroup): string {
  return `sitemaps/${group}.xml`;
}

/**
 * El índice que se publica en `/sitemap.xml` (2026-09-26): apunta a un sitemap
 * por juego para que Search Console cuente las páginas indexadas de cada uno
 * por separado. La dirección no cambia, así que el sitemap ya enviado sigue
 * sirviendo.
 */
export function sitemapIndexXml(data: SitemapData): string {
  const paths = sitemapPaths(data).filter((p) => !isHiddenPath(p) && isIndexable(p));
  const entries = SITEMAP_GROUPS.filter((g) => paths.some((p) => sitemapGroup(p) === g))
    .map((g) => {
      const lastmod = newest(paths.filter((p) => sitemapGroup(p) === g).map((p) => sitemapLastmod(p, data)));
      return (
        `  <sitemap>\n` +
        `    <loc>${SITE_ORIGIN}/${sitemapFile(g)}</loc>\n` +
        (lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : "") +
        `  </sitemap>`
      );
    })
    .join("\n");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${entries}\n` +
    `</sitemapindex>\n`
  );
}

export const ROBOTS_TXT =
  `User-agent: *\n` +
  `Allow: /\n` +
  `\n` +
  `Sitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
