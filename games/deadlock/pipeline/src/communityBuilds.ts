import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  abilityPath,
  limpiar,
  cleanName,
  isOffensive,
  styleOf,
  toBuild,
  weekPicks,
  wilson,
  type BuildStyle,
  type CatalogItem,
  type CommunityBuild,
  type CurrencyChange,
  type HeroBuildsFile,
  type IndexCard,
  type IndexFile,
  type RawBuild,
  type StatRow,
  type Tag,
  type WeekCard,
  type WeekPicks,
  type WeekStat,
} from "./communityBuildsCore";
import { retryDelay } from "./heroRecords";

export { abilityPath, cleanName, isOffensive, styleOf, toBuild, weekPicks, wilson };
export type { BuildStyle, CatalogItem, CommunityBuild, CurrencyChange, HeroBuildsFile, IndexCard, IndexFile, RawBuild, StatRow, Tag };

/**
 * Las builds del juego que más se juegan, con su % de victoria (2026-11-15).
 *
 *   npm run build:community-builds
 *
 * Para la Biblioteca de builds (`/deadlock/builds`). Plan:
 * `docs/plans/2026-11-15-builds-comunidad-plan.md`.
 *
 * 1. `analytics/hero-build-stats`: partidas, victorias y jugadores de cada
 *    build del juego en los últimos `DAYS` días, todos los héroes en un pedido.
 *    Es la build que cada uno tenía elegida al empezar la partida.
 * 2. Por héroe, las `KEEP` más jugadas (con al menos `MIN_MATCHES`), más las que
 *    elige Vestigo (`vestigo-builds.json`) y las que la gente subió a Vestigo
 *    (`/api/builds/published`), aunque tengan pocas partidas.
 * 3. El detalle de cada una (`/v1/builds`), el nombre de Steam de los autores
 *    (`/v1/players/steam`, 100 por pedido) y las etiquetas del juego en los dos
 *    idiomas (`/v1/assets/build-tags`).
 *
 * Escribe `community-builds/index.json` (lo justo para la portada) y
 * `community-builds/<heroId>.json` (el detalle): una ficha baja sólo su héroe.
 * ~1.800 pedidos de detalle, de a `CONCURRENCY`, una vez por día. Si un héroe
 * falla queda el archivo que había.
 */

const API = "https://api.deadlock-api.com/v1";
const SITE = "https://vestigo.gg";
const DATA_DIR = "../data";
const OUT_DIR = `${DATA_DIR}/community-builds`;
export const DAYS = 30;
/** Cuántas builds se publican por héroe (sin contar las elegidas y las subidas). */
export const KEEP = 40;
/** Menos partidas que esto no entran por popularidad: el % no dice nada. */
export const MIN_MATCHES = 300;
/** Cuántas van al índice por héroe: las que se prerenderizan y la portada. */
export const INDEX_TOP = 10;
const CONCURRENCY = 8;
/** Las builds con id chico son las predeterminadas del juego, sin autor (ver `topPlayers.ts`). */
const MIN_BUILD_ID = 1000;

/**
 * Qué builds entran de un héroe: las forzadas (elegidas y subidas) y después
 * las más jugadas con al menos `MIN_MATCHES`, hasta `KEEP`.
 */
export function pickIds(rows: StatRow[], forced: number[], keep = KEEP, min = MIN_MATCHES): number[] {
  const out = [...new Set(forced)];
  const populares = rows
    .filter((r) => r.hero_build_id >= MIN_BUILD_ID && r.matches >= min)
    .sort((a, b) => b.matches - a.matches || a.hero_build_id - b.hero_build_id);
  for (const r of populares) {
    if (out.length >= keep + forced.length) break;
    if (!out.includes(r.hero_build_id)) out.push(r.hero_build_id);
  }
  return out;
}

/** El orden en que se publican: elegidas, después por partidas. */
export function sortBuilds(builds: CommunityBuild[]): CommunityBuild[] {
  return [...builds].sort((a, b) => Number(!!b.official) - Number(!!a.official) || b.matches - a.matches || b.updated - a.updated);
}

export function indexCard(b: CommunityBuild): IndexCard {
  const c: IndexCard = { id: b.id, name: b.name, authorName: b.authorName, matches: b.matches, wins: b.wins, style: b.style, key: b.key };
  if (b.official) c.official = true;
  if (b.verified) c.verified = true;
  return c;
}

