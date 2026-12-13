import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { badgeRange } from "./abilities";
import { BANDS } from "./bands";

/**
 * La curva de poder de cada héroe (2026-12-13): % de victoria según cuánto dura
 * la partida, por rango.
 *
 *   npm run build:hero-moments
 *
 * Sale de `analytics/hero-stats` con `min_duration_s`/`max_duration_s`: un pedido
 * trae a todos los héroes, así que son `DURATIONS.length` pedidos por banda.
 * La ventana es la de la tier list de cada banda (desde el parche), igual que
 * los cruces de línea.
 *
 * En cada tramo el promedio de todos los héroes es 50 % (cada partida tiene un
 * ganador por lado), así que el % crudo ya se compara solo: un héroe que gana el
 * 56 % en las de más de 40 minutos rinde más que el resto en ese tramo.
 *
 * Publica `hero-moments.json`, ~20 KB.
 */

const API = "https://api.deadlock-api.com/v1/analytics";
const OUT = "../data/hero-moments.json";

/** Los tramos de duración, en segundos: `[desde, hasta)`. El último no tiene techo. */
export const DURATIONS: [number, number | null][] = [
  [0, 1200],
  [1200, 1500],
  [1500, 1800],
  [1800, 2100],
  [2100, 2400],
  [2400, 2700],
  [2700, null],
];

interface Row {
  hero_id: number;
  wins: number;
  losses: number;
  matches: number;
}

/** Por héroe, `[partidas, victorias]` en cada tramo de `DURATIONS`. */
export type Curve = [number, number][];

export interface HeroMomentsFile {
  generatedAt: string;
  durations: [number, number | null][];
  bands: Record<string, { from: string; to: string; heroes: Record<string, Curve> }>;
}

/** Junta las filas de cada tramo en una curva por héroe (tramos sin datos quedan en 0). */
export function curves(perBucket: Row[][]): Record<string, Curve> {
  const out: Record<string, Curve> = {};
  perBucket.forEach((rows, i) => {
    for (const r of rows) {
      const c = (out[r.hero_id] ??= perBucket.map(() => [0, 0] as [number, number]));
      c[i] = [r.matches, r.wins];
    }
  });
  return out;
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

async function main() {
  const t0 = Date.now();
  const unix = (d: string) => Math.floor(Date.parse(d) / 1000);
  const prev: HeroMomentsFile | null = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
  const out: HeroMomentsFile = { generatedAt: new Date().toISOString(), durations: DURATIONS, bands: {} };

  for (const band of BANDS) {
    const tierList = `../data/heroes.${band.id}.json`;
    if (!existsSync(tierList)) continue;
    const tl = JSON.parse(readFileSync(tierList, "utf8")) as { from?: string; to?: string };
    if (!tl.from || !tl.to) continue;
    const { min: lo, max: hi } = badgeRange(band.tiers);
    try {
      const perBucket: Row[][] = [];
      for (const [a, b] of DURATIONS) {
        const q = new URLSearchParams({
          game_mode: "normal",
          min_unix_timestamp: String(unix(tl.from)),
          max_unix_timestamp: String(unix(tl.to)),
          min_average_badge: String(lo),
          max_average_badge: String(hi),
          min_duration_s: String(a),
          // La API toma el máximo como inclusivo: un segundo menos para que los tramos no se pisen.
          ...(b === null ? {} : { max_duration_s: String(b - 1) }),
        });
        perBucket.push(await traer<Row[]>(`hero-stats?${q}`));
        await new Promise((r) => setTimeout(r, 250));
      }
      out.bands[band.id] = { from: tl.from, to: tl.to, heroes: curves(perBucket) };
      console.log(`  ${band.id}: ${Object.keys(out.bands[band.id].heroes).length} héroes`);
    } catch (e) {
      // Si una banda falla, queda la anterior.
      console.warn(`  ${band.id}: ${(e as Error).message}`);
      if (prev?.bands[band.id]) out.bands[band.id] = prev.bands[band.id];
    }
  }
  if (!Object.keys(out.bands).length) throw new Error("ninguna banda");
  writeFileSync(OUT, JSON.stringify(out));
  console.log(`curva de poder: ${Object.keys(out.bands).length} bandas (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
