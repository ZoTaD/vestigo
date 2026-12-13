import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { badgeRange } from "./abilities";
import { BANDS, type BandId } from "./bands";

/**
 * Los cruces de línea héroe contra héroe (2026-12-13).
 *
 *   npm run build:lane-matchups
 *
 * Publica `lane-matchups/<héroe>.json`: para cada rival de línea, cuántas
 * partidas, cuántas ganó, y cómo estaba la línea al minuto 15 (almas, kills y
 * muertes contra el dúo rival), más los compañeros que mejor y peor rinden en
 * ese cruce. Es lo que alimenta las páginas `/deadlock/heroes/lane/<x>-vs-<y>`.
 *
 * Sale de `analytics/lane-matchup-stats`, que mide **dúo contra dúo** (los dos
 * de cada línea) leyendo cada partida al segundo `sample_time_s`. Acá se pide un
 * héroe por vez (`hero_ids=X`, el dúo aliado tiene que tenerlo) agrupado por los
 * dos dúos, y se marginaliza: X contra Y es la suma de todas las filas donde Y
 * está en el dúo rival, sea quien sea el compañero de cada uno.
 *
 * La ventaja de almas al minuto 10 ya la publica `hero-insights` (`lane`); esto
 * suma el minuto 15, kills y muertes de la línea y el compañero.
 *
 * La ventana es la de la tier list de cada banda (desde el parche), igual que
 * `hero-insights`, para que la página no mezcle dos ventanas sin decirlo.
 */

const API = "https://api.deadlock-api.com/v1/analytics";
const OUT_DIR = "../data/lane-matchups";
/** Cuándo se lee la línea, en segundos. 900 es lo que la API recomienda (ver su doc). */
export const SAMPLE_S = 900;
/** Debajo de esto una fila dúo contra dúo no se pide. */
const MIN_ROW = 1;
/** Debajo de esto un cruce no se publica: un 60 % sobre 40 partidas es ruido. */
export const MIN_PAIR = 80;
/** Debajo de esto un compañero no entra a "mejor/peor compañero" de un cruce. */
export const MIN_PARTNER = 40;

interface Row {
  hero_ids: number[];
  enemy_hero_ids: number[];
  wins: number;
  matches_played: number;
  net_worth_diff: number;
  sample_matches: number;
  stats?: Record<string, { value: number; diff: number }>;
}

/**
 * Un cruce: `[rival, partidas, victorias, almas15, kills15, muertes15, compañeros]`.
 *
 * Almas, kills y muertes son **la diferencia del dúo** (el tuyo menos el rival)
 * al minuto 15, promediada por partida. Compañeros: `[id, partidas, victorias,
 * almas15]` de los que llegan a `MIN_PARTNER`, ordenados por % de victoria.
 */
export type Matchup = [number, number, number, number, number, number, [number, number, number, number][]];

export interface LaneMatchupFile {
  generatedAt: string;
  hero: number;
  sampleS: number;
  bands: Partial<Record<BandId, { from: string; to: string; vs: Matchup[] }>>;
}

/** Marginaliza las filas dúo contra dúo de un héroe a héroe contra héroe. */
export function marginalize(hero: number, rows: Row[]): Matchup[] {
  type Acc = { n: number; w: number; nwN: number; nw: number; k: number; d: number; partners: Map<number, { n: number; w: number; nw: number; nwN: number }> };
  const por = new Map<number, Acc>();
  for (const r of rows) {
    if (!r.hero_ids.includes(hero)) continue;
    const companero = r.hero_ids.find((h) => h !== hero);
    const s = r.sample_matches || 0;
    for (const y of r.enemy_hero_ids) {
      if (y === hero) continue;
      const a = por.get(y) ?? { n: 0, w: 0, nwN: 0, nw: 0, k: 0, d: 0, partners: new Map() };
      a.n += r.matches_played;
      a.w += r.wins;
      a.nwN += s;
      a.nw += (r.net_worth_diff || 0) * s;
      a.k += (r.stats?.kills?.diff ?? 0) * s;
      a.d += (r.stats?.deaths?.diff ?? 0) * s;
      if (companero !== undefined) {
        const p = a.partners.get(companero) ?? { n: 0, w: 0, nw: 0, nwN: 0 };
        p.n += r.matches_played;
        p.w += r.wins;
        p.nw += (r.net_worth_diff || 0) * s;
        p.nwN += s;
        a.partners.set(companero, p);
      }
      por.set(y, a);
    }
  }
  const out: Matchup[] = [];
  for (const [y, a] of por) {
    if (a.n < MIN_PAIR) continue;
    const partners = [...a.partners]
      .filter(([, p]) => p.n >= MIN_PARTNER)
      .map(([id, p]) => [id, p.n, p.w, p.nwN ? Math.round(p.nw / p.nwN) : 0] as [number, number, number, number])
      .sort((x, z) => z[2] / z[1] - x[2] / x[1] || z[1] - x[1]);
    // Los cuatro mejores y los tres peores: el resto no lo muestra nadie.
    const recorte = partners.length > 7 ? [...partners.slice(0, 4), ...partners.slice(-3)] : partners;
    out.push([
      y,
      a.n,
      a.w,
      a.nwN ? Math.round(a.nw / a.nwN) : 0,
      a.nwN ? Math.round((a.k / a.nwN) * 100) / 100 : 0,
      a.nwN ? Math.round((a.d / a.nwN) * 100) / 100 : 0,
      recorte,
    ]);
  }
  return out.sort((x, z) => z[1] - x[1]);
}

