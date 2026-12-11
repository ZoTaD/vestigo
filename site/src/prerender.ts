import { QUESTION_TEXT, isQuestionSlug } from "./deadlockQuestionSlugs";
import { TERRARIA_COPY, type TerrariaHas } from "./terrariaCopy";
import { STARDEW_COPY } from "./stardewCopy";
import { WF_COPY } from "./warframeCopy";
import { CS2_COPY } from "./cs2Copy";
import { COH3_COPY, cohGameSeo } from "./coh3Copy";
import { AOE2_COPY } from "./aoe2Copy";
import { isPatchName, patchName } from "./cs2/patches/names";
import type { Lang } from "./i18n";
import { copyFor as deadlockCopyFor } from "./deadlockCopy";
import { SEO_COPY } from "./seoCopy";

/** Las sub-pestañas del ranking que no son un héroe (ver `ladderTabOf`). */
export const LADDER_SUBTABS = ["stats", "one-tricks", "check"] as const;
import { CALC_TOOLS, LANGS, parseRoute, routeUrl, SITE_ORIGIN, type CalcTool, type Route } from "./route";
import { deadlockDetailSlugs, sitemapPaths, type SitemapData } from "./sitemap";
import { POE2_COPY, type Poe2Copy } from "./poe2Copy";
import { VALHEIM_COPY } from "./valheimCopy";
import { CALC_COPY } from "./valheimCalc/copy";
import { PROGRESS_COPY } from "./valheimProgress/copy";
import { D2R_COPY } from "./d2rCopy";
import { tidyTitleName, ZOMBOID_COPY } from "./zomboidCopy";
import { RUST_COPY, type RustHas } from "./rustCopy";
import { FARMING_COPY } from "./rust/farming/copy";
import { PATCHES_COPY } from "./rust/patches/copy";
import { MONUMENTS_COPY } from "./rust/monuments/copy";
import { SERVER_COPY } from "./rust/server/copy";
import { circuitMeta } from "./rust/electric/circuitMeta";
import { esHeadNames } from "./zomboid/headName";
import { isIndexable } from "./indexPolicy";

/** La copia del sitio con Deadlock y los textos de SEO adentro (viven en módulos aparte desde el 2026-09-25). */
const copyOf = (lang: Lang) => ({ ...deadlockCopyFor(lang), seo: SEO_COPY[lang].seo });

/**
 * El `<head>` de cada página, escrito en el build.
 *
 * La app es una sola página que reescribe su `<head>` al navegar, y eso alcanza
 * para Google, que ejecuta JavaScript. **No alcanza para los scrapers de link
 * previews** —Twitter, Discord, WhatsApp, Reddit—, que leen el HTML crudo y se
 * van. Hasta ahora cada link compartido de una unidad, un ítem o una comp se
 * previsualizaba como la home genérica y con la URL equivocada.
 *
 * No es un detalle cosmético: medido en Analytics el 2026-07-25, Organic Social
 * eran **10 de 27 sesiones**. Es el segundo canal del sitio y era justo el que
 * estaba roto en el punto donde se comparte.
 *
 * Mismo patrón que `sitemap.ts`, y por la misma razón: recibe los datos por
 * argumento en vez de importarlos, así el build puede llamarlo desde Node —donde
 * el alias `@data` no existe— mientras los tests lo llaman con los archivos
 * reales.
 */

/**
 * Separa el nombre de una build del de su héroe en el `detailName` de su ficha (`/deadlock/builds/<héroe>/<id>`): el
 * título lleva los dos, y un nombre de build puede tener cualquier otro carácter.
 */
export const BUILD_NAME_SEP = "\u241f";

/** Un nombre que puede estar traducido. `en` siempre existe. */
type Localized = { en: string; [lang: string]: string | undefined };

const say = (loc: Localized | undefined, lang: Lang, fallback: string): string =>
  loc?.[lang] || loc?.en || fallback;

/**
 * Lo que el título de una ficha de Warframe necesita además del nombre: si un mod es arcano, y el planeta y el tipo de
 * misión (en inglés, como en los datos) de un nodo del mapa estelar.
 */
export type WfHead = { arcane?: boolean; planet?: [en: string, es: string]; type?: string };

/**
 * El título y la descripción de una ruta.
 *
 * Exportada y compartida con `PageMeta.tsx` a propósito: es la cadena de
 * decisiones que elige qué copia usa cada página, y tenerla dos veces es
 * garantizar que un día digan cosas distintas. Lo único que cada lado resuelve
 * por su cuenta es `detailName`, porque el navegador lo saca del catálogo vivo
 * y el build de los JSON que tiene en la mano. `via` es lo mismo para los
 * rasgos de profesión de Project Zomboid que tienen un gemelo que se elige: las
 * profesiones que lo traen (ver `seo.detail` en `zomboidCopy.ts`).
 */
/** La calculadora de una dirección de Valheim (sin herramienta, Comidas). */
const calcTool = (detail: string | undefined): CalcTool => ((CALC_TOOLS as readonly string[]).includes(detail ?? "") ? (detail as CalcTool) : "food");

