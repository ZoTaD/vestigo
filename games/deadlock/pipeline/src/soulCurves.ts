import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BANDS, type BandId } from "./bands";

/**
 * Las almas "normales" de cada héroe, minuto a minuto (2026-12-09).
 *
 *   npm run build:soul-curves
 *
 * Para el informe de partida: tu curva de almas contra la de tu héroe en tu
 * rango, y de dónde salieron (tropas, jungla, héroes). Sale de
 * `player-performance-curve` con `resolution=0` (tiempo absoluto, en los mismos
 * segundos que la partida guarda: cada 180 s hasta el 15 y cada 300 después) y
 * `bucket=avg_badge`, que trae todos los badges en un solo pedido por héroe.
 *
 * Los badges se juntan en las bandas con la fórmula de la propia API: con
 * `n = samples`, `avg = Σ n·avg / Σ n` y `std = sqrt(Σ n·(std² + avg²) / Σ n − avg²)`.
 * El badge 0 (sin rango) sólo entra en "all".
 *
 * 44 pedidos (~2,5 MB y ~1 s cada uno), una vez por día; ~4 KB por héroe. Si
 * falla un héroe, queda su archivo anterior.
 */

const API = "https://api.deadlock-api.com/v1/analytics/player-performance-curve";
const OUT = "../data/soul-curves";
/** Muestras mínimas de un punto: con menos, la cola de las partidas largas es ruido. */
export const MIN_SAMPLES = 300;

export interface CurvePoint {
  bucket: number;
  game_time: number;
  samples: number;
  net_worth_avg: number;
  net_worth_std: number;
  gold_lane_creep_avg: number;
  gold_lane_creep_orbs_avg: number;
  gold_neutral_creep_avg: number;
  gold_neutral_creep_orbs_avg: number;
  gold_player_avg: number;
  gold_player_orbs_avg: number;
}

/** `[segundo, muestras, almas promedio, desvío, tropas, jungla, héroes]`, todo redondeado. */
export type CurveRow = [number, number, number, number, number, number, number];
export type CurveBand = BandId | "all";

export interface SoulCurvesFile {
  generatedAt: string;
  heroId: number;
  bands: Partial<Record<CurveBand, CurveRow[]>>;
}

/** Junta los puntos de varios badges en una curva, segundo por segundo. */
export function combine(points: CurvePoint[]): CurveRow[] {
  const porT = new Map<number, CurvePoint[]>();
  for (const p of points) {
    const l = porT.get(p.game_time) ?? [];
    l.push(p);
    porT.set(p.game_time, l);
  }
  const out: CurveRow[] = [];
  for (const t of [...porT.keys()].sort((a, b) => a - b)) {
    const ps = porT.get(t)!;
    const n = ps.reduce((a, p) => a + p.samples, 0);
    if (n < MIN_SAMPLES) continue;
    const avg = (f: (p: CurvePoint) => number) => ps.reduce((a, p) => a + p.samples * f(p), 0) / n;
    const nw = avg((p) => p.net_worth_avg);
    const sq = avg((p) => p.net_worth_std ** 2 + p.net_worth_avg ** 2);
    const std = Math.sqrt(Math.max(0, sq - nw * nw));
    out.push([
      t,
      n,
      Math.round(nw),
      Math.round(std),
      Math.round(avg((p) => p.gold_lane_creep_avg + p.gold_lane_creep_orbs_avg)),
      Math.round(avg((p) => p.gold_neutral_creep_avg + p.gold_neutral_creep_orbs_avg)),
      Math.round(avg((p) => p.gold_player_avg + p.gold_player_orbs_avg)),
    ]);
  }
  return out;
}

/** Las curvas de un héroe: todos los rangos y cada banda. */
export function heroCurves(points: CurvePoint[]): SoulCurvesFile["bands"] {
  const bands: SoulCurvesFile["bands"] = { all: combine(points) };
  for (const b of BANDS) {
    const tiers = new Set(b.tiers);
    const rows = combine(points.filter((p) => p.bucket > 0 && tiers.has(Math.floor(p.bucket / 10))));
    if (rows.length >= 5) bands[b.id] = rows;
  }
  return bands;
}

async function main() {
  const catalog = JSON.parse(readFileSync("../data/catalog.json", "utf8")) as { heroes: Record<string, unknown> };
  const heroIds = Object.keys(catalog.heroes).map(Number);
  const now = new Date();
  mkdirSync(OUT, { recursive: true });
  let ok = 0;
  for (const id of heroIds) {
    try {
      const res = await fetch(`${API}?hero_ids=${id}&bucket=avg_badge&resolution=0`, { headers: { "User-Agent": "vestigo.gg pipeline" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const bands = heroCurves((await res.json()) as CurvePoint[]);
      if ((bands.all?.length ?? 0) < 5) {
        console.log(`  héroe ${id}: poca muestra, lo salteo`);
        continue;
      }
      const file: SoulCurvesFile = { generatedAt: now.toISOString(), heroId: id, bands };
      writeFileSync(`${OUT}/${id}.json`, JSON.stringify(file));
      ok++;
    } catch (e) {
      console.log(`  héroe ${id}: ${e instanceof Error ? e.message : e}; queda el archivo anterior`);
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  console.log(`  ${ok} de ${heroIds.length} héroes con curva de almas`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
