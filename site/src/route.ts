import type { Lang } from "./i18n";

/**
 * The site's addresses.
 *
 * Until now the app kept where-you-are in memory, so every screen shared one
 * URL: vestigo.gg. That is invisible to a search engine — there is only one
 * page to index, and no way to link to the tier list or to a single unit.
 *
 * Language leads the path (/en/…, /es/…) rather than hiding in local storage,
 * so each translation is a page of its own that Google can serve to the right
 * reader. It also means a shared link arrives in the language it was shared in.
 *
 * Pure on purpose: parsing and building live here and touch no catalog and no
 * React, so the tests can cover every shape of URL cheaply.
 */

/**
 * Las pestañas de Deadlock. Cada juego declara las suyas: una pestaña de un
 * juego no es una dirección válida en otro.
 */
export type DeadlockSection =
  | "meta"
  | "street-brawl"
  | "heroes"
  | "items"
  | "builder"
  | "builds"
  | "draft"
  | "ranks"
  | "ladder"
  | "comebacks"
  | "questions"
  | "live"
  | "map"
  | "patches"
  | "dle"
  | "player"
  | "match";
export type View = "home" | "deadlock" | "poe2" | "valheim" | "d2r" | "zomboid" | "rust" | "terraria" | "stardew" | "warframe" | "cs2" | "coh3" | "aoe2" | "privacy" | "terms";
/**
 * Las pestañas de Path of Exile 2 (2026-09-23). Economía primero, para que la
 * sección esté armada cuando salga la 1.0 (11-dic-2026); la enciclopedia y los
 * parches se suman acá cuando existan. Mismo criterio que `DeadlockSection`:
 * cada juego declara las suyas y una desconocida cae en la de por defecto.
 */
export type Poe2Section = "economy" | "encyclopedia" | "patches" | "tree" | "regex";
/**
 * Las pestañas de Valheim (2026-09-24). "home" es la portada de la sección
 * (`/valheim` a secas); las demás llevan su nombre en la URL y, opcionalmente,
 * el slug de una ficha (`/valheim/bosses/eikthyr`). "patches" es la Crónica
 * (`/valheim/patches/1-0-15`): no es una pestaña de datos del juego. "map" es
 * el mapa interactivo por semilla (`/valheim/map?seed=…`). "planner" es el
 * Planificador (`/valheim/planner?l=…`) y su hoja de ruta
 * (`/valheim/planner/route`), 2026-09-25. "calculators" son las calculadoras
 * (`/valheim/calculators/combat`) y "progress" es Mi partida (2026-10-30).
 */
export type ValheimTab = "foods" | "meads" | "weapons" | "armor" | "tools" | "building" | "materials" | "creatures" | "biomes" | "places" | "bosses";
export type ValheimSection = "home" | ValheimTab | "patches" | "map" | "planner" | "calculators" | "progress";
export const CALC_TOOLS = ["food", "combat", "comfort", "skills"] as const;
export type CalcTool = (typeof CALC_TOOLS)[number];
export const VALHEIM_TABS: ValheimTab[] = ["foods", "meads", "weapons", "armor", "tools", "building", "materials", "creatures", "biomes", "places", "bosses"];
/**
 * Diablo II: Resurrected (2026-09-29). "home" es la portada (`/d2r`); cada
 * pestaña lleva su nombre en la URL y, las que tienen fichas, el slug
 * (`/d2r/runewords/enigma`). Una dirección desconocida debajo de `/d2r` cae en
 * la portada, como en Valheim. El planificador lleva el equipo en `?b=`, que no
 * es parte de la ruta; la calculadora de drops también guarda su estado en la
 * query (`?m=`, `?i=`…) y tiene una ficha por jefe (`/d2r/drops/mephisto`).
 */
export type D2rTab = "runes" | "runewords" | "uniques" | "sets" | "bases" | "cube" | "classes" | "terror-zones" | "breakpoints" | "drops" | "planner" | "grail" | "patches";
export type D2rSection = "home" | D2rTab;
export const D2R_SECTIONS: D2rTab[] = ["runes", "runewords", "uniques", "sets", "bases", "cube", "classes", "terror-zones", "breakpoints", "drops", "planner", "grail", "patches"];
/** Las pestañas con una ficha por cosa (las que recorre el sitemap). */
export const D2R_DETAIL_SECTIONS: D2rTab[] = ["runes", "runewords", "uniques", "sets", "classes", "patches", "drops"];
/**
 * Diablo II en español lleva la dirección en español (2026-09-30):
 * `/es/d2r/palabras-runicas/enigma`, `/es/d2r/unicos/la-rechinante`. Pedido de ZoTaD: con la misma dirección en los
 * dos idiomas, quien busca en español no veía sus palabras en el enlace. Cada idioma ya era una página aparte (con su
 * hreflang), así que no se parte nada: la ruta interna sigue siendo la inglesa (`d2Section: "runewords"`,
 * `detail: "enigma"`) y sólo se traduce al escribir y leer la dirección.
 *
 * Las secciones van acá porque son pocas. Las fichas salen de los nombres del juego en español (`d2rSlugs.ts`) y las
 * anota `registerD2rSlugs` cuando se baja la sección: son ~550 y no tienen por qué viajar en la cáscara.
 */
export const D2R_SECTION_ES: Record<D2rTab, string> = {
  runes: "runas",
  runewords: "palabras-runicas",
  uniques: "unicos",
  sets: "conjuntos",
  bases: "bases",
  cube: "cubo-horadrico",
  classes: "clases",
  "terror-zones": "zonas-de-terror",
  breakpoints: "breakpoints",
  drops: "drops",
  planner: "planificador",
  grail: "grial",
  patches: "parches",
};
const D2R_SECTION_BY_ES = new Map(Object.entries(D2R_SECTION_ES).map(([tab, es]) => [es, tab as D2rTab]));

/**
 * Los slugs en español de las fichas de un juego, por pestaña: id → slug y slug → id. Sólo guarda los que cambian;
 * una ficha que no aparece se llama igual en los dos idiomas. Lo usan Diablo II, Project Zomboid y Rust.
 */
class LocalSlugs<T extends string> {
  private byTab: Partial<Record<T, { toEs: Map<string, string>; toId: Map<string, string> }>> = {};
  /**
   * Suma a lo que ya había, no lo pisa (2026-09-30): una pestaña puede anotar sólo los pocos slugs de otra que enlaza
   * (Moodles, los 30 objetos de sus consejos) sin borrar el mapa entero que anotó antes la pestaña Objetos. Todos
   * salen de la misma cuenta del build, así que un id nunca llega con dos slugs distintos.
   */
  register(slugs: Partial<Record<T, Record<string, string>>>): void {
    for (const [tab, map] of Object.entries(slugs) as [T, Record<string, string>][]) {
      const known = (this.byTab[tab] ??= { toEs: new Map(), toId: new Map() });
      for (const [id, es] of Object.entries(map)) {
        known.toEs.set(id, es);
        known.toId.set(es, id);
      }
    }
  }
  toEs(tab: T, id: string): string {
    return this.byTab[tab]?.toEs.get(id) ?? id;
  }
  toId(tab: T, slug: string): string {
    return this.byTab[tab]?.toId.get(slug) ?? slug;
  }
}

