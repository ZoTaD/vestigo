import type { D2rSection, DeadlockSection, PzSection, Route, RustSection, StardewSection, TerrariaSection, ValheimSection, View, WfSection, Cs2Section, Coh3Section, Aoe2Section } from "./route";

/**
 * El archivo de cada vista, para que `vite.config.ts` encuentre su chunk en el
 * bundle y ponga en el HTML prerenderizado su `<link rel="stylesheet">`, y en
 * `app.js` sus `modulepreload`. Tiene que coincidir con los `import()` de
 * `areas.ts` (lo cuida `test/areas.test.ts`).
 *
 * Archivo aparte porque lo importa `vite.config.ts`: si importara `areas.ts`,
 * esbuild seguiría sus `import()` y metería la app entera en la config.
 */
export const AREA_FILES: Partial<Record<View, string>> = {
  home: "src/Home.tsx",
  deadlock: "src/DeadlockArea.tsx",
  poe2: "src/Poe2Area.tsx",
  valheim: "src/Valheim.tsx",
  d2r: "src/D2r.tsx",
  zomboid: "src/Zomboid.tsx",
  rust: "src/Rust.tsx",
  terraria: "src/Terraria.tsx",
  stardew: "src/Stardew.tsx",
  warframe: "src/Warframe.tsx",
  cs2: "src/Cs2.tsx",
  coh3: "src/Coh3.tsx",
  aoe2: "src/Aoe2.tsx",
  privacy: "src/Privacy.tsx",
  terms: "src/Terms.tsx",
};

/**
 * Las pestañas de Deadlock que viajan en su propio chunk, igual que `TABS` en
 * `DeadlockArea.tsx` (también lo cuida `test/areas.test.ts`). La tier list no
 * está: viene con el área.
 */
export const DEADLOCK_TAB_FILES: Partial<Record<DeadlockSection, string>> = {
  items: "src/DeadlockItems.tsx",
  heroes: "src/DeadlockHeroes.tsx",
  builder: "src/DeadlockBuilderPage.tsx",
  builds: "src/DeadlockBuilds.tsx",
  draft: "src/DeadlockTeamBuilder.tsx",
  patches: "src/DeadlockNews.tsx",
  dle: "src/DeadlockDle.tsx",
  ranks: "src/DeadlockRanks.tsx",
  ladder: "src/DeadlockPlayerLadder.tsx",
  comebacks: "src/DeadlockComebacks.tsx",
  questions: "src/DeadlockQuestions.tsx",
  live: "src/DeadlockLive.tsx",
  map: "src/DeadlockMap.tsx",
  player: "src/DeadlockPlayer.tsx",
  match: "src/DeadlockReport.tsx",
};

/**
 * Las pestañas de Diablo II que viajan en su propio chunk, igual que `TABS` en
 * `D2r.tsx` (2026-09-29). La portada viene con el área.
 */
export const D2R_TAB_FILES: Partial<Record<D2rSection, string>> = {
  runes: "src/d2r/D2rRunes.tsx",
  runewords: "src/d2r/D2rRunewords.tsx",
  uniques: "src/d2r/D2rUniques.tsx",
  sets: "src/d2r/D2rSets.tsx",
  bases: "src/d2r/D2rBases.tsx",
  cube: "src/d2r/D2rCube.tsx",
  classes: "src/d2r/D2rClasses.tsx",
  "terror-zones": "src/d2r/D2rZones.tsx",
  breakpoints: "src/d2r/D2rBreakpoints.tsx",
  drops: "src/d2r/D2rDrops.tsx",
  planner: "src/d2r/D2rPlanner.tsx",
  grail: "src/d2r/D2rGrail.tsx",
  patches: "src/d2r/D2rPatches.tsx",
};

/**
 * Las pestañas de Project Zomboid que viajan en su propio chunk, igual que `TABS`
 * en `Zomboid.tsx` (2026-09-30; lo cuida `test/areas.test.ts`). Cada una suma
 * acá su línea el día que se publica. La portada viene con el área.
 */