export function metaFor(
  route: Route,
  lang: Lang,
  detailName: string | null,
  via?: string[] | null,
  rsHas?: RustHas | null,
  trHas?: TerrariaHas | null,
  sdHas?: number | null,
  wf?: WfHead | null
): { title: string; description: string } {
  const copy = copyOf(lang);
  const seo = copy.seo;

  // Preguntas con datos (2026-12-11): cada pregunta es su propio título.
  if (route.view === "deadlock" && route.dlSection === "questions" && isQuestionSlug(route.detail)) {
    const q = QUESTION_TEXT[lang === "es" ? "es" : "en"][route.detail];
    return { title: `${q.title} | Vestigo`, description: q.short };
  }
  // Builds (2026-11-15): la biblioteca de un héroe ("Abrams") o una build ("<build>␟<héroe>").
  // La ruleta de builds (2026-11-25), dentro de Builds.
  if (route.view === "deadlock" && route.dlSection === "builds" && route.detail === "roulette") {
    return { title: seo.deadlock.roulette.title(), description: seo.deadlock.roulette.description() };
  }
  if (detailName && route.view === "deadlock" && route.dlSection === "builds") {
    const [build, hero] = detailName.split(BUILD_NAME_SEP);
    return hero === undefined ? seo.deadlock.buildsHero(build) : seo.deadlock.buildsOne(build, hero);
  }
  // Ranking (2026-11-17): el de un héroe, o una sub-pestaña (stats, one-tricks, check).
  // Récords (2026-11-18), sub-pestaña de Héroes: la del mundo y la de cada héroe.
  // Dúos de línea (2026-11-25), la otra sub-pestaña de Héroes.
  if (route.view === "deadlock" && route.dlSection === "heroes" && route.detail === "duos") {
    return { title: seo.deadlock.duos.title(), description: seo.deadlock.duos.description() };
  }
  if (detailName && route.view === "deadlock" && route.dlSection === "heroes" && route.detail?.startsWith("duos/")) {
    return seo.deadlock.duosHero(detailName);
  }
  if (route.view === "deadlock" && route.dlSection === "heroes" && route.detail === "records") {
    return { title: seo.deadlock.records.title(), description: seo.deadlock.records.description() };
  }
  if (detailName && route.view === "deadlock" && route.dlSection === "heroes" && route.detail?.startsWith("records/")) {
    return seo.deadlock.recordsHero(detailName);
  }
  if (detailName && route.view === "deadlock" && route.dlSection === "ladder") {
    return seo.deadlock.ladderTab[route.detail ?? ""] ?? seo.deadlock.ladderHero(detailName);
  }
  if (detailName && route.view === "deadlock") {
    return {
      title: seo.deadlock.detail.title(detailName, route.dlSection),
      description: seo.deadlock.detail.description(detailName, route.dlSection),
    };
  }
  /**
   * Cada pestaña de Deadlock es su propia página y necesita su propio título.
   *
   * Con uno solo para el juego entero, `/deadlock`, `/deadlock/items` y
   * `/deadlock/patches` iban al sitemap con el mismo texto — tres URLs peleando
   * por la misma búsqueda, y la de objetos perdiendo justo la que debería ganar.
   *
   * El meta conserva el título llano del juego: es la URL indexada.
   */
  if (route.view === "deadlock") {
    const page = seo.deadlock[route.dlSection];
    return { title: page.title(), description: page.description() };
  }
  if (route.view === "poe2") {
    const section = route.p2Section ?? "economy";
    const d = seo.poe2.detail;
    // La categoría de la enciclopedia no necesita nombre: el detalle ya es "gems".
    if (section === "encyclopedia" && route.detail && !route.detail.includes("/")) return d.cat(route.detail);
    if (detailName && route.detail) {
      if (section === "economy") return d.league(detailName);
      if (section === "patches") return d.edition(detailName);
      if (section === "encyclopedia") return d.entry(detailName, route.detail.split("/")[0]);
    }
    const page = seo.poe2[section];
    return { title: page.title(), description: page.description() };
  }
  if (route.view === "valheim") {
    const v = VALHEIM_COPY[lang];
    const sec = route.vhSection ?? "home";
    if (sec === "home") return v.seo.home;
    if (sec === "map") return { title: v.map.seoTitle, description: v.map.seoDesc };
    if (sec === "planner") return { title: v.plan.seoTitle, description: v.plan.seoDesc };
    if (sec === "calculators") return CALC_COPY[lang].seo[calcTool(route.detail)];
    if (sec === "progress") return { title: PROGRESS_COPY[lang].seoTitle, description: PROGRESS_COPY[lang].seoDesc };
    if (sec === "patches") {
      if (!route.detail) return { title: v.pat.seoTab, description: v.pat.lede };
      const version = route.detail.replace(/-/g, ".");
      return { title: v.pat.seoEdition(detailName ?? version), description: v.pat.seoEditionDesc(version) };
    }
    const tabName = v.tabs[sec];
    if (route.detail) {
      const name = detailName ?? route.detail;
      return { title: v.seo.detail(name, tabName), description: v.seo.detailDesc(name) };
    }
    return { title: v.seo.tab(tabName), description: v.tabLede[sec] };
  }
  // Diablo II (2026-09-29): la portada, cada pestaña y cada ficha (la wiki y los jefes de la calculadora de drops).
  if (route.view === "d2r") {
    const s = D2R_COPY[lang].seo;
    const sec = route.d2Section ?? "home";
    if (sec === "home") return { title: s.title, description: s.description };
    if (route.detail && detailName) {
      if (sec === "runes") return s.rune(detailName);
      if (sec === "runewords") return s.runeword(detailName);
      if (sec === "uniques") return s.unique(detailName);
      if (sec === "sets") return s.set(detailName);
      if (sec === "classes") return s.cls(detailName);
      if (sec === "patches") return s.patch(detailName);
      if (sec === "drops") return s.dropsSource(detailName);
    }
    return s[sec as "runes" | "runewords" | "uniques" | "sets" | "bases" | "cube" | "classes" | "terror-zones" | "breakpoints" | "drops" | "planner" | "grail" | "patches"];
  }
  // Project Zomboid (2026-09-30): la portada, cada pestaña y cada ficha. Una ficha sin nombre (el índice todavía no
  // llegó al navegador) o de una sección sin plantilla lleva el de su pestaña.
  if (route.view === "zomboid") {
    const s = ZOMBOID_COPY[lang].seo;
    const sec = route.pzSection ?? "home";
    const detail = sec !== "home" && route.detail ? s.detail[sec] : undefined;
    // Con los espacios de más de su nombre afuera (ver `tidyTitleName`): sale igual en el título, la descripción y og:*.
    return detail && detailName ? detail(tidyTitleName(detailName), via ?? undefined) : s[sec];
  }
  // Rust (2026-10-05): la portada, cada pestaña y cada ficha de Objetos. Una ficha sin nombre todavía (el archivo no
  // llegó al navegador) lleva el de su pestaña.
  if (route.view === "terraria") {
    const c = TERRARIA_COPY[lang];
    if (route.trSection === "items" && route.detail && detailName) return c.detailSeo(detailName, trHas ?? undefined);
    if (route.trSection === "patches" && route.detail && detailName) return c.patchSeo(detailName);
    return c.seo[route.trSection ?? "home"];
  }
  if (route.view === "rust") {
    const r = RUST_COPY[lang];
    if (route.rsSection === "items" && route.detail && detailName) return r.detailSeo(detailName, rsHas ?? undefined);
    if (route.rsSection === "farming" && route.detail) {
      const fc = FARMING_COPY[lang].seo;
      if (route.detail === "genetics") return fc.genetics;
      if (detailName) return fc.plant(detailName);
    }
    if (route.rsSection === "patches" && route.detail && detailName) return PATCHES_COPY[lang].seo.edition(detailName);
    if (route.rsSection === "monuments" && route.detail && detailName) return MONUMENTS_COPY[lang].seo.monument(detailName);
    // Un circuito listo de Electricidad: su nombre y su explicación (los anota `circuits.ts`).
    const circuit = route.rsSection === "electricity" ? circuitMeta(route.detail) : undefined;
    if (circuit) return r.circuitSeo(circuit.name[lang], circuit.about[lang]);
    return r.seo[route.rsSection ?? "home"];
  }
  // Stardew Valley (2026-10-22): la portada, cada pestaña y cada ficha de objeto, aldeano o monstruo. Una ficha sin nombre todavía
  // (el archivo no llegó al navegador, o no existe) lleva el de su pestaña. `sdHas` son los bits de la lista: la ficha
  // de objeto sólo promete lo que tiene.
  if (route.view === "stardew") {
    const c = STARDEW_COPY[lang];
    const sec = route.sdSection ?? "home";
    if (sec === "items" && route.detail && detailName) return c.itemSeo(detailName, sdHas ?? undefined);
    if (sec === "villagers" && route.detail && detailName) return c.villagerSeo(detailName);
    if (sec === "mines" && route.detail && detailName) return c.monsterSeo(detailName);
    return c.seo[sec];
  }
  // Warframe (2026-10-27): la portada y, cuando tengan página, cada pestaña (una sin página muestra la portada).
  if (route.view === "warframe") {
    const c = WF_COPY[lang];
    const sec = route.wfSection ?? "home";
    if (route.detail && detailName) {
      if (sec === "arsenal") return c.detailSeo.arsenal(detailName);
      if (sec === "relics") return c.detailSeo.relics(detailName);
      if (sec === "farming") return c.detailSeo.farming(detailName);
      if (sec === "mods") return c.detailSeo.mod(detailName, !!wf?.arcane);
      if (sec === "star-chart" && wf?.planet) return c.detailSeo["star-chart"](detailName, (lang === "es" && wf.planet[1]) || wf.planet[0], wf.type ?? "");
    }
    return c.seo[sec];
  }
  // Age of Empires II (2026-11-20): la portada, cada pestaña y, con nombre, la ficha de civ o de mapa.
  if (route.view === "aoe2") {
    const c = AOE2_COPY[lang];
    const sec = route.a2Section ?? "home";
    if (sec !== "home" && route.detail && detailName) return c.detailSeo(sec, detailName);
    return c.seo[sec];
  }
  // Company of Heroes 3 (2026-11-04): la portada, cada pestaña y, con nombre, la ficha.
  if (route.view === "coh3") {
    // CoH2 y CoH1 (2026-11-06): sus textos propios.
    if (route.cohGame && route.cohGame !== "coh3") return cohGameSeo(route.cohGame, lang, route.c3Section ?? "home", route.detail ? detailName : null);
    const c = COH3_COPY[lang];
    const sec = route.c3Section ?? "home";
    if (sec !== "home" && route.detail && detailName) return c.detailSeo(sec, detailName);
    return c.seo[sec];
  }
  // CS2 (2026-11-03): la portada, cada pestaña y, con nombre, la ficha (skin, caja o colección).
  if (route.view === "cs2") {
    const c = CS2_COPY[lang];
    const sec = route.c2Section ?? "home";
    if (sec === "skins" || sec === "cases" || sec === "collections") if (route.detail && detailName) return c.detailSeo[sec](detailName);
    if (sec === "patches" && route.detail && detailName) return c.patchSeo(detailName, !isPatchName(detailName));
    if ((sec === "teams" || sec === "players" || sec === "esports") && route.detail && detailName) return c.esSeo[sec](detailName);
    return c.seo[sec];
  }
  // Lo que queda son la portada y las dos páginas legales.
  const page = seo[route.view];
  return { title: page.title(), description: page.description() };
}