/** Los slugs en español de las fichas de Diablo II. */
const d2rSlugsEs = new LocalSlugs<D2rTab>();

/**
 * Anota los slugs en español de las fichas (`{ uniques: { "the-gnasher": "la-rechinante" } }`). Sólo las que cambian:
 * una ficha que no aparece se llama igual en los dos idiomas. La llaman la sección al cargarse (`D2r.tsx`) y el build
 * antes de armar el sitemap; hasta entonces las fichas van con el slug inglés, que también se entiende.
 */
export function registerD2rSlugs(slugs: Partial<Record<D2rTab, Record<string, string>>>): void {
  d2rSlugsEs.register(slugs);
}

/**
 * Project Zomboid (2026-09-30). Diseño: docs/design/2026-09-30-zomboid.md. La dirección lleva el nombre completo
 * (`/project-zomboid`), que es como se busca el juego. `/zomboid` a secas ya no es una página (manda con 301 a la de
 * verdad, ver `netlify.toml`): la carpeta `/zomboid/...` es de assets y no puede ser también una dirección.
 * Como Diablo II, en español las pestañas y las fichas van en español.
 */
export type PzTab = "map" | "items" | "recipes" | "crafting" | "traits" | "professions" | "planner" | "skills" | "moodles" | "server" | "patches";
export type PzSection = "home" | PzTab;
export const PZ_SEGMENT = "project-zomboid";
export const PZ_SECTIONS: PzTab[] = ["map", "items", "recipes", "crafting", "traits", "professions", "planner", "skills", "moodles", "server", "patches"];
/** Las pestañas con una ficha por cosa (`/project-zomboid/items/crowbar`). */
export const PZ_DETAIL_SECTIONS: PzTab[] = ["items", "recipes", "traits", "professions", "skills", "moodles", "server", "patches"];
/**
 * Las pestañas que ya tienen página. Las demás se muestran apagadas, no entran al sitemap, y una dirección a una de
 * ellas muestra la portada. Cada pestaña se suma acá el día que se publica: Objetos, Recetas y el Mapa, el 2026-09-30.
 *
 * Rasgos (2026-09-30) entra con `professions`: las profesiones no tienen solapa (la de "Rasgos" queda marcada en sus
 * páginas), pero sí lista (`/profesiones`) y fichas, y sin estar acá no irían al sitemap y su dirección mostraría la
 * portada.
 *
 * Personaje (`planner`, el planificador, 2026-09-30) no tiene fichas: es una página sola con el personaje en `?b=`.
 *
 * Moodles (2026-09-30): la lista de los 26 y una ficha por moodle, que así van al sitemap.
 *
 * Habilidades (2026-09-30): la lista de las 35 y una ficha por habilidad, con sus libros y la calculadora de XP.
 *
 * Servidor (2026-10-01): el generador (`/servidor`, con la configuración en `?p=&s=&i=`) y sus dos fichas del índice,
 * los presets comparados (`/servidor/presets-de-sandbox`) y la calculadora de cortes de agua y luz
 * (`/servidor/cortes-de-agua-y-luz`), que por eso está también en `PZ_DETAIL_SECTIONS`.
 *
 * Fabricación (`crafting`, el planificador de fabricación, 2026-10-02) no tiene fichas: es una página sola con lo que
 * elegiste en `?q=…`.
 *
 * Parches (2026-10-01, conectada el 2026-10-02): la lista y una página por versión (`/parches/42-21`); los slugs son
 * iguales en los dos idiomas. Sus páginas no están en el índice de fichas: el sitemap las saca de `patches/index.json`.
 */
export const PZ_PUBLISHED: PzTab[] = ["map", "items", "recipes", "crafting", "traits", "professions", "planner", "moodles", "skills", "server", "patches"];
/**
 * Fichas del índice que todavía no tienen página propia (2026-10-01): su dirección abre la pestaña, pero el sitemap y
 * el prerender las saltean. Si no, Google vería el generador de Servidor otra vez con otro título (contenido duplicado)
 * si la rama se publicara antes de la Task 5 (los cortes de agua y luz). Cada tarea saca su ficha de acá al conectar su
 * página (y `zomboidPublish.test.ts` lo vigila): los presets comparados y la calculadora de cortes salieron el
 * 2026-10-02 (Tasks 4 y 5). Queda vacía, lista para la próxima ficha que llegue al índice antes que su página.
 */
export const PZ_DETAILS_PENDING: Partial<Record<PzTab, readonly string[]>> = {};
export const PZ_SECTION_ES: Record<PzTab, string> = {
  map: "mapa",
  items: "objetos",
  recipes: "recetas",
  crafting: "fabricacion",
  traits: "rasgos",
  professions: "profesiones",
  planner: "personaje",
  skills: "habilidades",
  moodles: "moodles",
  server: "servidor",
  patches: "parches",
};
const PZ_SECTION_BY_ES = new Map(Object.entries(PZ_SECTION_ES).map(([tab, es]) => [es, tab as PzTab]));

/** Los slugs en español de las fichas de Project Zomboid. */
const pzSlugsEs = new LocalSlugs<PzTab>();

/** Anota los slugs en español de las fichas de Project Zomboid (los arma el build, como los de Diablo II). */
export function registerPzSlugs(slugs: Partial<Record<PzTab, Record<string, string>>>): void {
  pzSlugsEs.register(slugs);
}

/**
 * Rust (2026-10-05). Diseño: docs/design/2026-10-05-rust.md. Como Diablo II y Zomboid, en español las pestañas y las
 * fichas van en español. `/rust` sin idioma no es una página: la carpeta `/rust/...` es de assets (íconos, fondo) y
 * Netlify la manda con 301 a `/en/rust`.
 */
export type RustTab = "items" | "raid" | "electricity" | "farming" | "monuments" | "server" | "patches";
export type RustSection = "home" | RustTab;
export const RUST_SEGMENT = "rust";
export const RUST_SECTIONS: RustTab[] = ["items", "raid", "electricity", "farming", "monuments", "server", "patches"];
/**
 * Las pestañas con una ficha por cosa (`/rust/items/assault-rifle`). En Electricidad (2026-10-09) cada "ficha" es un
 * circuito listo (`/rust/electricity/solar-turret`) que abre el editor con ese circuito.
 */
export const RUST_DETAIL_SECTIONS: RustTab[] = ["items", "electricity", "farming", "monuments", "patches"];
/**
 * Las pestañas que ya tienen página. Las demás se muestran apagadas, no entran al sitemap, y una dirección a una de
 * ellas muestra la portada. Cada pestaña se suma acá el día que se publica.
 */
export const RUST_PUBLISHED: RustTab[] = ["items", "raid", "electricity", "farming", "monuments", "server", "patches"];
export const RUST_SECTION_ES: Record<RustTab, string> = {
  items: "objetos", raid: "raideo", electricity: "electricidad", farming: "granjas", monuments: "monumentos", server: "servidor", patches: "parches",
};
const RUST_SECTION_BY_ES = new Map(Object.entries(RUST_SECTION_ES).map(([tab, es]) => [es, tab as RustTab]));

/** Los slugs en español de las fichas de Rust. */
const rustSlugsEs = new LocalSlugs<RustTab>();