export const PZ_TAB_FILES: Partial<Record<PzSection, string>> = {
  map: "src/zomboid/map/ZomboidMap.tsx",
  items: "src/zomboid/items/ZomboidItems.tsx",
  recipes: "src/zomboid/recipes/ZomboidRecipes.tsx",
  crafting: "src/zomboid/crafting/ZomboidCrafting.tsx",
  // Rasgos y profesiones comparten chunk (ver `TABS` en Zomboid.tsx).
  traits: "src/zomboid/traits/ZomboidTraits.tsx",
  professions: "src/zomboid/traits/ZomboidTraits.tsx",
  planner: "src/zomboid/planner/ZomboidPlanner.tsx",
  moodles: "src/zomboid/moodles/ZomboidMoodles.tsx",
  skills: "src/zomboid/skills/ZomboidSkills.tsx",
  server: "src/zomboid/server/ZomboidServer.tsx",
  patches: "src/zomboid/patches/ZomboidPatches.tsx",
};

/** Las secciones de Valheim que viajan en su propio chunk, igual que `TABS` en `Valheim.tsx` (2026-10-30). */
export const VH_TAB_FILES: Partial<Record<ValheimSection, string>> = {
  calculators: "src/valheimCalc/Calculators.tsx",
  progress: "src/valheimProgress/Progress.tsx",
};

/** Las pestañas de Terraria que viajan en su propio chunk, igual que `TABS` en `Terraria.tsx` (2026-10-12). */
export const TERRARIA_TAB_FILES: Partial<Record<TerrariaSection, string>> = {
  items: "src/terraria/items/TerrariaItems.tsx",
  crafting: "src/terraria/crafting/TerrariaCrafting.tsx",
  bosses: "src/terraria/bosses/TerrariaBosses.tsx",
  npcs: "src/terraria/npcs/TerrariaNpcs.tsx",
  fishing: "src/terraria/fishing/TerrariaFishing.tsx",
  classes: "src/terraria/classes/TerrariaClasses.tsx",
  patches: "src/terraria/patches/TerrariaPatches.tsx",
};

/**
 * Las pestañas de Stardew Valley que viajan en su propio chunk, igual que `TABS` en `Stardew.tsx` (2026-10-22; lo cuida
 * `test/areas.test.ts`). Cada una suma acá su línea el día que tiene página. La portada viene con el área.
 */
export const STARDEW_TAB_FILES: Partial<Record<StardewSection, string>> = {
  items: "src/stardew/items/StardewItems.tsx",
  villagers: "src/stardew/villagers/StardewVillagers.tsx",
  bundles: "src/stardew/bundles/StardewBundles.tsx",
  crops: "src/stardew/crops/StardewCrops.tsx",
  fishing: "src/stardew/fishing/StardewFishing.tsx",
  recipes: "src/stardew/recipes/StardewRecipes.tsx",
  calendar: "src/stardew/calendar/StardewCalendar.tsx",
  mines: "src/stardew/mines/StardewMines.tsx",
  save: "src/stardew/save/StardewSave.tsx",
  farm: "src/stardew/farm/StardewFarm.tsx",
  museum: "src/stardew/museum/StardewMuseum.tsx",
  island: "src/stardew/island/StardewIsland.tsx",
  quests: "src/stardew/quests/StardewQuests.tsx",
  predict: "src/stardew/predict/StardewPredict.tsx",
  planner: "src/stardew/planner/StardewPlanner.tsx",
};

/**
 * Las pestañas de Warframe que viajan en su propio chunk, igual que `TABS` en `Warframe.tsx` (2026-10-27; lo cuida
 * `test/areas.test.ts`). Cada una suma acá su línea el día que tiene página. La portada viene con el área.
 */
export const WF_TAB_FILES: Partial<Record<WfSection, string>> = {
  arsenal: "src/warframe/arsenal/WfArsenal.tsx",
  relics: "src/warframe/relics/WfRelics.tsx",
  farming: "src/warframe/farming/WfFarming.tsx",
  mods: "src/warframe/mods/WfMods.tsx",
  "star-chart": "src/warframe/starchart/WfStarChart.tsx",
  mastery: "src/warframe/mastery/WfMastery.tsx",
  "prime-vault": "src/warframe/vault/WfVault.tsx",
  baro: "src/warframe/baro/WfBaro.tsx",
  builder: "src/warframe/builder/WfBuilder.tsx",
  rivens: "src/warframe/rivens/WfRivens.tsx",
};

