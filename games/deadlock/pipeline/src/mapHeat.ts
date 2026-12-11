import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import { BANDS, type BandId } from "./bands";
import { SIZE, cellOf, quantize, type KdRow } from "./killMap";

/**
 * Dónde se muere en Deadlock, para la pestaña Mapa (2026-12-09).
 *
 *   npm run build:map-heat
 *
 * El mismo `kill-death-stats` del mapa de calor de cada héroe, pero de todos los
 * héroes juntos, partido por rango (las 4 bandas y "todos") y por tramo de la
 * partida (0–10, 10–20, 20–30 y 30+ minutos): el mapa lo muestra según el
 * minuto que marque el reloj de la pestaña.
 *
 * **Acá los equipos NO se pliegan.** La pestaña Mapa es absoluta (Hidden King
 * abajo, Archmother arriba) y deja elegir equipo. Se guardan las muertes de
 * cada equipo por separado: las kills de uno son las muertes del otro en el
 * mismo lugar, así que con eso alcanza para "dónde muere" y "dónde mata". Las
 * dos capas de un archivo comparten escala, para que se puedan comparar.
 *
 * 5 × 4 = 20 pedidos (~2 MB y ~3 s cada uno), una vez por día; ~20 KB por
 * archivo. Si falla uno, queda su archivo anterior.
 */

const API = "https://api.deadlock-api.com/v1/analytics/kill-death-stats";
const OUT = "../data/map-heat";
const DAYS = 14;
/** Desde qué minuto empieza cada tramo; el último no tiene fin. */
export const SLICES = [0, 10, 20, 30] as const;
export type HeatBand = BandId | "all";

export interface MapHeatFile {
  generatedAt: string;
  band: HeatBand;
  /** Minuto en que empieza el tramo. */
  from: number;
  days: string[];
  size: number;
  /** Muertes del equipo 0 (Hidden King, base abajo) y del 1, un byte por celda en base64. */
  dead0: string;
  dead1: string;
  totals: { dead0: number; dead1: number };
}

/** Las dos grillas sin plegar, en la misma escala. */
export function buildHeat(rows: KdRow[]): { dead0: Uint8Array; dead1: Uint8Array; totals: { dead0: number; dead1: number } } {
  const g = [new Float64Array(SIZE * SIZE), new Float64Array(SIZE * SIZE)];
  const totals = { dead0: 0, dead1: 0 };
  for (const r of rows) {
    if (r.deaths <= 0) continue;
    // Muere el equipo que no mata.
    const team = r.killer_team === 0 ? 1 : 0;
    const c = cellOf(r.position_x, r.position_y, false);
    if (c != null) g[team][c] += r.deaths;
    if (team === 0) totals.dead0 += r.deaths;
    else totals.dead1 += r.deaths;
  }
  // Una sola escala para las dos: se cuantiza la grilla doble y se parte.
  const both = new Float64Array(SIZE * SIZE * 2);
  both.set(g[0]);
  both.set(g[1], SIZE * SIZE);
  const q = quantize(both);
  return { dead0: q.slice(0, SIZE * SIZE), dead1: q.slice(SIZE * SIZE), totals };
}

/** Los badges de una banda, `rango*10 + subnivel`, para filtrar la sala. */
export function badgeFilter(band: HeatBand): string {
  if (band === "all") return "";
  const tiers = BANDS.find((b) => b.id === band)!.tiers;
  return `&min_average_badge=${Math.min(...tiers) * 10}&max_average_badge=${Math.max(...tiers) * 10 + 6}`;
}

async function main() {
  const now = new Date();
  const from = new Date(now.getTime() - DAYS * 86_400_000);
  const dia = (d: Date) => d.toISOString().slice(0, 10);
  mkdirSync(OUT, { recursive: true });
  const bands: HeatBand[] = ["all", ...BANDS.map((b) => b.id)];
  let ok = 0;
  for (const band of bands) {
    for (const [i, min] of SLICES.entries()) {
      const hasta = SLICES[i + 1];
      const q =
        `min_unix_timestamp=${Math.floor(from.getTime() / 1000)}&min_game_time_s=${min * 60}` +
        (hasta ? `&max_game_time_s=${hasta * 60}` : "") +
        badgeFilter(band);
      try {
        const res = await fetch(`${API}?${q}`, { headers: { "User-Agent": "vestigo.gg pipeline" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const h = buildHeat((await res.json()) as KdRow[]);
        if (h.totals.dead0 + h.totals.dead1 < 2000) {
          console.log(`  ${band} ${min}+: ${h.totals.dead0 + h.totals.dead1} muertes, lo salteo`);
          continue;
        }
        const file: MapHeatFile = {
          generatedAt: now.toISOString(),
          band,
          from: min,
          days: [dia(from), dia(now)],
          size: SIZE,
          dead0: Buffer.from(h.dead0).toString("base64"),
          dead1: Buffer.from(h.dead1).toString("base64"),
          totals: h.totals,
        };
        writeFileSync(`${OUT}/${band}.${min}.json`, JSON.stringify(file));
        ok++;
      } catch (e) {
        console.log(`  ${band} ${min}+: ${e instanceof Error ? e.message : e}; queda el archivo anterior`);
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  console.log(`  ${ok} de ${bands.length * SLICES.length} mapas`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
