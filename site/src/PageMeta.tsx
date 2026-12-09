import { useEffect } from "react";
import { useCopy, useLang } from "./i18n";
import { LANGS, routeUrl, type PzTab, type Route } from "./route";
import { BUILD_NAME_SEP, LADDER_SUBTABS, metaFor, ogImageUrl } from "./prerender";
import { editions } from "./deadlockNewsData";
import { heroes as dlHeroSlugs, items as dlItemSlugs } from "./deadlockSlugs";
import { buildHeroes, PUBLISHED_BAND as DL_PUBLISHED_BAND } from "./deadlockData";
import { buildItems as buildDlItems } from "./deadlockItemsData";
import { loadHeroCommunityBuilds, peekHeroCommunityBuilds } from "./deadlockCommunityBuilds";
import { LEAGUES } from "./poe2EconomyData";
import { EDITIONS as P2_EDITIONS } from "./poe2PatchesData";
import { loadIndex as loadP2Index, peekIndex as peekP2Index } from "./poe2EncyclopediaData";
import { loadIndex as loadVhIndex, peekIndex as peekVhIndex } from "./valheimData";
import { loadD2Index, peekD2Index } from "./d2r/index";
import { loadPzNames, peekPzName } from "./zomboid/index";
import { pzPatchName } from "./zomboid/patches/slug";
import { loadItem as loadRsItem, peekItem as peekRsItem } from "./rust/items/data";
import { loadItem as loadTrItem, peekItem as peekTrItem } from "./terraria/data";
import { loadPatch as loadTrPatch, peekPatch as peekTrPatch } from "./terraria/patches/data";
import { findMonster as findSdMonster, findVillager as findSdVillager, loadItem as loadSdItem, loadMines as loadSdMines, loadVillagers as loadSdVillagers, HAS as SD_HAS, peekItem as peekSdItem, peekMines as peekSdMines, peekVillagers as peekSdVillagers } from "./stardew/data";
import { isDataTab as isWfTab, loadFicha as loadWfFicha, peekFicha as peekWfFicha } from "./warframe/data";
import { isDataTab as isCs2Tab, loadFicha as loadCs2Ficha, peekFicha as peekCs2Ficha } from "./cs2/data";
import { isDataTab as isCoh3Tab, loadFicha as loadCoh3Ficha, peekFicha as peekCoh3Ficha } from "./coh3/data";
import { loadPatchIndex, peekPatchIndex } from "./cs2/patches/data";
import { patchName } from "./cs2/patches/names";
import { loadIndex as loadEsIndex, peekIndex as peekEsIndex } from "./cs2/esports/teams/data";
import { loadFarming as loadRsFarming, peekFarming as peekRsFarming } from "./rust/farming/data";
import { loadEdition as loadRsEdition, peekEdition as peekRsEdition } from "./rust/patches/data";
import { loadMonuments as loadRsMonuments, peekMonuments as peekRsMonuments } from "./rust/monuments/data";
import { circuitMeta } from "./rust/electric/circuitMeta";
import { loadEditions as loadVhEditions, peekEditions as peekVhEditions } from "./valheimPatchesData";

/**
 * What a search engine and a chat preview see.
 *
 * A single-page app keeps its <head> from the first HTML it was served, so
 * without this every screen would share one title, one description and one
 * canonical — and Google would have no way to tell the tier list from the item
 * stats. Each navigation rewrites them.
 *
 * Renders nothing: it is a side effect on the document, and keeping it a
 * component means it re-runs on the same signal the page does.
 */

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

/**
 * Tell Google the two translations are the same page.
 *
 * Rebuilt wholesale each time rather than patched: the set of alternates is
 * small, and reusing stale ones is how a page ends up pointing at the wrong
 * translation of itself.
 */