/**
 * De slug a nombre traducido, para las dos pestañas de Deadlock con detalle.
 *
 * Los slugs salen de `deadlockDetailSlugs`, que los arma en el mismo orden que
 * los ids, así que emparejarlos por posición es lo que ata un slug a su
 * entidad. Es el mismo emparejamiento que hace la app;
 * `pageMetaDeadlockParity.test.ts` lo compara contra ella para que no puedan
 * separarse.
 */
function detailNames(data: SitemapData, lang: Lang): Record<string, string> {
  const out: Record<string, string> = {};

  const dlSlugs = deadlockDetailSlugs(data);
  dlSlugs.heroes.forEach((slug, i) => {
    const id = data.dlHeroIds[i];
    out[`dl-meta/${slug}`] = say(data.dlHeroes[id]?.name as Localized, lang, slug);
    out[`dl-heroes/${slug}`] = out[`dl-meta/${slug}`];
  });
  dlSlugs.items.forEach((slug, i) => {
    const id = data.dlItemIds[i];
    out[`dl-items/${slug}`] = say(data.dlItems[id]?.name as Localized, lang, slug);
  });
  dlSlugs.heroes.forEach((slug, i) => {
    const id = data.dlHeroIds[i];
    const builds = data.dlBuilds?.[id];
    if (!builds) return;
    const hero = say(data.dlHeroes[id]?.name as Localized, lang, slug);
    out[`dl-builds/${slug}`] = hero;
    out["dl-builds/roulette"] = "roulette";
    for (const b of builds) out[`dl-builds/${slug}/${b.id}`] = `${b.name || `Build #${b.id}`}${BUILD_NAME_SEP}${hero}`;
  });
  // El ranking de cada héroe y las sub-pestañas del ranking (2026-11-17).
  dlSlugs.heroes.forEach((slug, i) => {
    out[`dl-ladder/${slug}`] = say(data.dlHeroes[data.dlHeroIds[i]]?.name as Localized, lang, slug);
  });
  for (const t of LADDER_SUBTABS) out[`dl-ladder/${t}`] = t;
  // Los récords de cada héroe (2026-11-18).
  dlSlugs.heroes.forEach((slug, i) => {
    out[`dl-heroes/records/${slug}`] = say(data.dlHeroes[data.dlHeroIds[i]]?.name as Localized, lang, slug);
    out[`dl-heroes/duos/${slug}`] = say(data.dlHeroes[data.dlHeroIds[i]]?.name as Localized, lang, slug);
  });
  for (const e of data.dlNews ?? []) out[`dl-patches/${e.slug}`] = e.title;
  for (const l of data.p2?.leagues ?? []) out[`p2-economy/${l.slug}`] = l.name;
  for (const e of data.p2?.editions ?? []) out[`p2-patches/${e.slug}`] = e.version;
  for (const e of data.p2?.entries ?? []) out[`p2-encyclopedia/${e.id}`] = lang === "es" ? e.es || e.en : e.en;
  for (const e of data.vh?.entries ?? []) out[`vh-${e.tab}/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  for (const e of data.d2?.index ?? []) out[`d2-${e.sec}/${e.id}`] = lang === "es" ? e.es || e.en : e.en;
  for (const p of data.d2?.patches ?? []) out[`d2-patches/${p.slug}`] = p.version;
  // En español, las fichas de una sección que el juego llama igual llevan el inglés entre paréntesis (ver `esHeadNames`).
  const pzHead = new Map<string, Map<string, string>>();
  if (lang === "es") {
    const bySec = new Map<string, { id: string; en: string; es: string }[]>();
    for (const e of data.zb?.index ?? []) {
      if (!bySec.has(e.sec)) bySec.set(e.sec, []);
      bySec.get(e.sec)!.push(e);
    }
    for (const [sec, rows] of bySec) pzHead.set(sec, esHeadNames(rows));
  }
  for (const e of data.zb?.index ?? [])
    out[`zb-${e.sec}/${e.id}`] = lang === "es" ? pzHead.get(e.sec)?.get(e.id) || e.es || e.en : e.en;
  for (const p of data.zb?.patches ?? []) out[`zb-patches/${p.slug}`] = p.version;
  for (const e of data.vh?.editions ?? []) {
    const name = (lang === "es" && e.title.es) || e.title.en;
    out[`vh-patches/${e.slug}`] = name ? `${e.version} — ${name}` : e.version;
  }
  for (const e of data.rs?.items ?? []) out[`rs-items/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  for (const e of data.tr?.items ?? []) out[`tr-items/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  for (const e of data.tr?.patches ?? []) out[`tr-patches/${e.slug}`] = e.v;
  for (const e of data.sd?.items ?? []) out[`sd-items/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  for (const e of data.sd?.villagers ?? []) out[`sd-villagers/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  for (const e of data.sd?.monsters ?? []) out[`sd-mines/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  for (const tab of ["arsenal", "relics", "farming", "mods", "star-chart"] as const) {
    for (const e of data.wf?.[tab] ?? []) out[`wf-${tab}/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  }
  for (const tab of ["skins", "cases", "collections"] as const) {
    for (const e of data.c2?.[tab] ?? []) out[`c2-${tab}/${e.slug}`] = e.name;
  }
  for (const e of data.c2?.patches ?? []) out[`c2-patches/${e.slug}`] = patchName(e, lang);
  for (const tab of ["units", "weapons", "battlegroups", "maps", "patches"] as const) {
    for (const e of data.c3?.[tab] ?? []) out[`c3-${tab}/${e.slug}`] = e.name[lang] || e.name.en;
  }
  for (const e of data.a2?.civs ?? []) out[`a2-civilizations/${e.slug}`] = e.name[lang] || e.name.en;
  for (const e of data.a2?.maps ?? []) out[`a2-maps/${e.slug}`] = e.name[lang] || e.name.en;
  for (const e of data.a2?.units ?? []) out[`a2-units/${e.slug}`] = e.name[lang] || e.name.en;
  for (const e of data.a2?.techs ?? []) out[`a2-technologies/${e.slug}`] = e.name[lang] || e.name.en;
  for (const e of data.a2?.civs ?? []) out[`a2-tech-tree/${e.slug}`] = e.name[lang] || e.name.en;
  for (const p of data.a2?.patches ?? []) out[`a2-patches/${p}`] = p;
  for (const e of data.a2?.buildOrders ?? []) out[`a2-build-orders/${e.slug}`] = e.name[lang] || e.name.en;
  for (const e of data.c2?.esports?.teams ?? []) out[`c2-teams/${e.slug}`] = e.name;
  for (const e of data.c2?.esports?.players ?? []) out[`c2-players/${e.slug}`] = e.id;
  for (const e of data.c2?.esports?.tours ?? []) out[`c2-esports/${e.slug}`] = e.name;
  for (const e of data.rs?.pages ?? []) out[`rs-${e.tab}/${e.slug}`] = lang === "es" ? e.es || e.en : e.en;
  for (const slug of data.rs?.circuits ?? []) {
    const m = circuitMeta(slug);
    // Con mayúscula, como un título: "Torreta solar" en las migas.
    if (m) out[`rs-electricity/${slug}`] = m.name[lang].charAt(0).toUpperCase() + m.name[lang].slice(1);
  }

  return out;
}

/**
 * La imagen de vista previa de una ruta.
 *
 * Héroes, objetos y ediciones tienen la suya, dibujada en el build
 * (`og/og.ts`); `/deadlock/patches` a secas lleva la de la última edición,
 * porque es la URL que se comparte. Todo lo demás usa `og.jpg`. `available`
 * dice si el build llegó a dibujarla: si no, la página vuelve a la genérica en
 * vez de apuntar a una imagen que no existe.
 */
export function ogImagePath(route: Route, latestEdition?: string): string | null {
  if (route.view !== "deadlock") return null;
  const { lang, dlSection, detail } = route;
  // Las dos páginas de un héroe comparten su imagen: es el mismo héroe.
  if ((dlSection === "meta" || dlSection === "heroes") && detail) return `/og/${lang}/deadlock/${detail}.jpg`;
  if (dlSection === "items" && detail) return `/og/${lang}/deadlock/items/${detail}.jpg`;
  if (dlSection === "patches") {
    const slug = detail ?? latestEdition;
    return slug ? `/og/${lang}/deadlock/patches/${slug}.jpg` : null;
  }
  return null;
}

export const DEFAULT_OG = `${SITE_ORIGIN}/og.jpg`;

export function ogImageUrl(route: Route, latestEdition?: string, available: (path: string) => boolean = () => true): string {
  // Diablo II tiene su propia vista previa (la puerta y el logo en llamas), para
  // que lo que se comparte en X se vea como el juego y no como la portada del sitio.
  if (route.view === "d2r") return `${SITE_ORIGIN}/d2r/og.jpg`;
  // Rust tiene la suya (un cuadro del juego con el título, `games/rust/tools/ui.py`).
  if (route.view === "rust") return `${SITE_ORIGIN}/rust/og.jpg`;
  // Terraria también (el paisaje de su portada con el logo, `games/terraria/tools/og.py`).
  if (route.view === "terraria") return `${SITE_ORIGIN}/terraria/og.jpg`;
  // Y Stardew Valley (el paisaje de la pantalla de título con el nombre en pixel, sin el logo: `games/stardew/tools/og.py`).
  if (route.view === "stardew") return `${SITE_ORIGIN}/stardew/og.jpg`;
  // Y Warframe (el azul noche con el nombre en letra, sin logos de Digital Extremes: `games/warframe/tools/og.py`).
  if (route.view === "warframe") return `${SITE_ORIGIN}/warframe/og.jpg`;
  const path = ogImagePath(route, latestEdition);
  return path && available(path) ? `${SITE_ORIGIN}${path}` : DEFAULT_OG;
}

/**
 * Los datos estructurados de una página (schema.org), como objetos.
 *
 * Poco y concreto: `WebSite` en la portada, migas de pan en las páginas de
 * Deadlock, y `NewsArticle` con fecha en cada edición de Vestigo News, que es
 * lo que puede llevarla a las noticias de Google. Nada que la página no diga.
 */
export function jsonLdFor(
  route: Route,
  lang: Lang,
  page: { title: string; description: string; canonical: string; image: string },
  data: SitemapData,
  detailName: string | null
): object[] {
  const copy = copyOf(lang);
  const brand = copy.brand;
  const home = routeUrl({ ...route, view: "home", detail: undefined });
  const org = { "@type": "Organization", name: brand, url: SITE_ORIGIN };
  const crumbs = (items: { name: string; url: string }[]) => ({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
  });

  if (route.view === "home") {
    return [{ "@context": "https://schema.org", "@type": "WebSite", name: brand, url: home, inLanguage: lang }];
  }
  if (route.view === "poe2") {
    // Vestigo › Path of Exile 2 › pestaña › categoría › ficha.
    const section = route.p2Section ?? "economy";
    const trail = [{ name: brand, url: home }, { name: "Path of Exile 2", url: routeUrl({ ...route, p2Section: "economy", detail: undefined }) }];
    if (section !== "economy") trail.push({ name: copy.poe2.tabs[section], url: routeUrl({ ...route, detail: undefined }) });
    if (section === "encyclopedia" && route.detail) {
      const cat = route.detail.split("/")[0];
      const catName = POE2_COPY[lang].enc.cats[cat as keyof Poe2Copy["enc"]["cats"]];
      if (catName) trail.push({ name: catName, url: routeUrl({ ...route, detail: cat }) });
      if (route.detail.includes("/") && detailName) trail.push({ name: detailName, url: page.canonical });
    } else if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    return trail.length > 2 ? [crumbs(trail)] : [];
  }
  if (route.view === "valheim") {
    // Vestigo › Valheim › pestaña › ficha; las ediciones de la Crónica, además, como noticia.
    const sec = route.vhSection ?? "home";
    const v = VALHEIM_COPY[lang];
    const trail = [{ name: brand, url: home }, { name: "Valheim", url: routeUrl({ ...route, vhSection: "home", detail: undefined }) }];
    const calc = CALC_COPY[lang];
    if (sec !== "home") trail.push({ name: sec === "patches" ? v.pat.tab : sec === "map" ? v.map.tab : sec === "planner" ? v.plan.tab : sec === "calculators" ? calc.tab : sec === "progress" ? PROGRESS_COPY[lang].tab : v.tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (sec === "calculators" && route.detail) trail.push({ name: calc.tools[calcTool(route.detail)].name, url: page.canonical });
    else if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    const out: object[] = trail.length > 2 ? [crumbs(trail)] : [];
    if (sec === "map" || sec === "planner" || sec === "calculators" || sec === "progress") {
      // El mapa, el Planificador y las calculadoras son herramientas: se presentan como aplicación web gratuita.
      const app = sec === "map" ? v.map : sec === "planner" ? v.plan : sec === "progress" ? PROGRESS_COPY[lang] : { seoTitle: calc.seo[calcTool(route.detail)].title, seoDesc: calc.seo[calcTool(route.detail)].description };
      out.push({
        "@context": "https://schema.org", "@type": "WebApplication", name: app.seoTitle.replace(/\s*\|.*$/, ""),
        description: app.seoDesc, url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any",
        inLanguage: lang, isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      });
    }
    const ed = sec === "patches" && route.detail ? data.vh?.editions.find((e) => e.slug === route.detail) : undefined;
    if (ed) {
      out.push({
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: page.title.replace(/\s*\|.*$/, ""),
        description: page.description,
        image: [page.image],
        datePublished: ed.date,
        dateModified: ed.date,
        author: org,
        publisher: org,
        mainEntityOfPage: page.canonical,
        inLanguage: lang,
        isAccessibleForFree: true,
        about: { "@type": "VideoGame", name: "Valheim" },
      });
    }
    return out;
  }
  if (route.view === "d2r") {
    // Vestigo › Diablo II › pestaña › ficha; el planificador, el Grial y la calculadora de drops (no las fichas de cada
    // jefe), además, como aplicaciones web gratuitas.
    const sec = route.d2Section ?? "home";
    const tabs = D2R_COPY[lang].tabs;
    const trail = [{ name: brand, url: home }, { name: "Diablo II: Resurrected", url: routeUrl({ ...route, d2Section: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    const out: object[] = trail.length > 2 ? [crumbs(trail)] : [];
    if (sec === "planner" || sec === "grail" || (sec === "drops" && !route.detail)) {
      // La calculadora se presenta con el nombre de la herramienta y no con la etiqueta corta de su pestaña ("Drops"),
      // que dice poco fuera de la barra; el planificador y el Grial ya se llaman parecido a su pestaña.
      const name = sec === "drops" ? D2R_COPY[lang].tools.drops.name : tabs[sec];
      out.push({
        "@context": "https://schema.org", "@type": "WebApplication", name, description: page.description, url: page.canonical,
        applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Diablo II: Resurrected" },
      });
    }
    return out;
  }
  if (route.view === "zomboid") {
    // Vestigo › Project Zomboid › pestaña › ficha.
    const sec = route.pzSection ?? "home";
    const trail = [{ name: brand, url: home }, { name: "Project Zomboid", url: routeUrl({ ...route, pzSection: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: ZOMBOID_COPY[lang].tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: tidyTitleName(detailName), url: page.canonical });
    const out: object[] = trail.length > 2 ? [crumbs(trail)] : [];
    // El Planificador de personaje (2026-09-30) y el de fabricación (2026-10-02) son herramientas, como los de Diablo II:
    // además, aplicaciones web gratuitas. Con el nombre de la herramienta (el título sin la marca), no con el de su solapa
    // ("Personaje", "Fabricación").
    if (sec === "planner" || sec === "crafting") {
      out.push({
        "@context": "https://schema.org", "@type": "WebApplication", name: page.title.replace(/\s*\|.*$/, ""), description: page.description,
        url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Project Zomboid" },
      });
    }
    return out;
  }
  if (route.view === "rust") {
    // Vestigo › Rust › pestaña › ficha. La portada y la calculadora de raideo, además, como aplicación web gratuita (el buscador, la cuenta del
    // wipe y las herramientas), con el nombre de la guía.
    const sec = route.rsSection ?? "home";
    const trail = [{ name: brand, url: home }, { name: "Rust", url: routeUrl({ ...route, rsSection: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: RUST_COPY[lang].tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    const out: object[] = trail.length > 2 ? [crumbs(trail)] : [];
    const genetics = sec === "farming" && route.detail === "genetics";
    if (sec === "home" || sec === "raid" || sec === "server" || sec === "electricity" || genetics) {
      const appName = genetics
        ? FARMING_COPY[lang].calc.h1
        : sec === "server"
          ? SERVER_COPY[lang].h1
          : sec === "raid"
            ? RUST_COPY[lang].raid.h1
            : sec === "electricity"
              ? page.title.replace(/\s*\|.*$/, "")
              : RUST_COPY[lang].home.h1;
      out.push({
        "@context": "https://schema.org", "@type": "WebApplication", name: appName, description: page.description,
        url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Rust" },
      });
    }
    return out;
  }
  if (route.view === "terraria") {
    const sec = route.trSection ?? "home";
    const copy = TERRARIA_COPY[lang];
    const trail = [{ name: brand, url: home }, { name: "Terraria", url: routeUrl({ ...route, trSection: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: copy.tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    const out: object[] = trail.length > 2 ? [crumbs(trail)] : [];
    if (sec === "home" || sec === "crafting" || sec === "bosses" || sec === "npcs") {
      out.push({
        "@context": "https://schema.org", "@type": "WebApplication", name: sec === "home" ? copy.home.h1 : copy[sec].h1, description: page.description,
        url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Terraria" },
      });
    }
    return out;
  }
  // Stardew Valley (2026-10-22): migas hasta la ficha, y la portada, el Centro Comunitario (la lista para tildar), la
  // calculadora de Cultivos, el buscador de Pesca, el Lector de partida y el Predictor como aplicación web gratuita; y
  // (2026-10-25) el Museo y la Isla Jengibre, que también son listas para tildar.
  if (route.view === "stardew") {
    const sec = route.sdSection ?? "home";
    const copy = STARDEW_COPY[lang];
    const trail = [{ name: brand, url: home }, { name: "Stardew Valley", url: routeUrl({ ...route, sdSection: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: copy.tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    const out: object[] = trail.length > 2 ? [crumbs(trail)] : [];
    if (sec === "home" || sec === "bundles" || sec === "crops" || sec === "fishing" || sec === "save" || sec === "predict" || sec === "museum" || sec === "island" || sec === "planner") {
      out.push({
        "@context": "https://schema.org", "@type": "WebApplication", name: sec === "home" ? copy.home.h1 : copy[sec].h1, description: page.description,
        url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Stardew Valley" },
      });
    }
    return out;
  }
  // Age of Empires II (2026-11-20): migas hasta la ficha, y la portada es una aplicación web gratuita.
  if (route.view === "aoe2") {
    const copy = AOE2_COPY[lang];
    const sec = route.a2Section ?? "home";
    const trail = [{ name: brand, url: home }, { name: copy.name, url: routeUrl({ ...route, a2Section: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: copy.tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    if (sec !== "home") return trail.length > 2 ? [crumbs(trail)] : [];
    return [{
      "@context": "https://schema.org", "@type": "WebApplication", name: copy.home.h1, description: page.description,
      url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Age of Empires II: Definitive Edition" },
    }];
  }
  // Company of Heroes 3 (2026-11-04): migas hasta la ficha, y la portada es una aplicación web gratuita.
  if (route.view === "coh3") {
    const copy = COH3_COPY[lang];
    const sec = route.c3Section ?? "home";
    const trail = [{ name: brand, url: home }, { name: "Company of Heroes 3", url: routeUrl({ ...route, c3Section: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: copy.tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    if (sec !== "home") return trail.length > 2 ? [crumbs(trail)] : [];
    return [{
      "@context": "https://schema.org", "@type": "WebApplication", name: copy.home.h1, description: page.description,
      url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Company of Heroes 3" },
    }];
  }
  // CS2 (2026-11-03): migas hasta la ficha, y la portada es una aplicación web gratuita (precios y valor esperado).
  if (route.view === "cs2") {
    const copy = CS2_COPY[lang];
    const sec = route.c2Section ?? "home";
    const trail = [{ name: brand, url: home }, { name: "Counter-Strike 2", url: routeUrl({ ...route, c2Section: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: copy.tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    if (sec !== "home") return trail.length > 2 ? [crumbs(trail)] : [];
    return [{
      "@context": "https://schema.org", "@type": "WebApplication", name: copy.home.h1, description: page.description,
      url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Counter-Strike 2" },
    }];
  }
  // Warframe (2026-10-27): migas hasta la ficha, y la portada es una aplicación web gratuita (los ciclos y lo que hay en vivo).
  if (route.view === "warframe") {
    const copy = WF_COPY[lang];
    const sec = route.wfSection ?? "home";
    const trail = [{ name: brand, url: home }, { name: "Warframe", url: routeUrl({ ...route, wfSection: "home", detail: undefined }) }];
    if (sec !== "home") trail.push({ name: copy.tabs[sec], url: routeUrl({ ...route, detail: undefined }) });
    if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
    if (sec !== "home") return trail.length > 2 ? [crumbs(trail)] : [];
    return [{
      "@context": "https://schema.org", "@type": "WebApplication", name: copy.home.h1, description: page.description,
      url: page.canonical, applicationCategory: "GameApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, about: { "@type": "VideoGame", name: "Warframe" },
    }];
  }
  if (route.view !== "deadlock") return [];

  const deadlockUrl = routeUrl({ ...route, dlSection: "meta", detail: undefined });
  const sectionUrl = routeUrl({ ...route, detail: undefined });
  const sectionName = copy.deadlock.tabs[route.dlSection as keyof typeof copy.deadlock.tabs] ?? route.dlSection;
  const trail = [{ name: brand, url: home }, { name: "Deadlock", url: deadlockUrl }];
  if (route.dlSection !== "meta") trail.push({ name: sectionName, url: sectionUrl });

  if (route.dlSection === "patches" && route.detail && detailName) {
    const edition = data.dlNews?.find((e) => e.slug === route.detail);
    trail.push({ name: detailName, url: page.canonical });
    return [
      crumbs(trail),
      {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: page.title.replace(/\s*\|.*$/, ""),
        alternativeHeadline: edition?.headline,
        description: page.description,
        image: [page.image],
        datePublished: edition?.date,
        dateModified: edition?.date,
        author: org,
        publisher: org,
        mainEntityOfPage: page.canonical,
        inLanguage: lang,
        isAccessibleForFree: true,
        about: { "@type": "VideoGame", name: "Deadlock" },
      },
    ];
  }
  if (route.detail && detailName) trail.push({ name: detailName, url: page.canonical });
  /**
   * Las tier lists se miden de nuevo todos los días (2026-11-10): se dice con la
   * fecha real de los datos (el sello del pipeline, la misma del `lastmod` del
   * sitemap), que es una de las señales de frescura que Google mira en una
   * búsqueda como "deadlock tier list". Sin sello, sin fecha.
   */
  const fecha = data.dates?.deadlock;
  if ((route.dlSection === "meta" || route.dlSection === "street-brawl") && !route.detail && fecha) {
    return [
      crumbs(trail),
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: page.title.replace(/\s*\|.*$/, ""),
        description: page.description,
        url: page.canonical,
        dateModified: fecha,
        inLanguage: lang,
        isAccessibleForFree: true,
        publisher: org,
        about: { "@type": "VideoGame", name: "Deadlock" },
      },
    ];
  }
  return [crumbs(trail)];
}

/**
 * El HTML sin comentarios. `index.html` explica sus decisiones en comentarios
 * largos y eso está bien en el repo, pero salían en cada página servida: eran
 * bytes que ningún visitante ni rastreador usa.
 */
export const stripComments = (html: string): string => html.replace(/<!--[\s\S]*?-->\s*/g, "");

export interface PrerenderPage {
  /** La ruta, tal como la pide el visitante: "/es/deadlock/items/basic-magazine". */
  path: string;
  title: string;
  description: string;
  canonical: string;
  /** hreflang → URL, incluido x-default. */
  alternates: { hreflang: string; href: string }[];
  /** Para `<html lang>`. */
  lang: Lang;
  /** Para og:locale. */
  locale: string;
  /** La imagen de la vista previa, absoluta. */
  image: string;
  /** `article` para las ediciones de Vestigo News, `website` para el resto. */
  ogType: "website" | "article";
  /** Fecha de publicación, sólo en las ediciones. */
  published?: string;
  jsonLd: object[];
  /** Fuera del índice de Google (`indexPolicy.ts`): lleva `noindex, follow`. */
  noindex?: boolean;
}

/** Qué imágenes de vista previa existen. Por defecto todas: el build lo acota a las que dibujó. */
export type OgAvailable = (path: string) => boolean;

/** Una entrada por cada dirección que el sitemap declara. */
export function prerenderPages(data: SitemapData, ogAvailable: OgAvailable = () => false): PrerenderPage[] {
  const names: Record<Lang, Record<string, string>> = {
    en: detailNames(data, "en"),
    es: detailNames(data, "es"),
  };
  // Las profesiones de los rasgos gemelos de Zomboid, por la misma clave que su nombre (ver `metaFor`).
  const vias = new Map<string, { en: string[]; es: string[] }>();
  for (const e of data.zb?.index ?? []) if (e.via) vias.set(`zb-${e.sec}/${e.id}`, e.via);

  // Lo que tiene cada ficha de Rust (receta, tienda, botín): la descripción sólo promete eso.
  const rsHas = new Map<string, RustHas>();
  for (const e of data.rs?.items ?? []) rsHas.set(`rs-items/${e.slug}`, { craft: !!e.c, shop: !!e.s, loot: !!e.l, recycle: !!e.r });

  // Lo mismo en Terraria (receta, usos, botín).
  const trHas = new Map<string, TerrariaHas>();
  for (const e of data.tr?.items ?? []) trHas.set(`tr-items/${e.slug}`, { craft: (e.has & 1) > 0, uses: (e.has & 2) > 0, drops: (e.has & 4) > 0, sources: (e.has & 8) > 0 });
  // Y en Stardew Valley (regalos, paquetes, máquinas, recetas, fuentes): los bits tal cual, `itemSeo` los lee.
  const sdHas = new Map<string, number>();
  for (const e of data.sd?.items ?? []) sdHas.set(`sd-items/${e.slug}`, e.has);
  // Y en Warframe, qué mods son arcanos (llevan otro título) y el planeta y el tipo de misión de cada nodo.
  const wfHead = new Map<string, WfHead>();
  for (const e of data.wf?.mods ?? []) if (e.arcane) wfHead.set(`wf-mods/${e.slug}`, { arcane: true });
  for (const e of data.wf?.["star-chart"] ?? []) wfHead.set(`wf-star-chart/${e.slug}`, { planet: e.planet, type: e.type });

  return sitemapPaths(data).map((path) => {
    const route = parseRoute(path);
    const lang = route.lang;
    const detailKey = !route.detail
      ? null
      : route.view === "deadlock"
        ? `dl-${route.dlSection}/${route.detail}`
        : route.view === "poe2"
          ? `p2-${route.p2Section ?? "economy"}/${route.detail}`
          : route.view === "valheim"
            ? `vh-${route.vhSection ?? "home"}/${route.detail}`
            : route.view === "d2r"
              ? `d2-${route.d2Section ?? "home"}/${route.detail}`
              : route.view === "zomboid"
                ? `zb-${route.pzSection ?? "home"}/${route.detail}`
                : route.view === "rust"
                  ? `rs-${route.rsSection ?? "home"}/${route.detail}`
                  : route.view === "terraria"
                    ? `tr-${route.trSection ?? "home"}/${route.detail}`
                    : route.view === "stardew"
                      ? `sd-${route.sdSection ?? "home"}/${route.detail}`
                      : route.view === "warframe"
                        ? `wf-${route.wfSection ?? "home"}/${route.detail}`
                        : route.view === "cs2"
                          ? `c2-${route.c2Section ?? "home"}/${route.detail}`
                          : route.view === "coh3"
                            ? `c3-${route.c3Section ?? "home"}/${route.detail}`
                            : route.view === "aoe2"
                            ? `a2-${route.a2Section ?? "home"}/${route.detail}`
                            : null;
    const detail = detailKey ? (names[lang][detailKey] ?? null) : null;
    const { title, description } = metaFor(route, lang, detail, detailKey ? vias.get(detailKey)?.[lang] : null, rsHas.get(detailKey ?? ""), trHas.get(detailKey ?? ""), sdHas.get(detailKey ?? ""), wfHead.get(detailKey ?? ""));

    const alternates = LANGS.map((l) => ({
      hreflang: l as string,
      href: routeUrl({ ...route, lang: l }),
    }));
    // Inglés es lo que recibe un idioma sin coincidencia, el mismo default que
    // usa la app.
    alternates.push({ hreflang: "x-default", href: routeUrl({ ...route, lang: "en" }) });

    const canonical = routeUrl(route);
    const image = ogImageUrl(route, data.dlNews?.[0]?.slug, ogAvailable);
    const vhEdition = route.view === "valheim" && route.vhSection === "patches" && route.detail ? data.vh?.editions.find((e) => e.slug === route.detail) : undefined;
    // Una edición de Parches de Rust (2026-10-09) también es un artículo, con su fecha.
    const rsEdition = route.view === "rust" && route.rsSection === "patches" && route.detail ? data.rs?.pages?.find((p) => p.tab === "patches" && p.slug === route.detail && p.date) : undefined;
    const isEdition = (route.view === "deadlock" && route.dlSection === "patches" && !!route.detail) || !!vhEdition || !!rsEdition;
    const edition = vhEdition ?? (rsEdition ? { date: rsEdition.date! } : isEdition ? data.dlNews?.find((e) => e.slug === route.detail) : undefined);
    return {
      path,
      title,
      description,
      canonical,
      alternates,
      lang,
      locale: lang === "es" ? "es_AR" : "en_US",
      image,
      ogType: isEdition ? "article" : "website",
      ...(edition ? { published: edition.date } : {}),
      jsonLd: jsonLdFor(route, lang, { title, description, canonical, image }, data, detail),
      ...(isIndexable(path) ? {} : { noindex: true }),
    };
  });
}

const escape = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * El index.html del build con el `<head>` de esta página.
 *
 * Sustituye en vez de agregar: el HTML base ya trae un título y unas etiquetas
 * og genéricas, y dejarlas al lado de las buenas es pedirle al scraper que
 * elija. Cada reemplazo es sobre una etiqueta que index.html tiene garantizada,
 * y `prerender.test.ts` falla si alguna deja de estar.
 */
/**
 * @param body La app ya renderizada a texto. Va adentro de `<div id="root">`.
 *   Sin esto el HTML servido son ~4 KB de `<head>` y un div vacío, que es lo
 *   que un rastreador sin JavaScript ve como página en blanco.
 */
export function renderHtml(
  html: string,
  page: PrerenderPage,
  brand: string,
  body?: string
): string {
  const meta = (attr: "name" | "property", key: string, content: string) =>
    `<meta ${attr}="${key}" content="${escape(content)}">`;

  const head = [
    ...(page.noindex ? [meta("name", "robots", "noindex, follow")] : []),
    meta("name", "description", page.description),
    `<link rel="canonical" href="${escape(page.canonical)}">`,
    ...page.alternates.map(
      (a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${escape(a.href)}" data-vestigo>`
    ),
    meta("property", "og:type", page.ogType),
    ...(page.published ? [meta("property", "article:published_time", page.published)] : []),
    meta("property", "og:site_name", brand),
    meta("property", "og:locale", page.locale),
    meta("property", "og:title", page.title),
    meta("property", "og:description", page.description),
    meta("property", "og:url", page.canonical),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", page.title),
    meta("name", "twitter:description", page.description),
    // La imagen se vuelve a declarar porque el borrado de abajo se lleva TODAS
    // las og y twitter, incluida esta. Sacarla sin reponerla dejaría la tarjeta
    // sin imagen, que es empeorar justo lo que este archivo viene a arreglar.
    meta("property", "og:image", page.image),
    meta("property", "og:image:width", "1200"),
    meta("property", "og:image:height", "630"),
    meta("property", "og:image:alt", page.title),
    meta("name", "twitter:image", page.image),
  ].join("\n    ");
  // `</script` adentro del JSON cerraría la etiqueta antes de tiempo.
  const jsonLd = page.jsonLd.length
    ? `\n    <script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/<\//g, "<\\/")}</script>`
    : "";

  // Todos los reemplazos con datos van por función y no por texto: en un texto
  // de reemplazo, `$&`, `$'` o `` $` `` insertan partes del documento, y un
  // título o un cuerpo que los contuviera rompería el HTML (auditoría, 2026-09-28).
  return (
    html
      // El idioma de la página: `index.html` dice "en", y todas las páginas en
      // español salían declaradas en inglés (hasta el 2026-09-30).
      .replace(/<html lang="[^"]*"/, () => `<html lang="${page.lang}"`)
      .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escape(page.title)}</title>`)
      // Fuera todo lo que este bloque vuelve a declarar, para no dejar dos
      // versiones de la misma etiqueta. `\s+` y no un espacio: en `index.html`
      // las etiquetas largas cortan la línea después de `<meta` (desde el
      // 25/9), y con un espacio fijo no se borraban. Cada página salía con dos
      // descripciones, la genérica en inglés primero —la que mostraban X y
      // Discord al compartir un enlace— hasta el 2026-09-30.
      .replace(/\s*<meta\s+name="description"[^>]*>/g, "")
      .replace(/\s*<meta\s+name="robots"[^>]*>/g, "")
      .replace(/\s*<link\s+rel="canonical"[^>]*>/g, "")
      .replace(/\s*<meta\s+property="og:[^"]+"[^>]*>/g, "")
      .replace(/\s*<meta\s+name="twitter:[^"]+"[^>]*>/g, "")
      .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
      .replace("</head>", () => `    ${head}${jsonLd}\n  </head>`)
      // El div de montaje deja de estar vacío. Se busca por su id y no por
      // posición: si `index.html` cambiara de forma, esto deja de sustituir y se
      // nota, en vez de escribir el cuerpo en el lugar equivocado.
      .replace('<div id="root"></div>', () => `<div id="root">${body ?? ""}</div>`)
  );
}