/** Sólo las de la semana que tienen ficha publicada (una borrada o vacía se cae). `undefined` si no queda ninguna. */
export function weekWithBuilds(picks: WeekPicks<WeekStat> | undefined, builds: CommunityBuild[]): WeekPicks<WeekStat> | undefined {
  if (!picks) return undefined;
  const hay = new Set(builds.map((b) => b.id));
  const out: WeekPicks<WeekStat> = {};
  for (const k of ["popular", "best", "rising"] as const) {
    const w = picks[k];
    if (w && hay.has(w.id)) out[k] = w;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Las tarjetas del índice: la de la build, con las partidas y victorias de la semana. */
export function weekCards(week: WeekPicks<WeekStat>, builds: CommunityBuild[]): WeekPicks<WeekCard> {
  const porId = new Map(builds.map((b) => [b.id, b]));
  const out: WeekPicks<WeekCard> = {};
  for (const k of ["popular", "best", "rising"] as const) {
    const w = week[k];
    const b = w && porId.get(w.id);
    if (!w || !b) continue;
    out[k] = { ...indexCard(b), matches: w.matches, wins: w.wins, prevMatches: w.prevMatches, prevWins: w.prevWins, share: w.share, prevShare: w.prevShare };
  }
  return out;
}

/* ── La corrida ────────────────────────────────────────────────────── */

/**
 * Un pedido con reintentos. Las esperas son las de `retryDelay` (respeta el
 * `Retry-After` de la API, hasta 5 min): desde el 10/12 los pasos de antes en
 * la Action gastan el tope de la API, el primer pedido de acá recibía 429 y
 * con 50 s de reintentos se rendía todas las corridas (biblioteca congelada
 * desde el 9/12 sin aviso).
 */
async function traer<T>(path: string, base = API): Promise<T> {
  const que = path.split("?")[0];
  for (let intento = 0; ; intento++) {
    let status = 0;
    let retryAfter: string | null = null;
    try {
      const res = await fetch(`${base}/${path}`, { headers: { "User-Agent": "vestigo.gg pipeline" }, signal: AbortSignal.timeout(60_000) });
      if (res.ok) return (await res.json()) as T;
      status = res.status;
      retryAfter = res.headers.get("retry-after");
    } catch {
      // Corte de red o tiempo agotado: se trata como un 5xx.
    }
    const ms = retryDelay(status, intento, retryAfter);
    if (ms == null) throw new Error(`${que} contestó ${status || "sin respuesta"}`);
    if (status === 429 && que !== "builds") console.log(`  ${que} contestó 429; reintento en ${Math.round(ms / 1000)} s`);
    await espera(ms);
  }
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Corre `fn` sobre la lista de a `n` por vez. */
async function enTandas<T, R>(xs: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(xs.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, xs.length) }, async () => {
      while (i < xs.length) {
        const k = i++;
        out[k] = await fn(xs[k]);
      }
    }),
  );
  return out;
}

interface Forced {
  hero: number;
  id: number;
}