/** Anota los slugs en español de las fichas de Rust (los arma el build y la pestaña Objetos, como en Zomboid). */
export function registerRustSlugs(slugs: Partial<Record<RustTab, Record<string, string>>>): void {
  rustSlugsEs.register(slugs);
}

export const LANGS: Lang[] = ["en", "es"];
/**
 * En el orden en que se dibujan las pestañas.
 *
 * `heroes` (2026-09-22) es la tabla de los 38 con sus atributos del juego, y su
 * detalle `/deadlock/heroes/<héroe>` es **otra página** que `/deadlock/<héroe>`:
 * la de la tier list es la build y nada más (la que se abre en medio de una
 * partida); la de Héroes es el héroe entero — kit, números, enfrentamientos,
 * historia. Pedido de ZoTaD: desde la tier list "yo quiero la build nada más".
 */
export const DEADLOCK_SECTIONS: DeadlockSection[] = [
  "meta",
  "heroes",
  "items",
  "builds",
  "draft",
  "ranks",
  "ladder",
  "live",
  "questions",
  "map",
  "patches",
  "player",
];
/**
 * Las direcciones válidas, que son **más que las pestañas**.
 *
 * `/deadlock/match/<id>` es una página de verdad —es lo que alguien pega en
 * Discord— pero no una pestaña: no hay una partida "en general" que mostrar, y
 * una pestaña que no se puede apretar sin haber buscado antes no es una pestaña.
 * Por eso la lista de parseo y la de dibujo son dos.
 */
// Remontadas (2026-12-11) salió de la barra para que entre Jugador: vive dentro de Preguntas, con su dirección de siempre.
export const DEADLOCK_ROUTES: DeadlockSection[] = [...DEADLOCK_SECTIONS, "comebacks", "match", "street-brawl", "dle", "builder"];
/**
 * La tier list de Street Brawl (2026-09-24) tiene dirección propia
 * (`/deadlock/street-brawl`) pero no pestaña: es la misma pestaña Tier list en
 * otro modo de juego, y se elige con el selector de modo de su cabecera. La
 * dirección aparte es para que "deadlock street brawl tier list" encuentre una
 * página que hable de eso y no la lista rankeada.
 */
/**
 * El Deadlockdle (2026-11-04) tiene páginas pero no pestaña: es un juego aparte, y su botón va en la barra de arriba,
 * al lado de "Deadlock" (`Nav.tsx`), pedido de ZoTaD para liberar la barra de pestañas.
 */
/**
 * El Armador (`/deadlock/builder`) dejó de ser pestaña el 2026-11-15: la pestaña es Builds (la biblioteca), y el editor
 * se abre desde ahí. La dirección sigue igual, con sus links compartidos (`?b=…&g=…&a=…`).
 */
export const DEADLOCK_PAGES: DeadlockSection[] = [...DEADLOCK_SECTIONS, "comebacks", "street-brawl", "dle", "builder"];
/** En el orden en que se dibujan las pestañas de PoE2. */
export const POE2_SECTIONS: Poe2Section[] = ["economy", "encyclopedia", "patches", "tree", "regex"];
/**
 * Qué pestañas de Deadlock tienen página de detalle **enumerable**. "meta" son
 * héroes, "items" son ítems; rangos y parches no tienen una unidad que abrir.
 *
 * `player` y `match` también llevan detalle en la URL, pero no están acá a
 * propósito: sus detalles son cuentas y partidas, o sea infinitos y ajenos. El
 * sitemap recorre esta lista, y listar partidas sería prometerle a Google
 * páginas que no existen hasta que alguien las busca.
 */
export const DL_DETAIL_SECTIONS: DeadlockSection[] = ["meta", "heroes", "items"];
/**
 * Las que llevan algo después del nombre de la sección, para parsear la URL.
 *
 * `patches` lleva la fecha de una edición de Vestigo News
 * (`/deadlock/patches/2026-09-16`). No está en `DL_DETAIL_SECTIONS` porque las
 * ediciones salen del índice de noticias, no de los slugs de héroes e ítems.
 */
const DL_WITH_DETAIL: DeadlockSection[] = [...DL_DETAIL_SECTIONS, "patches", "dle", "player", "match", "builds", "ladder", "questions"];

export const DEFAULT_LANG: Lang = "en";
const DEFAULT_DL_SECTION: DeadlockSection = "meta";
/**
 * La tier list de Deadlock vive en `/deadlock/tier-list` desde el 2026-09-30 (antes, `/deadlock` a secas). Pedido de
 * ZoTaD: quien busca "deadlock tier list" no veía esas palabras en el enlace. En los dos idiomas igual: en español
 * también se busca "tier list". La dirección vieja manda con 301 (`_redirects`) y la app la sigue entendiendo.
 */
export const DL_TIER_LIST = "tier-list";
const DEFAULT_P2_SECTION: Poe2Section = "economy";

/** Terraria (2026-10-12). Diseño: docs/superpowers/specs/2026-10-12-terraria-etapa-1-design.md. */
export type TerrariaTab = "items" | "crafting" | "bosses" | "npcs" | "fishing" | "classes" | "patches";
export type TerrariaSection = "home" | TerrariaTab;
export const TERRARIA_SEGMENT = "terraria";
export const TERRARIA_SECTIONS: TerrariaTab[] = ["items", "crafting", "bosses", "npcs", "fishing", "classes", "patches"];
/** Las pestañas con fichas: su tercer segmento es el slug de una. El árbol de crafteo lleva su objeto en el `#hash`. */
export const TERRARIA_DETAIL_SECTIONS: TerrariaTab[] = ["items", "patches"];
/** Las pestañas que ya tienen página: las demás se anuncian apagadas y su dirección muestra la portada. */
export const TERRARIA_PUBLISHED: TerrariaTab[] = ["items", "crafting", "bosses", "npcs", "fishing", "classes", "patches"];
export const TERRARIA_SECTION_ES: Record<TerrariaTab, string> = { items: "objetos", crafting: "crafteo", bosses: "jefes", npcs: "npc", fishing: "pesca", classes: "clases", patches: "parches" };
const TERRARIA_SECTION_BY_ES = new Map(Object.entries(TERRARIA_SECTION_ES).map(([tab, es]) => [es, tab as TerrariaTab]));

/** Los slugs en español de las fichas de Terraria. */
const terrariaSlugsEs = new LocalSlugs<TerrariaTab>();

export function registerTerrariaSlugs(slugs: Partial<Record<TerrariaTab, Record<string, string>>>): void {
  terrariaSlugsEs.register(slugs);
}

/** Stardew Valley (2026-10-22). Diseño: docs/superpowers/specs/2026-10-22-stardew-design.md. */
export type StardewTab = "items" | "villagers" | "bundles" | "crops" | "fishing" | "recipes" | "calendar" | "mines" | "save" | "predict" | "farm" | "museum" | "quests" | "island" | "planner";
export type StardewSection = "home" | StardewTab;
/** El nombre completo: `/stardew` a secas es la carpeta de los sprites y retratos (`public/stardew/`). */
export const STARDEW_SEGMENT = "stardew-valley";
export const STARDEW_SECTIONS: StardewTab[] = ["items", "villagers", "bundles", "crops", "fishing", "recipes", "calendar", "mines", "save", "predict", "farm", "museum", "quests", "island", "planner"];
/**
 * Las pestañas con fichas: su tercer segmento es el slug de una (en Minas y combate, la de un monstruo). El Centro
 * Comunitario, Cultivos, Pesca, Recetas, el Calendario y el Lector de partida son una sola página.
 */