/**
 * Las pestañas de CS2 que viajan en su propio chunk, igual que `TABS` en `Cs2.tsx` (2026-11-03; lo cuida
 * `test/areas.test.ts`). Cada una suma acá su línea el día que tiene página. La portada viene con el área.
 */
export const CS2_TAB_FILES: Partial<Record<Cs2Section, string>> = {
  skins: "src/cs2/skins/Cs2Skins.tsx",
  cases: "src/cs2/cases/Cs2Cases.tsx",
  collections: "src/cs2/collections/Cs2Collections.tsx",
  "trade-up": "src/cs2/tradeup/Cs2Tradeup.tsx",
  inventory: "src/cs2/inventory/Cs2Inventory.tsx",
  market: "src/cs2/market/Cs2Market.tsx",
  patches: "src/cs2/patches/Cs2Patches.tsx",
  esports: "src/cs2/esports/Cs2Esports.tsx",
  teams: "src/cs2/esports/teams/Cs2Teams.tsx",
  players: "src/cs2/esports/teams/Cs2Players.tsx",
  crosshairs: "src/cs2/crosshairs/Cs2Crosshairs.tsx",
};

/**
 * Las pestañas de Age of Empires II que viajan en su propio chunk, igual que `TABS` en `Aoe2.tsx` (2026-11-20; lo
 * cuida `test/areas.test.ts`). La portada viene con el área.
 */
export const AOE2_TAB_FILES: Partial<Record<Aoe2Section, string>> = {
  leaderboards: "src/aoe2/leaderboards/Aoe2Leaderboards.tsx",
  players: "src/aoe2/players/Aoe2Players.tsx",
  matches: "src/aoe2/matches/Aoe2Matches.tsx",
  civilizations: "src/aoe2/stats/Aoe2Civs.tsx",
  matchups: "src/aoe2/stats/Aoe2Matchups.tsx",
  maps: "src/aoe2/stats/Aoe2Maps.tsx",
  units: "src/aoe2/encyclopedia/Aoe2Units.tsx",
  technologies: "src/aoe2/encyclopedia/Aoe2Techs.tsx",
  "tech-tree": "src/aoe2/encyclopedia/Aoe2TechTree.tsx",
  calculator: "src/aoe2/encyclopedia/Aoe2Calculator.tsx",
  patches: "src/aoe2/extras/Aoe2Patches.tsx",
  achievements: "src/aoe2/extras/Aoe2Achievements.tsx",
  "build-orders": "src/aoe2/extras/Aoe2BuildOrders.tsx",
};

/**
 * Las pestañas de Company of Heroes 3 que viajan en su propio chunk, igual que `TABS` en `Coh3.tsx` (2026-11-04; lo
 * cuida `test/areas.test.ts`). La portada viene con el área.
 */
export const COH3_TAB_FILES: Partial<Record<Coh3Section, string>> = {
  leaderboards: "src/coh3/leaderboards/Coh3Leaderboards.tsx",
  players: "src/coh3/players/Coh3Players.tsx",
  matches: "src/coh3/matches/Coh3Matches.tsx",
  units: "src/coh3/explorer/Coh3Units.tsx",
  weapons: "src/coh3/explorer/Coh3Weapons.tsx",
  battlegroups: "src/coh3/explorer/Coh3Battlegroups.tsx",
  penetration: "src/coh3/combat/Coh3Penetration.tsx",
  dps: "src/coh3/combat/Coh3Dps.tsx",
  stats: "src/coh3/stats/Coh3Stats.tsx",
  "tier-list": "src/coh3/stats/Coh3TierList.tsx",
  patches: "src/coh3/more/Coh3Patches.tsx",
  maps: "src/coh3/more/Coh3Maps.tsx",
  challenges: "src/coh3/more/Coh3Challenges.tsx",
  "final-stand": "src/coh3/more/Coh3FinalStand.tsx",
  ranks: "src/coh3/stats/Coh3Ranks.tsx",
  achievements: "src/coh3/more/Coh3Achievements.tsx",
  commanders: "src/coh3/explorer/CohCommanders.tsx",
  bulletins: "src/coh3/explorer/CohBulletins.tsx",
  doctrines: "src/coh3/explorer/Coh3Battlegroups.tsx",
};