async function traer<T>(path: string, intentos = 4): Promise<T> {
  for (let i = 0; ; i++) {
    const res = await fetch(`${API}/${path}`, { headers: { "user-agent": "vestigo.gg pipeline" } });
    if (res.ok) return (await res.json()) as T;
    if (i + 1 >= intentos || (res.status !== 429 && res.status < 500)) throw new Error(`${path.split("?")[0]} contestó ${res.status}`);
    const espera = Number(res.headers.get("retry-after") ?? 0) * 1000 || 5000 * (i + 1);
    await new Promise((r) => setTimeout(r, espera));
  }
}

interface TierListFile {
  from?: string;
  to?: string;
  heroes?: { heroId: number }[];
}

async function main() {
  const t0 = Date.now();
  const unix = (d: string) => Math.floor(Date.parse(d) / 1000);
  const solo = (process.env.HEROES ?? "").split(",").map(Number).filter(Boolean);
  const porHeroe = new Map<number, LaneMatchupFile>();
  mkdirSync(OUT_DIR, { recursive: true });

  for (const band of BANDS) {
    const tierList = `../data/heroes.${band.id}.json`;
    if (!existsSync(tierList)) {
      console.log(`  ${band.id}: no hay ${tierList}, la salteo`);
      continue;
    }
    const tl = JSON.parse(readFileSync(tierList, "utf8")) as TierListFile;
    if (!tl.from || !tl.to || !tl.heroes?.length) continue;
    const { min: lo, max: hi } = badgeRange(band.tiers);
    const ids = tl.heroes.map((h) => h.heroId).filter((h) => !solo.length || solo.includes(h));
    for (const hero of ids) {
      const q = new URLSearchParams({
        hero_ids: String(hero),
        group_by: "hero_ids,enemy_hero_ids",
        min_unix_timestamp: String(unix(tl.from)),
        max_unix_timestamp: String(unix(tl.to)),
        min_average_badge: String(lo),
        max_average_badge: String(hi),
        sample_time_s: String(SAMPLE_S),
        stats: "kills,deaths",
        min_matches: String(MIN_ROW),
        game_mode: "normal",
      });
      let rows: Row[] = [];
      try {
        rows = await traer<Row[]>(`lane-matchup-stats?${q}`);
      } catch (e) {
        console.warn(`  ${band.id} héroe ${hero}: ${(e as Error).message}`);
        continue;
      }
      const f = porHeroe.get(hero) ?? { generatedAt: new Date().toISOString(), hero, sampleS: SAMPLE_S, bands: {} };
      f.bands[band.id] = { from: tl.from, to: tl.to, vs: marginalize(hero, rows) };
      porHeroe.set(hero, f);
      await new Promise((r) => setTimeout(r, 250));
    }
    console.log(`  ${band.id}: ${ids.length} héroes`);
  }

  for (const [hero, f] of porHeroe) {
    // Con HEROES=… se completa: lo que no se volvió a pedir queda como estaba.
    const path = `${OUT_DIR}/${hero}.json`;
    if (existsSync(path)) {
      const prev = JSON.parse(readFileSync(path, "utf8")) as LaneMatchupFile;
      f.bands = { ...prev.bands, ...f.bands };
    }
    writeFileSync(path, JSON.stringify(f));
  }
  console.log(`cruces de línea: ${porHeroe.size} héroes (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