export const STARDEW_DETAIL_SECTIONS: StardewTab[] = ["items", "villagers", "mines"];
/**
 * Las pestañas que ya tienen página: las demás se anuncian apagadas y su dirección muestra la portada. Las tres van
 * acá desde el armazón (tarea 4) para que las direcciones queden fijas; la barra las apaga mientras no tengan su
 * línea en `TABS` de `Stardew.tsx`.
 */
export const STARDEW_PUBLISHED: StardewTab[] = ["items", "villagers", "bundles", "crops", "fishing", "recipes", "calendar", "mines", "save", "predict", "farm", "museum", "island", "quests", "planner"];
export const STARDEW_SECTION_ES: Record<StardewTab, string> = { items: "objetos", villagers: "aldeanos", bundles: "centro-comunitario", crops: "cultivos", fishing: "pesca", recipes: "recetas", calendar: "calendario", mines: "minas", save: "partida", predict: "predictor", farm: "granja", museum: "museo", quests: "misiones", island: "isla-jengibre", planner: "planificador" };
/** El segmento en inglés cuando no es el nombre de la pestaña (el Predictor es `predictor` en los dos idiomas). */
const STARDEW_SECTION_EN: Partial<Record<StardewTab, string>> = { predict: "predictor" };
const STARDEW_SECTION_BY_ES = new Map(Object.entries(STARDEW_SECTION_ES).map(([tab, es]) => [es, tab as StardewTab]));

/** Los slugs en español de las fichas de Stardew Valley (objetos, aldeanos y monstruos). */
const stardewSlugsEs = new LocalSlugs<StardewTab>();

export function registerStardewSlugs(slugs: Partial<Record<StardewTab, Record<string, string>>>): void {
  stardewSlugsEs.register(slugs);
}

/**
 * Warframe (2026-10-27). Planes: docs/superpowers/plans/2026-10-27-warframe-etapa-1.md, la etapa 2 (mapa estelar, maestría,
 * Prime Vault y Baro) y la 3 (armador y Rivens: sin fichas, lo elegido va en la query).
 */
export type WfTab = "arsenal" | "relics" | "farming" | "mods" | "star-chart" | "mastery" | "prime-vault" | "baro" | "builder" | "rivens";
export type WfSection = "home" | WfTab;
export const WF_SEGMENT = "warframe";
export const WF_SECTIONS: WfTab[] = ["arsenal", "relics", "farming", "mods", "star-chart", "mastery", "prime-vault", "baro", "builder", "rivens"];
/** Las pestañas con fichas: su tercer segmento es el slug de una. Maestría, Prime Vault, Baro, el armador y Rivens no tienen. */
export const WF_DETAIL_SECTIONS: WfTab[] = ["arsenal", "relics", "farming", "mods", "star-chart"];
/** Las pestañas con dirección fija; la barra apaga las que todavía no tienen su línea en `TABS` de `Warframe.tsx`. */
export const WF_PUBLISHED: WfTab[] = ["arsenal", "relics", "farming", "mods", "star-chart", "mastery", "prime-vault", "baro", "builder", "rivens"];
export const WF_SECTION_ES: Record<WfTab, string> = {
  arsenal: "arsenal",
  relics: "reliquias",
  farming: "donde-farmear",
  mods: "mods",
  "star-chart": "mapa-estelar",
  mastery: "maestria",
  "prime-vault": "prime-vault",
  baro: "baro",
  builder: "armador",
  rivens: "rivens",
};
const WF_SECTION_BY_ES = new Map(Object.entries(WF_SECTION_ES).map(([tab, es]) => [es, tab as WfTab]));

/** Los slugs en español de las fichas de Warframe (arsenal, reliquias, recursos y mods). */
const wfSlugsEs = new LocalSlugs<WfTab>();

export function registerWfSlugs(slugs: Partial<Record<WfTab, Record<string, string>>>): void {
  wfSlugsEs.register(slugs);
}

/**
 * Counter-Strike 2 (2026-11-03). Plan: docs/superpowers/plans/2026-11-03-cs2-etapa-1.md. Los nombres de skins, cajas y
 * colecciones van en inglés en los dos idiomas, así que el slug es el mismo: sólo se traduce el segmento de la pestaña.
 */
/** Las pestañas con fichas (su tercer segmento es el slug de una) y las herramientas sin fichas (etapa 2: Trade-up). */
export type Cs2DataTab = "skins" | "cases" | "collections";
export type Cs2Tab = Cs2DataTab | "trade-up" | "inventory" | "market" | "patches" | "esports" | "teams" | "players" | "crosshairs";
export type Cs2Section = "home" | Cs2Tab;
export const CS2_SEGMENT = "cs2";
export const CS2_SECTIONS: Cs2Tab[] = ["skins", "cases", "collections", "trade-up", "inventory", "market", "patches", "esports", "teams", "players", "crosshairs"];
export const CS2_DETAIL_SECTIONS: Cs2DataTab[] = ["skins", "cases", "collections"];
export const CS2_SECTION_ES: Record<Cs2Tab, string> = { skins: "skins", cases: "cajas", collections: "colecciones", "trade-up": "trade-up", inventory: "inventario", market: "mercado", patches: "parches", esports: "torneos", teams: "equipos", players: "jugadores", crosshairs: "miras" };
const CS2_SECTION_BY_ES = new Map(Object.entries(CS2_SECTION_ES).map(([tab, es]) => [es, tab as Cs2Tab]));
const isCs2Tab = (v: string | undefined): v is Cs2Tab => !!v && (CS2_SECTIONS as string[]).includes(v);
/** La pestaña de CS2 de un segmento, escrito en cualquiera de los dos idiomas. */
const cs2Tab = (v: string | undefined): Cs2Tab | undefined => (isCs2Tab(v) ? v : v ? CS2_SECTION_BY_ES.get(v) : undefined);

/**
 * Company of Heroes 3 (2026-11-04). Diseño: docs/superpowers/specs/2026-11-04-coh3-design.md. Las fichas usan el id
 * interno del juego (`riflemen_us`), igual en los dos idiomas: sólo se traduce el segmento de la pestaña. Jugador y
 * partida llevan el número de Relic y no se prerenderizan.
 */
