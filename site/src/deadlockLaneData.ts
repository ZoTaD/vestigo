import { useEffect, useState } from "react";
import { heroes as heroSlugs } from "./deadlockSlugs";

/**
 * Los cruces de línea héroe contra héroe (2026-12-13): `lane-matchups/<héroe>.json`,
 * que arma `build:lane-matchups` (`games/deadlock/pipeline/src/laneMatchups.ts`).
 *
 * Un archivo por héroe, con carga y caché como el ranking por héroe
 * (`deadlockHeroBoards.ts`): el prerender lo espera (`entry-server.tsx`) y la
 * página sale con los números en el HTML, que es lo que se busca ("abrams vs haze").
 */

export type LaneBand = "phantom-above" | "archon-oracle" | "ritualist-emissary" | "arcanist-below";

/** `[rival, partidas, victorias, almas15, kills15, muertes15, compañeros]`: ver `Matchup` en el pipeline. */
export type RawMatchup = [number, number, number, number, number, number, [number, number, number, number][]];

export interface LaneFile {
  generatedAt: string;
  hero: number;
  sampleS: number;
  bands: Partial<Record<LaneBand, { from: string; to: string; vs: RawMatchup[] }>>;
}

export interface Partner {
  id: number;
  n: number;
  w: number;
  souls: number;
}

export interface Matchup {
  enemy: number;
  n: number;
  w: number;
  /** Almas del dúo menos las del dúo rival al minuto 15, por partida. */
  souls: number;
  kills: number;
  deaths: number;
  partners: Partner[];
}

const FILES = import.meta.glob<{ default: LaneFile }>("../../games/deadlock/data/lane-matchups/*.json");

const cargados = new Map<number, LaneFile | null>();
const pidiendo = new Map<number, Promise<LaneFile | null>>();

export function loadLane(heroId: number): Promise<LaneFile | null> {
  const hit = pidiendo.get(heroId);
  if (hit) return hit;
  const key = Object.keys(FILES).find((k) => k.endsWith(`/lane-matchups/${heroId}.json`));
  const p = (key ? FILES[key]().then((m) => m.default) : Promise.resolve(null))
    .catch(() => null)
    .then((f) => {
      cargados.set(heroId, f);
      return f;
    });
  pidiendo.set(heroId, p);
  return p;
}

/** Los cruces de un héroe: `undefined` mientras carga, `null` si no hay. */
export function useLane(heroId: number | null): LaneFile | null | undefined {
  const [, set] = useState(0);
  useEffect(() => {
    if (heroId === null || cargados.has(heroId)) return;
    let vivo = true;
    loadLane(heroId).then(() => vivo && set((n) => n + 1));
    return () => {
      vivo = false;
    };
  }, [heroId]);
  if (heroId === null) return null;
  return cargados.has(heroId) ? cargados.get(heroId)! : undefined;
}

/**
 * Los cruces de un héroe en las bandas pedidas, sumados.
 *
 * Partidas y victorias se suman; almas, kills y muertes se promedian pesadas por
 * partidas (son promedios por partida en cada banda). Los compañeros, igual.
 */
export function matchupsOf(file: LaneFile, bands: LaneBand[]): Matchup[] {
  const acc = new Map<number, { n: number; w: number; s: number; k: number; d: number; p: Map<number, { n: number; w: number; s: number }> }>();
  for (const b of bands) {
    for (const [y, n, w, s, k, d, ps] of file.bands[b]?.vs ?? []) {
      const a = acc.get(y) ?? { n: 0, w: 0, s: 0, k: 0, d: 0, p: new Map() };
      a.n += n;
      a.w += w;
      a.s += s * n;
      a.k += k * n;
      a.d += d * n;
      for (const [id, pn, pw, psl] of ps) {
        const x = a.p.get(id) ?? { n: 0, w: 0, s: 0 };
        x.n += pn;
        x.w += pw;
        x.s += psl * pn;
        a.p.set(id, x);
      }
      acc.set(y, a);
    }
  }
  return [...acc].map(([enemy, a]) => ({
    enemy,
    n: a.n,
    w: a.w,
    souls: Math.round(a.s / a.n),
    kills: a.k / a.n,
    deaths: a.d / a.n,
    partners: [...a.p]
      .map(([id, x]) => ({ id, n: x.n, w: x.w, souls: Math.round(x.s / x.n) }))
      .sort((p, q) => q.w / q.n - p.w / p.n || q.n - p.n),
  }));
}

/** La ventana de las bandas pedidas: el desde más viejo y el hasta más nuevo. */
export function windowOf(file: LaneFile, bands: LaneBand[]): { from: string; to: string } | null {
  const ws = bands.map((b) => file.bands[b]).filter((x): x is { from: string; to: string; vs: RawMatchup[] } => !!x);
  if (!ws.length) return null;
  return { from: ws.map((w) => w.from).sort()[0], to: ws.map((w) => w.to).sort().at(-1)! };
}

/**
 * Lo que dice la dirección: `lane` (el índice), `lane/<x>` (los cruces de un
 * héroe) o `lane/<x>-vs-<y>` (un cruce). Los slugs pueden tener guiones
 * (`lady-geist`), así que se parte por `-vs-`.
 */
export function laneRouteOf(detail: string | undefined): { x: number | null; y: number | null } | null {
  if (detail !== "lane" && !detail?.startsWith("lane/")) return null;
  const rest = detail === "lane" ? "" : detail.slice("lane/".length);
  if (!rest) return { x: null, y: null };
  const [a, b] = rest.split("-vs-");
  const x = heroSlugs.toId.get(a);
  const y = b ? heroSlugs.toId.get(b) : undefined;
  return { x: x ? Number(x) : null, y: y ? Number(y) : null };
}

export const laneDetail = (x: number, y?: number): string => {
  const sx = heroSlugs.toSlug.get(String(x));
  const sy = y != null ? heroSlugs.toSlug.get(String(y)) : undefined;
  return sy ? `lane/${sx}-vs-${sy}` : `lane/${sx}`;
};
