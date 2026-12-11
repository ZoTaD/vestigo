/**
 * Cuánto pesa cada página (2026-10-06): pedidos, imágenes, nodos del DOM y memoria al cargar en frío.
 *
 *   npx vite preview --port 4173 &
 *   node scripts/perf.mjs [http://localhost:4173] [--only zomboid] [--json salida.json] [--budget]
 *
 * Cada página se abre en un contexto nuevo (sin caché) y se mide cuando la red queda quieta. Es el antes y el después
 * del plan de optimización (`docs/plans/2026-10-06-optimizacion-sitio.md`) y la base del presupuesto de CI.
 *
 * Con `--budget` sale con error si una página pasa el presupuesto de `CLAUDE.md` (`BUDGET` abajo). No corre en CI: los
 * minutos de GitHub Actions están contados (ver `.github/workflows/tests.yml`); se corre antes de publicar un juego o una
 * pestaña nueva.
 *
 * Usa el Playwright que haya: el del proyecto si está, si no el global. `PW_CHROMIUM` apunta a un Chromium propio.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  try {
    return require("playwright");
  } catch {
    return require(`${execSync("npm root -g").toString().trim()}/playwright`);
  }
}
const { chromium } = loadPlaywright();

export const PAGES = [
  "/en",
  "/en/deadlock",
  "/en/deadlock/heroes",
  "/en/deadlock/items",
  "/en/deadlock/patches",
  "/en/deadlock/map",
  "/en/deadlock/draft",
  "/en/deadlock/ladder",
  // Ranking (2026-11-17): el de un héroe, estadísticas y ¿Entro?
  "/en/deadlock/ladder/abrams",
  "/en/deadlock/ladder/stats",
  "/en/deadlock/ladder/check",
  "/en/deadlock/live",
  // Preguntas con datos, rangos por temporada y el perfil con las tarjetas nuevas (2026-12-11).
  "/en/deadlock/questions",
  "/en/deadlock/questions/which-heroes-win-long-games",
  "/es/deadlock/questions/how-many-games-to-master-a-hero",
  "/en/deadlock/ranks",
  "/en/deadlock/player/1871021649/heroes",
  "/en/deadlock/match/151956648/damage",
  // Recap 2026 (2026-12-10): la historia a pantalla completa sobre el perfil, con una cuenta real
  // de ~350 partidas en el año. Pide a deadlock-api, así que mide también lo que la API tarde.
  "/es/deadlock/player/107253473/recap",
  // Récords (2026-11-18): el mundo y un héroe.
  "/en/deadlock/heroes/records",
  // Dúos de línea (2026-11-25): todos y los de un héroe.
  "/en/deadlock/heroes/duos",
  "/es/deadlock/heroes/duos/graves",
  "/es/deadlock/heroes/records/abrams",
  "/en/deadlock/dle",
  "/en/deadlock/dle/ranking",
  "/en/deadlock/heroes/infernus",
  // Builds (2026-11-15): la portada, la biblioteca de un héroe, una ficha y el Editor (vacío y con una build).
  "/en/deadlock/builds",
  "/en/deadlock/builds/abrams",
  "/en/deadlock/builds/abrams/697756",
  "/en/deadlock/builder",
  "/es/deadlock/builder?b=6.mooubd.d8ayd5.13tj3yn.1lqlbms.1e2xkjv.koefiz.13zcvf5.15w8ect.rhp3m2.wcghbv.if5ene.1jit4ls&g=12x4.lg0lm5.mooubd.koefiz.1e2xkjv.d8ayd5.13zcvf5.wcghbv.13tj3yn_Core%20L-R_~12x4.rhp3m2.15w8ect_Lane_&a=3214122224433311",
  "/en/deadlock/graves",
  // Repetición de una partida (2026-11-20): pide la metadata a la API y dibuja el mapa en canvas.
  "/en/deadlock/match/138041748/replay",
  "/en/poe2/economy",
  "/en/poe2/encyclopedia",
  "/en/valheim",
  "/en/valheim/foods",
  "/en/valheim/weapons",
  "/en/valheim/materials",
  "/en/valheim/calculators",
  "/en/valheim/calculators/combat",
  "/en/valheim/calculators/comfort",
  "/en/valheim/calculators/skills",
  "/en/valheim/progress",
  "/en/d2r",
  "/en/d2r/runewords",
  "/en/d2r/uniques",
  "/en/d2r/sets",
  "/en/d2r/bases",
  "/en/project-zomboid",
  "/en/project-zomboid/map",
  "/en/project-zomboid/items",
  "/en/project-zomboid/recipes",
  "/en/project-zomboid/crafting",
  "/en/project-zomboid/traits",
  "/en/project-zomboid/patches",
  "/en/rust",
  "/en/rust/items",
  // La ficha más pesada: los fragmentos de metal se usan en 303 objetos.
  "/en/rust/items/metal-fragments",
  "/en/rust/raid",
  "/es/rust/objetos",
  // Granjas (2026-10-09): la portada de la granja (94 compostables), una planta y la calculadora.
  "/en/rust/farming",
  "/en/rust/farming/hemp",
  "/en/rust/farming/genetics",
  "/es/rust/granjas/genetica",
  // Parches (2026-10-09): la lista (41 portadas) y la edición más larga traducida.
  "/en/rust/patches",
  "/es/rust/parches/livestock",
  // Monumentos (2026-10-09): la lista con la red de Power Trip y la ficha con la tienda más larga (Bandit Camp, 46).
  "/en/rust/monuments",
  "/en/rust/monuments/bandit-camp",
  "/es/rust/monumentos/complejo-de-apartamentos",
  // Lo que aparece en cada monumento (2026-10-09): la que más cajas tiene y la de los científicos nuevos.
  "/en/rust/monuments/launch-site",
  "/es/rust/monumentos/plataforma-petrolifera",
  // Servidor (2026-10-09): 1.384 convars de a tandas.
  "/en/rust/server",
  // Electricidad (2026-10-09): el editor (en frío abre la torreta solar) y el circuito listo más grande.
  "/en/rust/electricity",
  "/es/rust/electricidad",
  "/en/rust/electricity/battery-backup",
  // Agua e industrial (2026-10-09): un circuito de cada uno.
  "/en/rust/electricity/farm-irrigation",
  "/es/rust/electricidad/horno-automatico",
  // Terraria (2026-10-12): la portada, la lista (6.166 objetos de a tandas), la ficha más pesada (la madera se usa
  // en cientos de recetas), una en español y el árbol.
  "/en/terraria",
  "/en/terraria/items",
  "/en/terraria/items/wood",
  "/es/terraria/objetos/espada-terra",
  "/en/terraria/crafting",
  "/en/terraria/bosses",
  "/es/terraria/npc",
  "/en/terraria/fishing",
  "/en/terraria/classes",
  "/en/terraria/items/recall-potion",
  "/en/terraria/patches",
  // La versión más larga: 1.4, con 1.476 puntos.
  "/en/terraria/patches/1-4",
  // Stardew Valley (2026-10-22): la portada, la lista (888 objetos de a tandas), una ficha en cada idioma, los
  // aldeanos y una ficha, el Centro Comunitario, Cultivos, Pesca, Recetas y el Calendario en los dos idiomas.
  "/en/stardew-valley",
  "/en/stardew-valley/items",
  "/en/stardew-valley/items/melon",
  "/es/stardew-valley/objetos/pastel-rosa",
  "/en/stardew-valley/villagers",
  "/es/stardew-valley/aldeanos/abigail",
  "/en/stardew-valley/bundles",
  "/es/stardew-valley/centro-comunitario",
  "/en/stardew-valley/crops",
  "/es/stardew-valley/cultivos",
  "/en/stardew-valley/fishing",
  "/es/stardew-valley/pesca",
  "/en/stardew-valley/recipes",
  "/es/stardew-valley/recetas",
  // La vista más pesada de Recetas: todas las máquinas con sus tablas (en dev daba ~2.525 nodos).
  "/en/stardew-valley/recipes?view=machines",
  "/en/stardew-valley/calendar",
  "/es/stardew-valley/calendario",
  "/en/stardew-valley/mines",
  "/es/stardew-valley/minas",
  "/en/stardew-valley/mines/green-slime",
  "/es/stardew-valley/minas/baba-verde",
  // Las vistas más pesadas de Minas y combate: la grilla de monstruos (en dev, 1.988 nodos y 147 imágenes) y las armas.
  "/en/stardew-valley/mines?v=monsters",
  "/en/stardew-valley/mines?v=weapons",
  // El Lector de partida sin partida (lo que se abre en frío): la caja para elegir el archivo.
  "/en/stardew-valley/save",
  "/es/stardew-valley/partida",
  // La Granja: Animales (lo que se abre en frío) y la vista de Edificios, la de los dibujos grandes.
  "/en/stardew-valley/farm",
  "/es/stardew-valley/granja",
  "/es/stardew-valley/granja?v=buildings",
  // El Museo: la Colección (95 casilleros, lo que se abre en frío) y los Premios, con los dibujos de los muebles.
  "/en/stardew-valley/museum",
  "/es/stardew-valley/museo",
  "/es/stardew-valley/museo?v=rewards",
  "/en/stardew-valley/museum?v=books",
  // La Isla Jengibre: las 130 nueces por zona (lo que se abre en frío) y la Habitación de las Nueces, con sus dibujos.
  "/en/stardew-valley/island",
  "/es/stardew-valley/isla-jengibre",
  "/en/stardew-valley/island?v=walnut-room",
  // Las Misiones: los Pedidos especiales (lo que se abre en frío) y las Misiones de la historia, la vista más larga.
  "/en/stardew-valley/quests",
  "/es/stardew-valley/misiones",
  "/es/stardew-valley/misiones?v=story",
  // El Predictor: sin entrada (el formulario) y con una semilla en la dirección (todas las cajas calculadas).
  "/en/stardew-valley/predictor",
  "/es/stardew-valley/predictor",
  "/en/stardew-valley/predictor?seed=452435081&day=p2-10-2",
  // El Planificador de granja vacío (lo que se abre en frío): el mapa de la granja estándar y la barra de cultivos.
  "/en/stardew-valley/planner",
  "/es/stardew-valley/planificador",
  // Warframe (2026-10-27): la portada en los dos idiomas, cada lista (819 piezas del Arsenal, 1.750 mods), una ficha de
  // cada pestaña y una en español abierta en frío.
  "/en/warframe",
  "/es/warframe",
  "/en/warframe/arsenal",
  "/en/warframe/arsenal/excalibur",
  "/es/warframe/reliquias/lith-a1",
  "/en/warframe/farming/neural-sensors",
  "/es/warframe/mods",
  "/en/warframe/mods/serration",
  // El Mapa estelar (etapa 2): el dibujo con los 269 nodos en la tabla, un planeta elegido y una ficha en español en frío.
  "/en/warframe/star-chart",
  "/es/warframe/mapa-estelar?planet=sedna",
  "/es/warframe/mapa-estelar/hidron",
  // La Maestría (etapa 2): unas 780 filas con ícono, dibujadas de a tandas.
  "/en/warframe/mastery",
  "/es/warframe/maestria",
  // Prime Vault (176 casilleros de a tandas) y Baro (bloque en vivo después de montar y el historial).
  "/en/warframe/prime-vault",
  "/es/warframe/prime-vault",
  "/en/warframe/baro",
  "/es/warframe/baro",
  // El armador (etapa 3): sin objeto, un Warframe en español y el Braton con una build de 6 mods en la dirección.
  "/en/warframe/builder",
  "/es/warframe/armador?i=excalibur",
  "/en/warframe/builder?i=braton&m=0.serration.10,1.split-chamber.5,2.point-strike.5,3.vital-sense.5,4.hellfire.5,5.infected-clip.5&p=0.madurai,1.madurai&o=1",
  // Rivens (etapa 3): sin arma y el Braton en español (590 armas en el buscador, tabla de 38 stats).
  "/en/warframe/rivens",
  "/es/warframe/rivens?w=braton",
  // CS2 (2026-11-03): la portada, la lista de Skins (~2.100 filas de a tandas), una skin, las cajas en español con una
  // ficha en frío y una colección.
  "/en/cs2",
  "/es/cs2",
  "/en/cs2/skins",
  "/en/cs2/skins/ak-47-inheritance",
  "/es/cs2/cajas",
  "/es/cs2/cajas/kilowatt-case",
  "/en/cs2/collections/the-kilowatt-collection",
  // Trade-up (etapa 2): el ejemplo al abrir y un contrato de cuchillo en la dirección.
  "/en/cs2/trade-up",
  "/es/cs2/trade-up?i=ak-47-inheritance~0.15,ak-47-inheritance~0.15,ak-47-inheritance~0.15,ak-47-inheritance~0.15,ak-47-inheritance~0.15",
  // Inventario (etapa 3): sin perfil (sólo el formulario). Con perfil pide a Steam: eso se prueba a mano, no en perf.
  "/en/cs2/inventory",
  "/es/cs2/inventario",
  // Mercado (etapa 4): las tres tablas de 20 filas.
  "/en/cs2/market",
  "/es/cs2/mercado",
  // Miras (2026-11-04): el editor de mira.
  "/en/cs2/crosshairs",
  "/es/cs2/miras",
  // Parches (etapa 5): el más nuevo, el parche más largo y un lanzamiento con imágenes.
  "/en/cs2/patches",
  "/es/cs2/parches/2023-11-17",
  "/en/cs2/patches/rush-hour",
  // Torneos (etapa 6a): la portada con Twitch sin cargar, los partidos y el ranking.
  "/en/cs2/esports",
  "/es/cs2/torneos",
  // Equipos y fichas (etapa 6b): la lista, la ficha más completa, una en inglés, un jugador y un torneo.
  "/es/cs2/equipos",
  "/es/cs2/equipos/mouz",
  "/en/cs2/teams/team-vitality",
  "/en/cs2/players/xertion",
  "/es/cs2/torneos/pgl-2026-masters",
  // Company of Heroes 3 (2026-11-04): la portada, cada pestaña y una ficha de cada tipo.
  "/en/coh3",
  "/es/coh3",
  "/en/coh3/units",
  "/es/coh3/unidades/panzer_iv_ger",
  "/en/coh3/weapons",
  "/en/coh3/weapons/57mm_at_gun_us",
  "/es/coh3/battlegroups",
  "/en/coh3/battlegroups/airborne",
  "/es/coh3/penetracion",
  "/en/coh3/dps",
  "/es/coh3/estadisticas",
  "/en/coh3/tier-list",
  "/es/coh3/parches",
  "/en/coh3/maps",
  "/es/coh3/mapas/langres_2p",
  "/en/coh3/challenges",
  "/es/coh3/final-stand",
  "/es/coh3/rangos",
  "/en/coh3/achievements",
  "/en/coh3/leaderboards",
  "/es/coh3/jugadores",
  "/es/coh2",
  "/en/coh2/leaderboards",
  "/es/coh2/estadisticas",
  "/en/coh2/ranks",
  "/es/coh2/logros",
  "/en/coh1",
  "/es/coh1/ranking",
  "/en/coh1/stats",
  "/es/coh1/rangos",
  "/es/coh2/unidades",
  "/es/coh2/unidades/conscript_squad_mp",
  "/en/coh2/weapons",
  "/es/coh2/comandantes",
  "/en/coh2/commanders/advanced_warfare_tactics",
  "/en/coh2/bulletins",
  "/es/coh2/penetracion",
  "/en/coh2/maps/crossroads",
  "/es/coh1/unidades",
  "/es/coh1/unidades/rifleman_squad",
  "/en/coh1/weapons",
  "/es/coh1/doctrinas",
  "/en/coh1/doctrines/allied_infantry_tree",
  "/es/coh1/penetracion",
  "/en/coh1/dps",
  "/es/coh1/tier-list",
  "/en/coh2/tier-list",
  "/en/coh1/maps",
  // Age of Empires II (2026-11-20).
  "/en/aoe2",
  "/es/aoe2/ranking",
  "/en/aoe2/civilizations",
  "/es/aoe2/civilizaciones/franks",
  "/en/aoe2/matchups",
  "/es/aoe2/mapas",
  "/en/aoe2/maps/arabia",
  "/es/aoe2/jugadores",
  "/en/aoe2/units",
  "/es/aoe2/unidades/knight",
  "/en/aoe2/technologies",
  "/es/aoe2/tecnologias/forging",
  "/en/aoe2/tech-tree/franks",
  "/es/aoe2/calculadora",
  "/en/aoe2/patches/188329",
  "/es/aoe2/logros",
  "/en/aoe2/build-orders/scouts",
];

/** El presupuesto por página al abrir en frío. Es el mismo de `CLAUDE.md`: si se cambia, cambiar los dos. */
export const BUDGET = { requests: 250, images: 200, nodes: 3000 };