export type Coh3DataTab = "units" | "weapons" | "battlegroups" | "maps";
export type Coh3Tab = Coh3DataTab | "penetration" | "dps" | "patches" | "leaderboards" | "players" | "matches" | "stats" | "tier-list" | "challenges" | "final-stand" | "ranks" | "achievements" | "commanders" | "bulletins" | "doctrines";
export type Coh3Section = "home" | Coh3Tab;
export const COH3_SEGMENT = "coh3";
export const COH3_SECTIONS: Coh3Tab[] = ["units", "weapons", "battlegroups", "penetration", "dps", "leaderboards", "stats", "tier-list", "patches", "maps", "challenges", "final-stand", "ranks", "achievements", "players", "matches"];
/** Las pestañas cuya dirección puede llevar una ficha (`/coh3/units/riflemen_us`). */
export const COH3_DETAIL_SECTIONS: Coh3Tab[] = ["units", "weapons", "battlegroups", "maps", "patches", "players", "matches", "commanders", "doctrines"];
export const COH3_SECTION_ES: Record<Coh3Tab, string> = {
  units: "unidades", weapons: "armas", battlegroups: "battlegroups", maps: "mapas", penetration: "penetracion", dps: "dps",
  patches: "parches", leaderboards: "ranking", players: "jugadores", matches: "partidas", stats: "estadisticas",
  "tier-list": "tier-list", challenges: "desafios", "final-stand": "final-stand", ranks: "rangos", achievements: "logros",
  commanders: "comandantes", bulletins: "boletines", doctrines: "doctrinas",
};
const COH3_SECTION_BY_ES = new Map(Object.entries(COH3_SECTION_ES).map(([tab, es]) => [es, tab as Coh3Tab]));
/** Todas las pestañas que existen en algún juego (CoH2 suma comandantes y boletines). */
const ALL_COH_TABS: Coh3Tab[] = [...COH3_SECTIONS, "commanders", "bulletins", "doctrines"];
const isCoh3Tab = (v: string | undefined): v is Coh3Tab => !!v && (ALL_COH_TABS as string[]).includes(v);
/** La pestaña de CoH3 de un segmento, escrito en cualquiera de los dos idiomas. */
const coh3Tab = (v: string | undefined): Coh3Tab | undefined => (isCoh3Tab(v) ? v : v ? COH3_SECTION_BY_ES.get(v) : undefined);

/**
 * Los tres Company of Heroes (2026-11-06): la sección es una sola (`view: "coh3"`) y `cohGame` dice cuál. CoH3 queda en
 * `/coh3` sin cambiar ninguna dirección; CoH2 y CoH1 van en `/coh2` y `/coh1` con los mismos segmentos. Diseño:
 * docs/superpowers/specs/2026-11-06-coh-unificado-design.md.
 */
export type CohGame = "coh3" | "coh2" | "coh1";
const COH_SEGMENTS: CohGame[] = ["coh3", "coh2", "coh1"];
/** Las pestañas con página de CoH1 y CoH2. CoH1 no tiene logros de Steam; su enciclopedia llega en la etapa 3. */
const COH_LIVE_TABS: Coh3Tab[] = ["leaderboards", "ranks", "stats", "tier-list", "achievements", "players", "matches"];
const COH2_TABS: Coh3Tab[] = [...COH_LIVE_TABS, "units", "weapons", "commanders", "bulletins", "penetration", "dps", "maps"];
const COH1_TABS: Coh3Tab[] = [...COH_LIVE_TABS.filter((t) => t !== "achievements"), "units", "weapons", "doctrines", "penetration", "dps", "maps"];
export const cohTabs = (g: CohGame | undefined): Coh3Tab[] => (!g || g === "coh3" ? COH3_SECTIONS : g === "coh1" ? COH1_TABS : COH2_TABS);
/** Las pestañas que hacen de lo mismo en cada juego: battlegroups (CoH3), comandantes (CoH2), doctrinas (CoH1). */
const EQUIVALENTES: Coh3Tab[] = ["battlegroups", "commanders", "doctrines"];
/**
 * Cambiar de juego: la misma pestaña si el otro juego la tiene; si no, su portada. Nunca la ficha (un jugador o una
 * unidad de un juego no existe en el otro).
 */
export function switchGame(route: Route, to: CohGame): Route {
  const sec = route.c3Section ?? "home";
  const tabs = cohTabs(to);
  const equivalente = EQUIVALENTES.includes(sec as Coh3Tab) ? EQUIVALENTES.find((x) => tabs.includes(x)) : undefined;
  const destino = sec === "home" ? "home" : tabs.includes(sec) ? sec : equivalente ?? "home";
  return { ...route, view: "coh3", cohGame: to === "coh3" ? undefined : to, c3Section: destino, detail: undefined };
}

/**
 * Age of Empires II: DE (2026-11-20). Diseño: docs/superpowers/specs/2026-11-20-aoe2-design.md. Las fichas usan el
 * slug en inglés (`franks`, `arabia`), igual en los dos idiomas. Jugador y partida llevan el número de la API y no se
 * prerenderizan; la partida suma `?p=<jugador>` (la API sólo la encuentra dentro del historial de alguien).
 */
export type Aoe2Tab = "leaderboards" | "players" | "matches" | "civilizations" | "matchups" | "maps" | "units" | "technologies" | "tech-tree" | "calculator" | "patches" | "achievements" | "build-orders";
export type Aoe2Section = "home" | Aoe2Tab;
export const AOE2_SEGMENT = "aoe2";
export const AOE2_SECTIONS: Aoe2Tab[] = ["leaderboards", "civilizations", "matchups", "maps", "players", "matches", "units", "technologies", "tech-tree", "calculator", "patches", "achievements", "build-orders"];
/** Las pestañas cuya dirección puede llevar una ficha (`/aoe2/civilizations/franks`). */
export const AOE2_DETAIL_SECTIONS: Aoe2Tab[] = ["players", "matches", "civilizations", "maps", "units", "technologies", "tech-tree", "patches", "build-orders"];
export const AOE2_SECTION_ES: Record<Aoe2Tab, string> = {
  leaderboards: "ranking", players: "jugadores", matches: "partidas", civilizations: "civilizaciones", matchups: "matchups", maps: "mapas",
  units: "unidades", technologies: "tecnologias", "tech-tree": "arbol", calculator: "calculadora",
  patches: "parches", achievements: "logros", "build-orders": "build-orders",
};
const AOE2_SECTION_BY_ES = new Map(Object.entries(AOE2_SECTION_ES).map(([tab, es]) => [es, tab as Aoe2Tab]));
const isAoe2Tab = (v: string | undefined): v is Aoe2Tab => !!v && (AOE2_SECTIONS as string[]).includes(v);
/** La pestaña de AoE2 de un segmento, escrito en cualquiera de los dos idiomas. */
const aoe2Tab = (v: string | undefined): Aoe2Tab | undefined => (isAoe2Tab(v) ? v : v ? AOE2_SECTION_BY_ES.get(v) : undefined);

