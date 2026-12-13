/**
 * "Mejores de la semana" (2026-12-13): el archivo que arma `build:weekly-best`
 * (`games/deadlock/pipeline/src/weeklyBest.ts`) y las cuentas que se hacen con él.
 *
 * Lo usan la página (`DeadlockWeek.tsx`) y el recuadro del informe de partida;
 * el informe lo baja con `import()` sólo cuando hace falta.
 */

export type WeekBand = "phantom-above" | "archon-oracle" | "ritualist-emissary" | "arcanist-below";

/** Una actuación: ver `Perf` en el pipeline. */
export interface WeekPerf {
  m: number;
  a: number;
  h: number;
  c: number;
  g: number;
  z: [number, number, number];
  q: [number, number, number];
  n: [number, number, number];
  k: [number, number, number];
  t: number;
  d: number;
  w: boolean;
  b: number;
}

export interface WeekFile {
  generatedAt: string;
  readTo: number;
  from: number;
  bands: WeekBand[];
  hist: { min: number; step: number; bins: number };
  top: WeekPerf[][];
  heroes: Record<string, WeekPerf[]>;
  days: Record<string, number[][]>;
  names: Record<string, string>;
}

export const loadWeek = (): Promise<WeekFile> =>
  import("@deadlock/weekly-best.json").then((m) => m.default as unknown as WeekFile);

/** Las letras, de peor a mejor: las mismas de `deadlockAdvice.ts`. */
export const WEEK_LETTERS = ["D", "C", "C+", "B-", "B", "B+", "A-", "A", "A+"];

/** El histograma de la semana de una banda: la suma de los días que entran. */
export function weekHist(f: WeekFile, band: number): number[] {
  const out = new Array(f.hist.bins).fill(0);
  const desde = Math.floor(f.from / 86400) * 86400;
  for (const [dia, filas] of Object.entries(f.days)) {
    if (Number(dia) < desde) continue;
    const fila = filas[band];
    if (!fila) continue;
    for (let i = 0; i < out.length; i++) out[i] += fila[i] ?? 0;
  }
  return out;
}

/** Cuántas actuaciones de la semana hubo en una banda (o en todas, con -1). */
export function weekTotal(f: WeekFile, band = -1): number {
  const bandas = band < 0 ? f.bands.map((_, i) => i) : [band];
  return bandas.reduce((a, b) => a + weekHist(f, b).reduce((x, y) => x + y, 0), 0);
}

/**
 * Dónde cae una nota compuesta en la semana de su banda.
 *
 * `better` es la fracción de actuaciones con nota más baja (0 a 1) y `position`
 * el puesto aproximado: cuántas quedaron por encima, más uno. Dentro de un
 * casillero se reparte parejo, que es lo más que el histograma sabe.
 */
export function weekStanding(f: WeekFile, band: number, c: number): { better: number; position: number; total: number } {
  const h = weekHist(f, band);
  const total = h.reduce((a, b) => a + b, 0);
  if (total === 0) return { better: 0, position: 0, total: 0 };
  const x = (c - f.hist.min) / f.hist.step;
  const bin = Math.max(0, Math.min(h.length - 1, Math.floor(x)));
  const frac = Math.max(0, Math.min(1, x - bin));
  let debajo = 0;
  for (let i = 0; i < bin; i++) debajo += h[i];
  debajo += h[bin] * frac;
  const encima = total - debajo;
  return { better: debajo / total, position: Math.max(1, Math.round(encima)), total };
}

/** El puesto exacto en el top de la banda, si la actuación está ahí. */
export function weekTopPosition(f: WeekFile, band: number, matchId: number, accountId: number): number | null {
  const i = f.top[band]?.findIndex((p) => p.m === matchId && p.a === accountId) ?? -1;
  return i >= 0 ? i + 1 : null;
}

/** La banda de un badge crudo (`rango*10 + subnivel`), como en `bands.ts`. */
export function weekBandOfBadge(badge: number | null | undefined): number {
  if (!badge) return -1;
  const tier = Math.floor(badge / 10);
  if (tier >= 9) return 0;
  if (tier >= 7) return 1;
  if (tier >= 5) return 2;
  if (tier >= 0) return 3;
  return -1;
}