/** Las pestañas de Rust que viajan en su propio chunk, igual que `TABS` en `Rust.tsx` (2026-10-05). */
export const RUST_TAB_FILES: Partial<Record<RustSection, string>> = {
  items: "src/rust/items/RustItems.tsx",
  raid: "src/rust/raid/RustRaid.tsx",
  farming: "src/rust/farming/RustFarming.tsx",
  patches: "src/rust/patches/RustPatches.tsx",
  monuments: "src/rust/monuments/RustMonuments.tsx",
  server: "src/rust/server/RustServer.tsx",
  electricity: "src/rust/electric/RustElectricity.tsx",
};

/**
 * Los servidores que una pestaña consulta apenas abre (2026-09-25): el HTML les
 * abre la conexión (`preconnect`) mientras baja el JS, y la primera consulta
 * no espera el DNS y el TLS. `cors` es para `fetch`; una imagen va sin. (Las
 * banderas ya no: salen del sitio desde el 2026-09-25, ver `flags.ts`.)
 */
export const DEADLOCK_TAB_ORIGINS: Partial<Record<DeadlockSection, { href: string; cors: boolean }[]>> = {
  ladder: [{ href: "https://api.deadlock-api.com", cors: true }],
  player: [{ href: "https://api.deadlock-api.com", cors: true }],
  match: [{ href: "https://api.deadlock-api.com", cors: true }],
};

export const originsFor = (route: Route) => (route.view === "deadlock" ? DEADLOCK_TAB_ORIGINS[route.dlSection] ?? [] : []);

/** Los archivos cuyo JS y CSS necesita una ruta antes del primer render. */
/** Récords (2026-11-18) es una sub-pestaña de Héroes con su propio archivo: `/heroes/records[/<héroe>]`. */
export const isRecordsDetail = (route: Route): boolean =>
  route.view === "deadlock" && route.dlSection === "heroes" && (route.detail === "records" || !!route.detail?.startsWith("records/"));

/** Dúos de línea (2026-11-25), la otra sub-pestaña de Héroes con archivo propio: `/heroes/duos[/<héroe>]`. */
export const isDuosDetail = (route: Route): boolean =>
  route.view === "deadlock" && route.dlSection === "heroes" && (route.detail === "duos" || !!route.detail?.startsWith("duos/"));

export function filesFor(route: Route): string[] {
  const area = AREA_FILES[route.view];
  if (!area) return [];
  const tab =
    route.view === "deadlock"
      ? isRecordsDetail(route)
        ? "src/DeadlockRecords.tsx"
        : isDuosDetail(route)
          ? "src/DeadlockDuos.tsx"
          : DEADLOCK_TAB_FILES[route.dlSection]
      : route.view === "d2r"
        ? D2R_TAB_FILES[route.d2Section ?? "home"]
        : route.view === "zomboid"
          ? PZ_TAB_FILES[route.pzSection ?? "home"]
          : route.view === "rust"
            ? RUST_TAB_FILES[route.rsSection ?? "home"]
            : route.view === "valheim"
              ? VH_TAB_FILES[route.vhSection ?? "home"]
            : route.view === "terraria"
              ? TERRARIA_TAB_FILES[route.trSection ?? "home"]
              : route.view === "stardew"
                ? STARDEW_TAB_FILES[route.sdSection ?? "home"]
                : route.view === "warframe"
                  ? WF_TAB_FILES[route.wfSection ?? "home"]
                  : route.view === "cs2"
                    ? CS2_TAB_FILES[route.c2Section ?? "home"]
                    : route.view === "coh3"
                    ? COH3_TAB_FILES[route.c3Section ?? "home"]
                    : route.view === "aoe2"
                    ? AOE2_TAB_FILES[route.a2Section ?? "home"]
                    : undefined;
  return tab ? [area, tab] : [area];
}