export interface Route {
  lang: Lang;
  view: View;
  /** Qué pestaña de Deadlock. Se conserva fuera de /deadlock, así volver a Deadlock cae donde se dejó. */
  dlSection: DeadlockSection;
  /** Qué pestaña de PoE2. Opcional: fuera de /poe2 no hace falta, y sin ella es Economía. */
  p2Section?: Poe2Section;
  /** Qué pestaña de Valheim. Sin ella es la portada de la sección. */
  vhSection?: ValheimSection;
  /** Qué pestaña de Diablo II. Sin ella es la portada de la sección. */
  d2Section?: D2rSection;
  /** Qué pestaña de Project Zomboid. Sin ella es la portada de la sección. */
  pzSection?: PzSection;
  /** Qué pestaña de Rust. Sin ella es la portada de la sección. */
  rsSection?: RustSection;
  /** Qué pestaña de Terraria. Sin ella es la portada de la sección. */
  trSection?: TerrariaSection;
  /** Qué pestaña de Stardew Valley. Sin ella es la portada de la sección. */
  sdSection?: StardewSection;
  /** Qué pestaña de Warframe. Sin ella es la portada de la sección. */
  wfSection?: WfSection;
  /** Qué pestaña de CS2. Sin ella es la portada de la sección. */
  c2Section?: Cs2Section;
  /** Qué pestaña de Company of Heroes 3. Sin ella es la portada de la sección. */
  c3Section?: Coh3Section;
  /** Qué pestaña de Age of Empires II. Sin ella es la portada de la sección. */
  a2Section?: Aoe2Section;
  /** Cuál Company of Heroes (sin valor, CoH3). */
  cohGame?: CohGame;
  /** El slug de lo que se abre (un héroe, un ítem, una ficha, una edición), si la URL apunta a uno. */
  detail?: string;
}

const isLang = (v: string): v is Lang => (LANGS as string[]).includes(v);
const isDlSection = (v: string): v is DeadlockSection => (DEADLOCK_ROUTES as string[]).includes(v);
const isP2Section = (v: string): v is Poe2Section => (POE2_SECTIONS as string[]).includes(v);
/**
 * Las vistas que el sitio sirve. TFT salió del sitio el 2026-09-15 y del repo el
 * 2026-09-25: una `/tft/...` vieja cae en la portada (y en Netlify ni llega,
 * porque `netlify.toml` la redirige con 301 antes).
 */
const isView = (v: string): v is View => ["home", "deadlock", "poe2", "valheim", "d2r", "privacy", "terms"].includes(v);
const isVhTab = (v: string | undefined): v is ValheimTab => !!v && (VALHEIM_TABS as string[]).includes(v);
const isD2Tab = (v: string | undefined): v is D2rTab => !!v && (D2R_SECTIONS as string[]).includes(v);
/**
 * La pestaña de Diablo II de un segmento, escrito en cualquiera de los dos idiomas: `/es/d2r/runewords` (las
 * direcciones del 29/9, antes de traducirlas) sigue abriendo la pestaña, y la app corrige la barra a la de su idioma.
 */
const d2Tab = (v: string | undefined): D2rTab | undefined => (isD2Tab(v) ? v : v ? D2R_SECTION_BY_ES.get(v) : undefined);

const isPzTab = (v: string | undefined): v is PzTab => !!v && (PZ_SECTIONS as string[]).includes(v);
/** La pestaña de Project Zomboid de un segmento, escrito en cualquiera de los dos idiomas. */
const pzTab = (v: string | undefined): PzTab | undefined => (isPzTab(v) ? v : v ? PZ_SECTION_BY_ES.get(v) : undefined);

const isRustTab = (v: string | undefined): v is RustTab => !!v && (RUST_SECTIONS as string[]).includes(v);
/** La pestaña de Rust de un segmento, escrito en cualquiera de los dos idiomas. */
const rustTab = (v: string | undefined): RustTab | undefined => (isRustTab(v) ? v : v ? RUST_SECTION_BY_ES.get(v) : undefined);

const isTerrariaTab = (v: string | undefined): v is TerrariaTab => !!v && (TERRARIA_SECTIONS as string[]).includes(v);
/** La pestaña de Terraria de un segmento, escrito en cualquiera de los dos idiomas. */
const terrariaTab = (v: string | undefined): TerrariaTab | undefined =>
  isTerrariaTab(v) ? v : v ? TERRARIA_SECTION_BY_ES.get(v) : undefined;

const isStardewTab = (v: string | undefined): v is StardewTab => !!v && (STARDEW_SECTIONS as string[]).includes(v);
const isWfTab = (v: string | undefined): v is WfTab => !!v && (WF_SECTIONS as string[]).includes(v);
/** La pestaña de Warframe de un segmento, escrito en cualquiera de los dos idiomas. */
const wfTab = (v: string | undefined): WfTab | undefined => (isWfTab(v) ? v : v ? WF_SECTION_BY_ES.get(v) : undefined);

/** La pestaña de Stardew Valley de un segmento, escrito en cualquiera de los dos idiomas. */
const stardewTab = (v: string | undefined): StardewTab | undefined =>
  isStardewTab(v) ? v : v ? STARDEW_SECTION_BY_ES.get(v) : undefined;

/**
 * A name as it appears in a URL: lowercase, ASCII, hyphen-separated.
 *
 * Always built from the English name even when the page renders in Spanish, so
 * switching language never changes the address of a thing — one page, one URL,
 * and no split ranking between two spellings of the same unit.
 *
 * Salvo Diablo II desde el 2026-09-30, que en español lleva el nombre español
 * (ver `D2R_SECTION_ES`).
 *
 * Tiene dos copias en Python, `slugify` de `games/zomboid/tools/extract.py` y de
 * `games/rust/tools/extract.py`, que arman los ids de las fichas de Project
 * Zomboid y de Rust: si cambia una, cambian las otras.
 */