const args = process.argv.slice(2);
const budget = args.includes("--budget");
if (budget) args.splice(args.indexOf("--budget"), 1);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const only = flag("--only");
const jsonOut = flag("--json");
const base = (args[0] ?? "http://localhost:4173").replace(/\/$/, "");

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium" });
const rows = [];
for (const path of PAGES.filter((p) => !only || p.includes(only))) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  // Sin el aviso de cookies: no es parte de la página y tapa el primer pantallazo.
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("vestigo.consent", "denied");
    } catch {}
  });
  const page = await ctx.newPage();
  let requests = 0;
  let images = 0;
  let bytes = 0;
  const errors = [];
  page.on("request", (r) => {
    requests++;
    if (r.resourceType() === "image") images++;
  });
  page.on("response", async (r) => {
    const len = Number(r.headers()["content-length"] ?? 0);
    bytes += len;
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  page.on("pageerror", (e) => errors.push(e.message));
  const t0 = Date.now();
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 120_000 }).catch((e) => errors.push(String(e)));
  const ms = Date.now() - t0;
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  const { metrics } = await cdp.send("Performance.getMetrics");
  const m = (k) => metrics.find((x) => x.name === k)?.value ?? 0;
  const dom = await page.evaluate(() => ({ nodes: document.getElementsByTagName("*").length, imgs: document.images.length }));
  const row = { path, ms, requests, images, kb: Math.round(bytes / 1024), nodes: dom.nodes, imgTags: dom.imgs, heapMB: Math.round(m("JSHeapUsedSize") / 1e6), errors: errors.length };
  rows.push(row);
  console.log(
    `${path.padEnd(32)} ${String(ms).padStart(6)}ms req=${String(requests).padStart(4)} img=${String(images).padStart(4)} ` +
      `<img>=${String(dom.imgs).padStart(5)} nodes=${String(dom.nodes).padStart(6)} heap=${row.heapMB}MB${errors.length ? ` errores=${errors.length}` : ""}`,
  );
  for (const e of errors.slice(0, 3)) console.log(`    ${e.slice(0, 160)}`);
  await ctx.close();
}
await browser.close();
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(rows, null, 1));
if (budget) {
  const over = rows.flatMap((r) => [
    ...(r.requests > BUDGET.requests ? [`${r.path}: ${r.requests} pedidos (tope ${BUDGET.requests})`] : []),
    ...(r.images > BUDGET.images ? [`${r.path}: ${r.images} imágenes (tope ${BUDGET.images})`] : []),
    ...(r.nodes > BUDGET.nodes ? [`${r.path}: ${r.nodes} nodos (tope ${BUDGET.nodes})`] : []),
    ...(r.errors ? [`${r.path}: ${r.errors} errores`] : []),
  ]);
  if (over.length) {
    console.error(`\nFuera de presupuesto:\n  ${over.join("\n  ")}`);
    process.exit(1);
  }
  console.log("\nTodas las páginas dentro del presupuesto.");
}