function leerJson<T>(path: string, porDefecto: T): T {
  try {
    return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

async function main() {
  const ahora = new Date();
  const desde = new Date(ahora.getTime() - DAYS * 86_400_000);
  // Redondeado a la hora: la API contesta de su caché sin gastar el límite.
  const desdeUnix = Math.floor(desde.getTime() / 3_600_000) * 3600;

  const catalogo = JSON.parse(readFileSync(`${DATA_DIR}/catalog.json`, "utf8")) as { items: Record<string, CatalogItem & { cost?: number }> };
  const catalog: Record<string, CatalogItem> = {};
  for (const [id, it] of Object.entries(catalogo.items)) if (it.cost && it.slot) catalog[id] = { cost: it.cost, slot: it.slot };
  const heroes = (JSON.parse(readFileSync(`${DATA_DIR}/heroes.json`, "utf8")) as { heroes: { heroId: number }[] }).heroes.map((h) => h.heroId);

  const elegidas = leerJson<{ builds: Forced[] }>(`${DATA_DIR}/vestigo-builds.json`, { builds: [] }).builds;
  let subidas: Forced[] = [];
  try {
    subidas = (await traer<{ builds: { hero: number; id: number }[] }>("api/builds/published", SITE)).builds;
  } catch (e) {
    console.log(`  las subidas a Vestigo no contestaron (${e instanceof Error ? e.message : e}); sigo sin ellas`);
  }
  const oficial = new Set(elegidas.map((b) => b.id));
  const verificada = new Set(subidas.map((b) => b.id));
  const top = leerJson<{ heroes: Record<string, { builds: { id: number }[] }> }>(`${DATA_DIR}/top-players.json`, { heroes: {} });
  const deLosMejores = new Set(Object.values(top.heroes).flatMap((h) => h.builds.map((b) => b.id)));

  // Las etiquetas del juego, en los dos idiomas.
  const [tagsEn, tagsEs] = await Promise.all(
    ["english", "spanish"].map((l) => traer<{ id: number; label: string; icon?: string }[]>(`assets/build-tags?language=${l}`)),
  );
  const tags: Record<string, Tag> = {};
  for (const t of tagsEn) tags[t.id] = { en: t.label, es: tagsEs.find((x) => x.id === t.id)?.label ?? t.label, icon: t.icon ?? "" };
  const tagIds = new Set(Object.keys(tags).map(Number));

  const stats = await traer<StatRow[]>(`analytics/hero-build-stats?min_unix_timestamp=${desdeUnix}&min_matches=100`);
  const porHeroe = new Map<number, StatRow[]>();
  for (const r of stats) {
    const xs = porHeroe.get(r.hero_id) ?? [];
    xs.push(r);
    porHeroe.set(r.hero_id, xs);
  }
  const statDe = new Map(stats.map((r) => [r.hero_build_id, r]));
  console.log(`  ${stats.length} builds con partidas en ${porHeroe.size} héroes`);

  // Las builds de la semana (2026-11-25): estos 7 días contra los 7 de antes, redondeado a la hora como arriba.
  // Si la API no contesta, la biblioteca sale igual, sin la semana.
  const hora = Math.floor(ahora.getTime() / 3_600_000) * 3600;
  const semana = hora - 7 * 86_400;
  const semanaAntes = semana - 7 * 86_400;
  const semanaDe = new Map<number, WeekPicks<WeekStat>>();
  try {
    const [esta, anterior] = await Promise.all([
      traer<StatRow[]>(`analytics/hero-build-stats?min_unix_timestamp=${semana}&min_matches=50`),
      traer<StatRow[]>(`analytics/hero-build-stats?min_unix_timestamp=${semanaAntes}&max_unix_timestamp=${semana}&min_matches=50`),
    ]);
    const agrupar = (rows: StatRow[]) => {
      const m = new Map<number, StatRow[]>();
      for (const r of rows) m.set(r.hero_id, [...(m.get(r.hero_id) ?? []), r]);
      return m;
    };
    const a = agrupar(esta);
    const b = agrupar(anterior);
    for (const [hero, rows] of a) semanaDe.set(hero, weekPicks(rows, b.get(hero) ?? [], MIN_BUILD_ID));
    // Las de la semana usan los números de la semana; los del mes, para la ficha, salen de `stats`.
    for (const r of esta) if (!statDe.has(r.hero_build_id)) statDe.set(r.hero_build_id, r);
    console.log(`  semana: ${esta.length} builds, ${[...semanaDe.values()].filter((p) => p.rising).length} héroes con una en alza`);
  } catch (e) {
    console.log(`  la semana no contestó (${e instanceof Error ? e.message : e}); sigo sin ella`);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const index: IndexFile = { generatedAt: ahora.toISOString(), from: desde.toISOString().slice(0, 10), to: ahora.toISOString().slice(0, 10), matches: 0, heroes: {} };
  if (semanaDe.size > 0) index.week = { from: new Date(semana * 1000).toISOString().slice(0, 10), to: index.to };
  for (const r of stats) index.matches += r.matches;

  const porHeroeOut = new Map<number, CommunityBuild[]>();
  for (const hero of heroes) {
    const forzadas = [
      ...elegidas.filter((b) => b.hero === hero).map((b) => b.id),
      ...subidas.filter((b) => b.hero === hero).map((b) => b.id),
      ...(top.heroes[String(hero)]?.builds ?? []).map((b) => b.id),
      // Las de la semana tienen que tener su ficha, aunque en el mes no lleguen al corte.
      ...Object.values(semanaDe.get(hero) ?? {}).map((w) => w.id),
    ];
    const ids = pickIds(porHeroe.get(hero) ?? [], forzadas);
    const crudas = await enTandas(ids, CONCURRENCY, async (id) => {
      try {
        const [raw] = await traer<RawBuild[]>(`builds?hero_id=${hero}&build_id=${id}&only_latest=true`);
        return raw ?? null;
      } catch {
        return null; // una build borrada no tira al héroe
      }
    });
    const builds = crudas
      .filter((r): r is RawBuild => !!r && r.hero_build.hero_id === hero)
      .map((r) => {
        const b = toBuild(r, statDe.get(r.hero_build.hero_build_id), catalog, tagIds);
        if (oficial.has(b.id)) b.official = true;
        if (verificada.has(b.id)) b.verified = true;
        if (deLosMejores.has(b.id)) b.top = true;
        return b;
      })
      .filter((b) => b.cats.length > 0);
    porHeroeOut.set(hero, builds);
    console.log(`  ${hero}: ${ids.length} pedidas, ${builds.length} publicadas`);
  }

  // Los nombres de Steam, 100 cuentas por pedido.
  const cuentas = [...new Set([...porHeroeOut.values()].flat().map((b) => b.author))];
  const perfiles = new Map<number, { name: string; avatar: string }>();
  for (let i = 0; i < cuentas.length; i += 100) {
    try {
      const q = cuentas.slice(i, i + 100).map((id) => `account_ids=${id}`).join("&");
      const rows = await traer<{ account_id: number; personaname?: string; avatar?: string }[]>(`players/steam?${q}`);
      for (const r of rows) {
        const avatar = /^https:\/\/avatars\.steamstatic\.com\/[\w.]+$/.test(r.avatar ?? "") ? r.avatar! : "";
        // Sin publicidad de otros sitios en el nombre (cuentas que se llaman "deadlocked.gg").
        const nombre = cleanName(limpiar(r.personaname, 60)).slice(0, 40);
        // Un nombre que no se publica queda vacío: el sitio pone "Jugador".
        perfiles.set(r.account_id, { name: isOffensive(nombre) ? "" : nombre, avatar });
      }
    } catch (e) {
      console.log(`  nombres de Steam: ${e instanceof Error ? e.message : e}`);
    }
  }

  for (const hero of heroes) {
    const archivo = `${OUT_DIR}/${hero}.json`;
    const builds = sortBuilds(porHeroeOut.get(hero) ?? []);
    for (const b of builds) {
      const p = perfiles.get(b.author);
      if (p) {
        b.authorName = p.name;
        b.authorAvatar = p.avatar;
      }
    }
    if (builds.length === 0) {
      const anterior = leerJson<HeroBuildsFile | null>(archivo, null);
      if (anterior) {
        index.heroes[hero] = { builds: anterior.builds.length, matches: anterior.builds.reduce((s, b) => s + b.matches, 0), top: anterior.builds.slice(0, INDEX_TOP).map(indexCard) };
        console.log(`  ${hero}: sin builds, queda el anterior`);
      }
      continue;
    }
    const usadas = new Set(builds.flatMap((b) => b.tags));
    const file: HeroBuildsFile = {
      generatedAt: index.generatedAt,
      from: index.from,
      to: index.to,
      heroId: hero,
      tags: Object.fromEntries(Object.entries(tags).filter(([id]) => usadas.has(Number(id)))),
      builds,
    };
    const week = weekWithBuilds(semanaDe.get(hero), builds);
    if (week) file.week = week;
    writeFileSync(archivo, JSON.stringify(file));
    index.heroes[hero] = {
      builds: builds.length,
      matches: (porHeroe.get(hero) ?? []).reduce((s, r) => s + r.matches, 0),
      top: builds.slice(0, INDEX_TOP).map(indexCard),
    };
    if (week) index.heroes[hero].week = weekCards(week, builds);
  }
  if (Object.keys(index.heroes).length === 0) throw new Error("ningún héroe salió");
  writeFileSync(`${OUT_DIR}/index.json`, JSON.stringify(index));
  console.log(`  listo: ${Object.keys(index.heroes).length} héroes`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