export function slugify(name: string): string {
  return (
    name
      // NFD splits "ó" into "o" + a combining accent; dropping everything
      // outside ASCII then removes the accent and leaves the letter, so "Gólem"
      // and "Golem" cannot become two different pages.
      .normalize("NFD")
      .replace(/[^\x00-\x7F]/g, "")
      .toLowerCase()
      // Apostrophes and dots vanish rather than turn into hyphens:
      // "Guinsoo's Rageblade" reads better as guinsoos-rageblade.
      .replace(/['.]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  );
}

/**
 * Read a pathname. Anything unrecognised falls back to the English home rather
 * than 404ing: a mistyped URL should still show the site.
 */
export function parseRoute(pathname: string): Route {
  const parts = pathname.split("/").filter(Boolean);

  const lang = parts[0] && isLang(parts[0]) ? parts[0] : DEFAULT_LANG;
  // Only drop the first segment when it really was a language, so an address
  // typed without one (/deadlock) still works.
  const rest = parts[0] && isLang(parts[0]) ? parts.slice(1) : parts;

  const base = { lang, dlSection: DEFAULT_DL_SECTION };
  const head = rest[0];

  // Project Zomboid va con el nombre completo (`/project-zomboid`). `/zomboid` a secas no entra: es la carpeta de los
  // íconos y del mapa, y Netlify lo manda con 301 a la dirección de verdad.
  if (head === PZ_SEGMENT) {
    const tab = pzTab(rest[1]);
    // Una pestaña que todavía no existe (o que no se conoce) muestra la portada, y así la dirección, el título y el
    // canonical dicen lo mismo que la pantalla.
    if (!tab || !PZ_PUBLISHED.includes(tab)) return { ...base, view: "zomboid", pzSection: "home" };
    const slug = PZ_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    // El slug se traduce en los dos idiomas: el español de una ficha nunca coincide con el inglés de otra (lo cuida el
    // armado de los slugs), así que `/en/…/objetos/palanca` abre la palanca en vez de una ficha rota. Uno que no se
    // conoce se deja como vino.
    const detail = slug ? pzSlugsEs.toId(tab, slug) : undefined;
    return { ...base, view: "zomboid", pzSection: tab, detail };
  }

  if (head === RUST_SEGMENT) {
    const tab = rustTab(rest[1]);
    // Como Zomboid: una pestaña sin publicar (o que no se conoce) muestra la portada, y la dirección, el título y el
    // canonical dicen lo mismo que la pantalla.
    if (!tab || !RUST_PUBLISHED.includes(tab)) return { ...base, view: "rust", rsSection: "home" };
    const slug = RUST_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    // El slug se traduce en los dos idiomas (el extractor cuida que el español de uno no sea el inglés de otro).
    const detail = slug ? rustSlugsEs.toId(tab, slug) : undefined;
    return { ...base, view: "rust", rsSection: tab, detail };
  }

  if (head === TERRARIA_SEGMENT) {
    const tab = terrariaTab(rest[1]);
    // Como Rust: una pestaña sin publicar (o que no se conoce) muestra la portada.
    if (!tab || !TERRARIA_PUBLISHED.includes(tab)) return { ...base, view: "terraria", trSection: "home" };
    const slug = TERRARIA_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    const detail = slug ? terrariaSlugsEs.toId(tab, slug) : undefined;
    return { ...base, view: "terraria", trSection: tab, detail };
  }

  if (head === STARDEW_SEGMENT) {
    const tab = stardewTab(rest[1]);
    // Como Terraria: una pestaña sin publicar (o que no se conoce) muestra la portada.
    if (!tab || !STARDEW_PUBLISHED.includes(tab)) return { ...base, view: "stardew", sdSection: "home" };
    const slug = STARDEW_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    const detail = slug ? stardewSlugsEs.toId(tab, slug) : undefined;
    return { ...base, view: "stardew", sdSection: tab, detail };
  }

  if (head === WF_SEGMENT) {
    const tab = wfTab(rest[1]);
    if (!tab || !WF_PUBLISHED.includes(tab)) return { ...base, view: "warframe", wfSection: "home" };
    const slug = WF_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    const detail = slug ? wfSlugsEs.toId(tab, slug) : undefined;
    return { ...base, view: "warframe", wfSection: tab, detail };
  }

  if (head && (COH_SEGMENTS as string[]).includes(head)) {
    const g = head as CohGame;
    const juego = g === "coh3" ? {} : { cohGame: g };
    const tab = coh3Tab(rest[1]);
    if (!tab || !cohTabs(g).includes(tab)) return { ...base, view: "coh3", ...juego, c3Section: "home" };
    const ficha = COH3_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    return { ...base, view: "coh3", ...juego, c3Section: tab, detail: ficha };
  }

  if (head === AOE2_SEGMENT) {
    const tab = aoe2Tab(rest[1]);
    if (!tab) return { ...base, view: "aoe2", a2Section: "home" };
    const ficha = AOE2_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    return { ...base, view: "aoe2", a2Section: tab, detail: ficha };
  }

  if (head === CS2_SEGMENT) {
    const tab = cs2Tab(rest[1]);
    if (!tab) return { ...base, view: "cs2", c2Section: "home" };
    // Las fichas y, en Parches (etapa 5), cada edición por su slug.
    // Las fichas y, con detalle propio: cada edición de Parches (etapa 5) y cada torneo, equipo y jugador (etapa 6b).
    const ficha = ((CS2_DETAIL_SECTIONS as string[]).includes(tab) || tab === "patches" || tab === "esports" || tab === "teams" || tab === "players") && rest[2] ? rest[2] : undefined;
    return { ...base, view: "cs2", c2Section: tab, detail: ficha };
  }

  if (!head || !isView(head)) return { ...base, view: "home" };

  // Deadlock lleva sus propias pestañas, y una que no se reconoce cae en el
  // meta en vez de dar una página en blanco.
  if (head === "deadlock") {
    const maybeSection = rest[1];
    if (maybeSection === DL_TIER_LIST) return { ...base, view: "deadlock", dlSection: DEFAULT_DL_SECTION, detail: rest[2] || undefined };
    // "meta" (héroes) es la sección por defecto y no lleva su nombre en la
    // URL, así que el segmento después de "deadlock" puede ser el nombre de
    // otra pestaña (items/ranks/patches) O el slug de un héroe. Si no es una
    // pestaña conocida, es un héroe.
    if (maybeSection && isDlSection(maybeSection)) {
      const dlSection = maybeSection;
      // El perfil y la partida llevan además su pestaña: /player/123/achievements,
      // /match/456/lanes. Builds lleva el héroe y la build: /builds/abrams/748747.
      // Héroes, los récords de uno: /heroes/records/abrams (2026-11-18), y los
      // dúos de línea de uno: /heroes/duos/abrams (2026-11-25).
      const detail =
        (dlSection === "player" ||
          dlSection === "match" ||
          dlSection === "builds" ||
          (dlSection === "heroes" && (rest[2] === "records" || rest[2] === "duos"))) &&
        rest[2] &&
        rest[3]
          ? `${rest[2]}/${rest[3]}`
          : DL_WITH_DETAIL.includes(dlSection) && rest[2]
            ? rest[2]
            : undefined;
      return { ...base, view: "deadlock", dlSection, detail };
    }
    return { ...base, view: "deadlock", dlSection: DEFAULT_DL_SECTION, detail: maybeSection || undefined };
  }

  // Economía es la de por defecto y se queda con `/poe2` a secas.
  if (head === "poe2") {
    const p2Section = rest[1] && isP2Section(rest[1]) ? rest[1] : DEFAULT_P2_SECTION;
    // El detalle depende de la pestaña: en Economía es la liga
    // (`/poe2/economy/hc-forbidden-rites`), en la Enciclopedia la categoría y la
    // ficha (`/poe2/encyclopedia/gems/untether`, por eso puede llevar una barra)
    // y en Parches la edición (`/poe2/patches/0-5-5c`). El árbol no tiene: la
    // build va en `?b=`, que no es parte de la ruta.
    const depth = p2Section === "encyclopedia" ? 2 : 1;
    const detail = p2Section !== "tree" && p2Section !== "regex" && rest[1] === p2Section && rest[2] ? rest.slice(2, 2 + depth).join("/") : undefined;
    return { ...base, view: "poe2", p2Section, detail };
  }

  if (head === "valheim") {
    if (rest[1] === "patches") return { ...base, view: "valheim", vhSection: "patches", detail: rest[2] || undefined };
    if (rest[1] === "map") return { ...base, view: "valheim", vhSection: "map" };
    if (rest[1] === "planner") return { ...base, view: "valheim", vhSection: "planner", detail: rest[2] === "route" ? "route" : undefined };
    if (rest[1] === "calculators") {
      const tool = (CALC_TOOLS as readonly string[]).includes(rest[2] ?? "") && rest[2] !== "food" ? rest[2] : undefined;
      return { ...base, view: "valheim", vhSection: "calculators", detail: tool };
    }
    if (rest[1] === "progress") return { ...base, view: "valheim", vhSection: "progress" };
    if (!isVhTab(rest[1])) return { ...base, view: "valheim", vhSection: "home" };
    return { ...base, view: "valheim", vhSection: rest[1], detail: rest[2] || undefined };
  }

  if (head === "d2r") {
    const tab = d2Tab(rest[1]);
    if (!tab) return { ...base, view: "d2r", d2Section: "home" };
    const slug = D2R_DETAIL_SECTIONS.includes(tab) && rest[2] ? rest[2] : undefined;
    // El slug se traduce en los dos idiomas (ver Project Zomboid, arriba): uno que no se conoce se deja como vino.
    const detail = slug ? d2rSlugsEs.toId(tab, slug) : slug;
    return { ...base, view: "d2r", d2Section: tab, detail };
  }

  return { ...base, view: head };
}

/** Build the pathname for a route. The inverse of parseRoute. */
export function routePath(route: Route): string {
  const { lang, view, dlSection, detail } = route;
  if (view === "home") return `/${lang}`;
  // La tier list es `/deadlock/tier-list` (ver `DL_TIER_LIST`). La build de cada
  // héroe se queda en `/deadlock/<héroe>`, que es la dirección ya indexada.
  if (view === "deadlock") {
    if (dlSection === DEFAULT_DL_SECTION) {
      return detail ? `/${lang}/deadlock/${detail}` : `/${lang}/deadlock/${DL_TIER_LIST}`;
    }
    const dlPath = `/${lang}/deadlock/${dlSection}`;
    return DL_WITH_DETAIL.includes(dlSection) && detail ? `${dlPath}/${detail}` : dlPath;
  }
  if (view === "poe2") {
    const p2 = route.p2Section ?? DEFAULT_P2_SECTION;
    if (detail) return `/${lang}/poe2/${p2}/${detail}`;
    return p2 === DEFAULT_P2_SECTION ? `/${lang}/poe2` : `/${lang}/poe2/${p2}`;
  }
  if (view === "valheim") {
    const sec = route.vhSection ?? "home";
    if (sec === "home") return `/${lang}/valheim`;
    return detail ? `/${lang}/valheim/${sec}/${detail}` : `/${lang}/valheim/${sec}`;
  }
  if (view === "d2r") {
    const sec = route.d2Section ?? "home";
    if (sec === "home") return `/${lang}/d2r`;
    if (lang !== "es") return detail ? `/${lang}/d2r/${sec}/${detail}` : `/${lang}/d2r/${sec}`;
    const path = `/es/d2r/${D2R_SECTION_ES[sec]}`;
    return detail ? `${path}/${d2rSlugsEs.toEs(sec, detail)}` : path;
  }
  if (view === "zomboid") {
    const sec = route.pzSection ?? "home";
    const root = `/${lang}/${PZ_SEGMENT}`;
    if (sec === "home") return root;
    if (lang !== "es") return detail ? `${root}/${sec}/${detail}` : `${root}/${sec}`;
    const path = `${root}/${PZ_SECTION_ES[sec]}`;
    return detail ? `${path}/${pzSlugsEs.toEs(sec, detail)}` : path;
  }
  if (view === "terraria") {
    const sec = route.trSection ?? "home";
    const root = `/${lang}/${TERRARIA_SEGMENT}`;
    if (sec === "home") return root;
    if (lang !== "es") return detail ? `${root}/${sec}/${detail}` : `${root}/${sec}`;
    const path = `${root}/${TERRARIA_SECTION_ES[sec]}`;
    return detail ? `${path}/${terrariaSlugsEs.toEs(sec, detail)}` : path;
  }
  if (view === "warframe") {
    const sec = route.wfSection ?? "home";
    const root = `/${lang}/${WF_SEGMENT}`;
    if (sec === "home") return root;
    const ficha = WF_DETAIL_SECTIONS.includes(sec) ? detail : undefined;
    if (lang !== "es") return ficha ? `${root}/${sec}/${ficha}` : `${root}/${sec}`;
    const path = `${root}/${WF_SECTION_ES[sec]}`;
    return ficha ? `${path}/${wfSlugsEs.toEs(sec, ficha)}` : path;
  }
  if (view === "coh3") {
    const sec = route.c3Section ?? "home";
    const root = `/${lang}/${route.cohGame ?? COH3_SEGMENT}`;
    if (sec === "home") return root;
    const path = `${root}/${lang === "es" ? COH3_SECTION_ES[sec] : sec}`;
    return detail ? `${path}/${detail}` : path;
  }
  if (view === "aoe2") {
    const sec = route.a2Section ?? "home";
    const root = `/${lang}/${AOE2_SEGMENT}`;
    if (sec === "home") return root;
    const path = `${root}/${lang === "es" ? AOE2_SECTION_ES[sec] : sec}`;
    return detail && AOE2_DETAIL_SECTIONS.includes(sec) ? `${path}/${detail}` : path;
  }
  if (view === "cs2") {
    const sec = route.c2Section ?? "home";
    const root = `/${lang}/${CS2_SEGMENT}`;
    if (sec === "home") return root;
    const path = `${root}/${lang === "es" ? CS2_SECTION_ES[sec] : sec}`;
    return detail ? `${path}/${detail}` : path;
  }
  if (view === "stardew") {
    const sec = route.sdSection ?? "home";
    const root = `/${lang}/${STARDEW_SEGMENT}`;
    if (sec === "home") return root;
    const ficha = STARDEW_DETAIL_SECTIONS.includes(sec) ? detail : undefined;
    if (lang !== "es") return ficha ? `${root}/${sec}/${ficha}` : `${root}/${STARDEW_SECTION_EN[sec] ?? sec}`;
    const path = `${root}/${STARDEW_SECTION_ES[sec]}`;
    return ficha ? `${path}/${stardewSlugsEs.toEs(sec, ficha)}` : path;
  }
  if (view === "rust") {
    const sec = route.rsSection ?? "home";
    const root = `/${lang}/${RUST_SEGMENT}`;
    if (sec === "home") return root;
    if (lang !== "es") return detail ? `${root}/${sec}/${detail}` : `${root}/${sec}`;
    const path = `${root}/${RUST_SECTION_ES[sec]}`;
    return detail ? `${path}/${rustSlugsEs.toEs(sec, detail)}` : path;
  }
  return `/${lang}/${view}`;
}

/** The same page in the other language, for the hreflang links. */
export const routeInLang = (route: Route, lang: Lang): Route => ({ ...route, lang });

/**
 * La dirección que se escribe en la barra al navegar de `from` a `to` (2026-09-29).
 *
 * Es `routePath(to)`, salvo cuando `to` es **la misma página en otro idioma** (el selector EN / ES): ahí viajan también
 * la query y el hash de la dirección actual. Las pestañas guardan su estado en la query (el ítem de la calculadora de
 * drops, el equipo del planificador, el Grial que se mira) y no se remontan al cambiar de idioma: el estado seguía en
 * pantalla pero la dirección lo perdía, y "Copiar enlace" o recargar lo dejaban afuera. Cualquier otra navegación
 * empieza limpia, como siempre.
 *
 * Pura y con la ubicación por argumento (`at`), para probarla sin navegador.
 */
export function navigationPath(from: Route, to: Route, at: { search: string; hash: string }): string {
  const path = routePath(to);
  const samePage = to.lang !== from.lang && routePath({ ...to, lang: from.lang }) === routePath(from);
  return samePage ? path + at.search + at.hash : path;
}

export const SITE_ORIGIN = "https://vestigo.gg";

export const routeUrl = (route: Route): string => SITE_ORIGIN + routePath(route);