function setAlternates(route: Route) {
  document.head
    .querySelectorAll('link[rel="alternate"][data-vestigo]')
    .forEach((el) => el.remove());

  const add = (hreflang: string, href: string) => {
    const el = document.createElement("link");
    el.rel = "alternate";
    el.hreflang = hreflang;
    el.href = href;
    el.setAttribute("data-vestigo", "");
    document.head.appendChild(el);
  };

  for (const lang of LANGS) add(lang, routeUrl({ ...route, lang }));
  // English is what an unmatched language gets, the same default the app uses.
  add("x-default", routeUrl({ ...route, lang: "en" }));
}

/**
 * La ficha de Zomboid cuyo nombre hay que buscar, o `null` si la ruta no es una. `patches` queda afuera: sus páginas no
 * están en el índice de nombres, y el nombre de una versión sale del slug mismo si tiene página (`pzPatchName`, en
 * `dlDetailName`).
 */
function pzNameKey(route: Route): { sec: PzTab; id: string } | null {
  const sec = route.pzSection;
  if (route.view !== "zomboid" || !route.detail || !sec || sec === "home" || sec === "patches") return null;
  return { sec, id: route.detail };
}

/** The display name behind a detail slug, in the language on screen. */
function dlDetailName(route: Route, lang: "en" | "es"): string | null {
  if (!route.detail) return null;
  if (route.view === "deadlock") {
    if (route.dlSection === "meta" || route.dlSection === "heroes") {
      // Récords y dúos de un héroe (`records/<héroe>`, `duos/<héroe>`) se nombran por el héroe, como en `metaFor`.
      // Sin esto el título quedaba el de la lista de Héroes apenas cargaba la página (2026-12-09).
      const id = dlHeroSlugs.toId.get(route.detail.replace(/^(records|duos)\//, ""));
      if (!id) return null;
      const hero = buildHeroes(DL_PUBLISHED_BAND, lang).find((h) => String(h.heroId) === id);
      return hero?.name ?? null;
    }
    if (route.dlSection === "items") {
      const id = dlItemSlugs.toId.get(route.detail);
      if (!id) return null;
      const item = buildDlItems(DL_PUBLISHED_BAND, lang).find((i) => String(i.itemId) === id);
      return item?.name ?? null;
    }
    if (route.dlSection === "patches") return editions.find((e) => e.slug === route.detail)?.title ?? null;
    // Ranking (2026-11-17): una sub-pestaña se nombra a sí misma; un héroe, por su nombre (ver `metaFor`).
    if (route.dlSection === "ladder") {
      if ((LADDER_SUBTABS as readonly string[]).includes(route.detail)) return route.detail;
      const id = dlHeroSlugs.toId.get(route.detail);
      return id ? (buildHeroes(DL_PUBLISHED_BAND, lang).find((h) => String(h.heroId) === id)?.name ?? null) : null;
    }
    // Builds (2026-11-15): el héroe de la biblioteca, o "<build>␟<héroe>" en la ficha (ver `metaFor`).
    if (route.dlSection === "builds") {
      const [slug, buildId] = route.detail.split("/");
      const id = dlHeroSlugs.toId.get(slug);
      const hero = id ? buildHeroes(DL_PUBLISHED_BAND, lang).find((h) => String(h.heroId) === id)?.name : undefined;
      if (!hero) return null;
      if (!buildId) return hero;
      const b = peekHeroCommunityBuilds(Number(id))?.builds.find((x) => String(x.id) === buildId);
      return `${b?.name || `Build #${buildId}`}${BUILD_NAME_SEP}${hero}`;
    }
    return null;
  }
  if (route.view === "poe2") {
    const section = route.p2Section ?? "economy";
    if (section === "economy") return LEAGUES.find((l) => l.slug === route.detail)?.name ?? null;
    if (section === "patches") return P2_EDITIONS.find((e) => e.slug === route.detail)?.version ?? null;
    if (section === "tree" || section === "regex") return null;
    const e = peekP2Index()?.find((x) => x.id === route.detail);
    return e ? (lang === "es" ? e.es || e.en : e.en) : null;
  }
  if (route.view === "valheim" && route.vhSection === "patches" && route.detail) {
    const e = peekVhEditions()?.find((x) => x.slug === route.detail);
    if (!e) return null;
    const name = (lang === "es" && e.title.es) || e.title.en;
    return name ? `${e.version} — ${name}` : e.version;
  }
  if (route.view === "valheim" && route.detail) {
    const e = peekVhIndex()?.find((x) => x.tab === route.vhSection && x.slug === route.detail);
    return e ? (lang === "es" ? e.es || e.en : e.en) : null;
  }
  if (route.view === "d2r" && route.detail) {
    const e = peekD2Index()?.find((x) => x.sec === route.d2Section && x.id === route.detail);
    return e ? (lang === "es" ? e.es || e.en : e.en) : null;
  }
  // Una versión de Parches de Zomboid: el nombre es la versión, que sale del slug sin bajar nada; una que no tiene
  // página no tiene nombre, y el <head> queda el de la lista, como la página.
  if (route.view === "zomboid" && route.pzSection === "patches" && route.detail) return pzPatchName(route.detail);
  const pz = pzNameKey(route);
  if (pz) {
    const e = peekPzName(pz.sec, pz.id);
    return e ? (lang === "es" ? e.esHead || e.es || e.en : e.en) : null;
  }
  // Una versión de Parches de Terraria: su número.
  if (route.view === "terraria" && route.trSection === "patches" && route.detail) return peekTrPatch(route.detail)?.v ?? null;
  // Una ficha de Objetos de Terraria: igual, de su archivo.
  if (route.view === "terraria" && route.trSection === "items" && route.detail) {
    const f = peekTrItem(route.detail);
    return f ? (lang === "es" && f.name[1]) || f.name[0] : null;
  }
  // Una ficha de Objetos de Stardew Valley: el nombre sale de su archivo (uno de los 64 repartidos), que la pestaña pide
  // igual. Una que no existe (`null`) no tiene nombre y el <head> queda el de la lista, como la página.
  if (route.view === "stardew" && route.sdSection === "items" && route.detail) {
    const f = peekSdItem(route.detail);
    return f ? (lang === "es" && f.name[1]) || f.name[0] : null;
  }
  // Un aldeano, de `villagers.json`; por su slug en cualquiera de los dos idiomas, como la pestaña.
  if (route.view === "stardew" && route.sdSection === "villagers" && route.detail) {
    const list = peekSdVillagers();
    const v = list && findSdVillager(list, route.detail);
    return v ? (lang === "es" && v.name[1]) || v.name[0] : null;
  }
  // Un monstruo de Minas y combate, de `mines.json`; por su slug en cualquiera de los dos idiomas, como la pestaña.
  if (route.view === "stardew" && route.sdSection === "mines" && route.detail) {
    const d = peekSdMines();
    const m = d && findSdMonster(d, route.detail);
    return m ? (lang === "es" && m.name[1]) || m.name[0] : null;
  }
  // Una ficha de Warframe (Arsenal, Reliquias, Dónde farmear, Mods o un nodo del mapa estelar): el nombre sale de su archivo (uno de los 32 de la
  // pestaña), que la pestaña pide igual. Una que no existe (`null`) no tiene nombre y el <head> queda el de la lista.
  if (route.view === "warframe" && isWfTab(route.wfSection) && route.detail) {
    const f = peekWfFicha(route.wfSection, route.detail);
    return f ? (lang === "es" && f.name[1]) || f.name[0] : null;
  }
  // Una ficha de la etapa 6b de CS2 (equipo, jugador o torneo): su nombre sale del índice de fichas.
  if (route.view === "cs2" && (route.c2Section === "teams" || route.c2Section === "players" || route.c2Section === "esports") && route.detail) {
    const ix = peekEsIndex();
    if (!ix) return null;
    if (route.c2Section === "teams") return ix.teams.find((x) => x.slug === route.detail)?.name ?? null;
    if (route.c2Section === "players") return ix.players.find((x) => x.slug === route.detail)?.id ?? null;
    return ix.tours.find((x) => x.slug === route.detail)?.name ?? null;
  }
  // Una edición de Parches de CS2: su nombre sale del índice ("Parche del 28 de octubre de 2026" o el título).
  if (route.view === "cs2" && route.c2Section === "patches" && route.detail) {
    const e = peekPatchIndex()?.find((x) => x.slug === route.detail);
    return e ? patchName(e, lang) : null;
  }
  // Una ficha del explorador de CoH3 (unidad, arma o battlegroup): el nombre en el idioma, de su archivo.
  if (route.view === "coh3" && isCoh3Tab(route.c3Section) && route.detail) {
    const f = peekCoh3Ficha<{ name: { en: string; es?: string | null } | null }>(route.c3Section, route.detail, route.cohGame);
    return f?.name ? (lang === "es" && f.name.es) || f.name.en : null;
  }
  // Una ficha de CS2: el nombre (en inglés en los dos idiomas) y la fase, de su archivo.
  if (route.view === "cs2" && isCs2Tab(route.c2Section) && route.detail) {
    const f = peekCs2Ficha(route.c2Section, route.detail);
    return f ? ("phase" in f && f.phase ? `${f.name} · ${f.phase}` : f.name) : null;
  }
  // Una ficha de Objetos de Rust: el nombre sale de su archivo (uno de los 32 repartidos), que la pestaña pide igual.
  if (route.view === "rust" && route.rsSection === "items" && route.detail) {
    const f = peekRsItem(route.detail);
    return f ? (lang === "es" ? f.name.es || f.name.en : f.name.en) : null;
  }
  // Una planta de Granjas (2026-10-09): el nombre sale de `farming.json`, que la pestaña pide igual.
  if (route.view === "rust" && route.rsSection === "farming" && route.detail && route.detail !== "genetics") {
    const p = peekRsFarming()?.plants.find((x) => x.id === route.detail);
    return p ? (lang === "es" ? p.name.es || p.name.en : p.name.en) : null;
  }
  // Una edición de Parches de Rust: su nombre ("Livestock") es el mismo en los dos idiomas.
  if (route.view === "rust" && route.rsSection === "patches" && route.detail) return peekRsEdition(route.detail)?.name ?? null;
  if (route.view === "rust" && route.rsSection === "monuments" && route.detail) {
    const m = peekRsMonuments()?.monuments.find((x) => x.id === route.detail);
    return m ? (lang === "es" ? m.name.es || m.name.en : m.name.en) : null;
  }
  // Un circuito listo de Electricidad: el nombre lo anota `circuits.ts` (viaja con la pestaña).
  if (route.view === "rust" && route.rsSection === "electricity" && route.detail) return circuitMeta(route.detail)?.name[lang] ?? null;
  return null;
}

export default function PageMeta({ route }: { route: Route }) {
  const copy = useCopy();
  const { lang } = useLang();

  useEffect(() => {
    // The branching that picks which copy a page uses lives in prerender.ts and
    // is shared with the build, which writes the same head into static HTML for
    // the scrapers that never run this. Two copies of that chain would be two
    // chances to say different things about the same page.
    const apply = (detail: string | null) => {
    // Las profesiones de un rasgo gemelo de Zomboid (ver `metaFor`): llegan con los nombres de su sección.
    const key = pzNameKey(route);
    const via = key ? peekPzName(key.sec, key.id)?.via?.[lang] : null;
    const rsItem = route.view === "rust" && route.rsSection === "items" && route.detail ? peekRsItem(route.detail) : null;
    const rsHas = rsItem ? { craft: !!rsItem.craft, shop: rsItem.shops.length > 0, loot: rsItem.loot.length > 0, recycle: !!rsItem.recycle } : null;
    const trItem = route.view === "terraria" && route.trSection === "items" && route.detail ? peekTrItem(route.detail) : null;
    const trHas = trItem ? { craft: trItem.recipes.length > 0, uses: trItem.uses.length > 0, drops: trItem.drops.length > 0, sources: trItem.sources.length > 0 } : null;
    // Lo que tiene una ficha de Stardew Valley, con los mismos bits que `has` en list.json (los arma site_data.py igual):
    // sale de la ficha y no de la lista, que en frío no bajó, así el título es el mismo que el del prerender.
    const sdItem = route.view === "stardew" && route.sdSection === "items" && route.detail ? peekSdItem(route.detail) : null;
    const sdHas = sdItem
      ? (Object.keys(sdItem.tastes).length ? SD_HAS.gift : 0) |
        (sdItem.bundles.length ? SD_HAS.bundle : 0) |
        (sdItem.machines.in.length || sdItem.machines.madeIn.length ? SD_HAS.machine : 0) |
        (sdItem.recipes.make.length || sdItem.recipes.use.length ? SD_HAS.recipe : 0) |
        (sdItem.sources.length ? SD_HAS.shop : 0)
      : null;
    // Un mod o un arcano: la ficha dice cuál (el título cambia). Un nodo del mapa estelar: su planeta y su tipo de misión.
    const wfMod = route.view === "warframe" && route.wfSection === "mods" && route.detail ? peekWfFicha("mods", route.detail) : null;
    const wfNode = route.view === "warframe" && route.wfSection === "star-chart" && route.detail ? peekWfFicha("star-chart", route.detail) : null;
    const wfHead = wfMod ? { arcane: wfMod.kind === "arcane" } : wfNode ? { planet: wfNode.planet, type: wfNode.type } : null;
    const { title, description } = metaFor(route, lang, detail, via, rsHas, trHas, sdHas, wfHead);
    const url = routeUrl(route);

    document.title = title;
    setMeta("name", "description", description);
    setCanonical(url);
    setAlternates(route);

    // Open Graph, kept in step with the page.
    //
    // Worth knowing what this does and does not buy: the scrapers behind link
    // previews do not run JavaScript, so they read the tags baked into
    // index.html and never see these. Rewriting them here is for the crawlers
    // that do execute the page — Google among them — and for anything reading
    // the live DOM. The card someone sees when they paste a link comes from
    // index.html, which is why the image is declared in both places.
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    const isEdition = route.view === "deadlock" && route.dlSection === "patches" && !!detail;
    setMeta("property", "og:type", isEdition ? "article" : "website");
    setMeta("property", "og:site_name", copy.brand);
    setMeta("property", "og:locale", lang === "es" ? "es_AR" : "en_US");
    // La misma imagen que el HTML estático: la del héroe, el objeto o la
    // edición cuando la tienen (ver `ogImageUrl`), y `og.jpg` para el resto.
    const image = ogImageUrl(route, editions[0]?.slug);
    setMeta("property", "og:image", image);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);
    };
    apply(dlDetailName(route, lang));
    // Una ficha de la enciclopedia de PoE2 saca su nombre del índice, que se
    // pide aparte: si todavía no llegó, se vuelve a escribir el <head> cuando
    // llega, así el título no se queda en el genérico de la pestaña.
    if (route.view === "poe2" && route.p2Section === "encyclopedia" && route.detail?.includes("/") && !peekP2Index()) {
      let vivo = true;
      loadP2Index().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Igual para una ficha de Valheim: el nombre sale del índice de la sección.
    if (route.view === "valheim" && route.vhSection === "patches" && route.detail && !peekVhEditions()) {
      let vivo = true;
      loadVhEditions().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    if (route.view === "valheim" && route.vhSection !== "patches" && route.detail && !peekVhIndex()) {
      let vivo = true;
      loadVhIndex().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para la ficha de una build, con las builds de su héroe.
    if (route.view === "deadlock" && route.dlSection === "builds" && route.detail?.includes("/")) {
      const heroId = Number(dlHeroSlugs.toId.get(route.detail.split("/")[0]));
      if (Number.isFinite(heroId) && peekHeroCommunityBuilds(heroId) === undefined) {
        let vivo = true;
        loadHeroCommunityBuilds(heroId).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
        return () => { vivo = false; };
      }
    }
    // Y para una ficha de Diablo II, con el índice de su wiki.
    if (route.view === "d2r" && route.detail && !peekD2Index()) {
      let vivo = true;
      loadD2Index().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una de Project Zomboid, con los nombres de su sección (no los de todas: ver `zomboid/index.ts`).
    const pz = pzNameKey(route);
    if (pz && !peekPzName(pz.sec, pz.id)) {
      let vivo = true;
      loadPzNames(pz.sec).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para un circuito listo de Rust, con los circuitos (que la pestaña ya pidió).
    if (route.view === "rust" && route.rsSection === "electricity" && route.detail && !circuitMeta(route.detail)) {
      let vivo = true;
      import("./rust/electric/circuits").then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    if (route.view === "terraria" && route.trSection === "patches" && route.detail && peekTrPatch(route.detail) === undefined) {
      let vivo = true;
      loadTrPatch(route.detail).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una ficha de Terraria, igual.
    if (route.view === "terraria" && route.trSection === "items" && route.detail && peekTrItem(route.detail) === undefined) {
      let vivo = true;
      loadTrItem(route.detail).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una ficha de Stardew Valley: el archivo del objeto, o los aldeanos.
    if (route.view === "stardew" && route.sdSection === "items" && route.detail && peekSdItem(route.detail) === undefined) {
      let vivo = true;
      loadSdItem(route.detail).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    if (route.view === "stardew" && route.sdSection === "villagers" && route.detail && !peekSdVillagers()) {
      let vivo = true;
      loadSdVillagers().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    if (route.view === "stardew" && route.sdSection === "mines" && route.detail && !peekSdMines()) {
      let vivo = true;
      loadSdMines().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una ficha de Warframe: su archivo.
    if (route.view === "warframe" && isWfTab(route.wfSection) && route.detail && peekWfFicha(route.wfSection, route.detail) === undefined) {
      let vivo = true;
      loadWfFicha(route.wfSection, route.detail).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una ficha de la etapa 6b de CS2: el índice de fichas.
    if (route.view === "cs2" && (route.c2Section === "teams" || route.c2Section === "players" || route.c2Section === "esports") && route.detail && !peekEsIndex()) {
      let vivo = true;
      loadEsIndex().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una edición de Parches de CS2: el índice.
    if (route.view === "cs2" && route.c2Section === "patches" && route.detail && !peekPatchIndex()) {
      let vivo = true;
      loadPatchIndex().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una ficha del explorador de CoH3: su archivo.
    if (route.view === "coh3" && isCoh3Tab(route.c3Section) && route.detail && peekCoh3Ficha(route.c3Section, route.detail, route.cohGame) === undefined) {
      let vivo = true;
      loadCoh3Ficha(route.c3Section, route.detail, route.cohGame).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una ficha de CS2: su archivo.
    if (route.view === "cs2" && isCs2Tab(route.c2Section) && route.detail && peekCs2Ficha(route.c2Section, route.detail) === undefined) {
      let vivo = true;
      loadCs2Ficha(route.c2Section, route.detail).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    // Y para una ficha de Rust, con el archivo de la ficha (que la pestaña ya pidió).
    if (route.view === "rust" && route.rsSection === "items" && route.detail && peekRsItem(route.detail) === undefined) {
      let vivo = true;
      loadRsItem(route.detail).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    if (route.view === "rust" && route.rsSection === "patches" && route.detail && peekRsEdition(route.detail) === undefined) {
      let vivo = true;
      loadRsEdition(route.detail).then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    if (route.view === "rust" && route.rsSection === "monuments" && route.detail && !peekRsMonuments()) {
      let vivo = true;
      loadRsMonuments().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
    if (route.view === "rust" && route.rsSection === "farming" && route.detail && !peekRsFarming()) {
      let vivo = true;
      loadRsFarming().then(() => vivo && apply(dlDetailName(route, lang)), () => undefined);
      return () => { vivo = false; };
    }
  }, [route, copy, lang]);

  return null;
}
