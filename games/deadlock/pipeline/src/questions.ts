import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";

/**
 * Preguntas con datos (2026-12-11): una página por pregunta concreta, con su
 * gráfico y la tabla de donde sale.
 *
 *   npm run build:questions
 *
 * Todas salen de `analytics/*` de deadlock-api, en clasificatorias de las dos
 * últimas semanas, con pedidos chicos (~1–3 s cada uno, siete en total):
 *
 * - **mastery**: winrate según cuántas partidas tiene el jugador con ese héroe
 *   en toda su historia (`hero_matches_total_buckets`). La curva de aprendizaje.
 * - **long-games**: winrate de cada héroe en partidas cortas, medias y largas.
 * - **high-rank**: winrate de cada héroe por rango (`bucket=avg_badge`).
 * - **by-rank**: cómo es una partida en cada rango (`game-stats`).
 *
 * Si un pedido falla no se escribe nada y queda el archivo anterior.
 */

const API = "https://api.deadlock-api.com/v1/analytics";
const OUT = "../data/questions.json";
const UA = { "User-Agent": "vestigo.gg pipeline" };
const DAYS = 14;

/** Límites inferiores de cada tramo de experiencia (el último queda abierto). */
export const MASTERY_BUCKETS = [1, 10, 25, 50, 100, 250, 500];
/** Corte de las partidas cortas y largas, en segundos. */
export const SHORT_S = 25 * 60;
export const LONG_S = 35 * 60;

type Cell = [wins: number, matches: number];

export interface QuestionsFile {
  generatedAt: string;
  from: string;
  to: string;
  mastery: {
    buckets: number[];
    /** Todos los héroes juntos, por tramo. */
    all: Cell[];
    /** Por héroe, por tramo (mismo orden que `buckets`). */
    heroes: Record<string, Cell[]>;
  };
  longGames: {
    /** Por héroe: [corta, media, larga]. */
    heroes: Record<string, [Cell, Cell, Cell]>;
    all: [Cell, Cell, Cell];
  };
  highRank: {
    /** Por héroe, por rango 1..11 (índice 0 = rango 1). */
    heroes: Record<string, Cell[]>;
  };
  byRank: {
    /** Por rango 1..11. */
    tiers: {
      tier: number;
      matches: number;
      durationS: number;
      kills: number;
      deaths: number;
      netWorth: number;
      accuracy: number;
      damage: number;
    }[];
  };
}

async function get<T>(path: string, params: Record<string, string>): Promise<T> {
  const q = new URLSearchParams({ game_mode: "normal", match_mode: "Ranked", ...params });
  for (let intento = 0; intento < 4; intento++) {
    const res = await fetch(`${API}/${path}?${q}`, { headers: UA });
    if (res.ok) return (await res.json()) as T;
    if (res.status !== 429 && res.status < 500) throw new Error(`${path}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 3000 * (intento + 1)));
  }
  throw new Error(`${path}: sin respuesta`);
}

interface HeroRow {
  hero_id: number;
  bucket?: number;
  wins: number;
  matches: number;
}

const add = (c: Cell, w: number, n: number): Cell => [c[0] + w, c[1] + n];

export function masteryFrom(rows: HeroRow[]): QuestionsFile["mastery"] {
  const idx = (b: number) => MASTERY_BUCKETS.indexOf(b);
  const all: Cell[] = MASTERY_BUCKETS.map(() => [0, 0]);
  const heroes: Record<string, Cell[]> = {};
  for (const r of rows) {
    const i = idx(r.bucket ?? -1);
    if (i < 0) continue;
    const h = (heroes[r.hero_id] ??= MASTERY_BUCKETS.map(() => [0, 0] as Cell));
    h[i] = add(h[i], r.wins, r.matches);
    all[i] = add(all[i], r.wins, r.matches);
  }
  return { buckets: MASTERY_BUCKETS, all, heroes };
}

export function highRankFrom(rows: HeroRow[]): QuestionsFile["highRank"] {
  const heroes: Record<string, Cell[]> = {};
  for (const r of rows) {
    const tier = Math.floor((r.bucket ?? 0) / 10);
    if (tier < 1 || tier > 11) continue;
    const h = (heroes[r.hero_id] ??= Array.from({ length: 11 }, () => [0, 0] as Cell));
    h[tier - 1] = add(h[tier - 1], r.wins, r.matches);
  }
  return { heroes };
}

interface GameRow {
  bucket: number;
  total_matches: number;
  avg_duration_s: number;
  avg_kills: number;
  avg_deaths: number;
  avg_net_worth: number;
  avg_accuracy: number;
  avg_player_damage: number;
}

export function byRankFrom(rows: GameRow[]): QuestionsFile["byRank"] {
  const acc = new Map<number, { n: number; d: number; k: number; de: number; nw: number; ac: number; dm: number }>();
  for (const r of rows) {
    const tier = Math.floor(r.bucket / 10);
    if (tier < 1 || tier > 11 || !r.total_matches) continue;
    const a = acc.get(tier) ?? { n: 0, d: 0, k: 0, de: 0, nw: 0, ac: 0, dm: 0 };
    const n = r.total_matches;
    a.n += n;
    a.d += r.avg_duration_s * n;
    a.k += r.avg_kills * n;
    a.de += r.avg_deaths * n;
    a.nw += r.avg_net_worth * n;
    a.ac += r.avg_accuracy * n;
    a.dm += r.avg_player_damage * n;
    acc.set(tier, a);
  }
  const r1 = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
  return {
    tiers: [...acc]
      .sort((a, b) => a[0] - b[0])
      .map(([tier, a]) => ({
        tier,
        matches: a.n,
        durationS: Math.round(a.d / a.n),
        kills: r1(a.k / a.n, 2),
        deaths: r1(a.de / a.n, 2),
        netWorth: Math.round(a.nw / a.n),
        accuracy: r1(a.ac / a.n, 4),
        damage: Math.round(a.dm / a.n),
      })),
  };
}

export async function build(now = Date.now()): Promise<QuestionsFile> {
  const to = Math.floor(now / 1000);
  const from = to - DAYS * 86400;
  const win = { min_unix_timestamp: String(from), max_unix_timestamp: String(to) };

  const mastery = await get<HeroRow[]>("hero-stats", { ...win, hero_matches_total_buckets: MASTERY_BUCKETS.join(",") });
  const [corta, media, larga] = await Promise.all([
    get<HeroRow[]>("hero-stats", { ...win, max_duration_s: String(SHORT_S) }),
    get<HeroRow[]>("hero-stats", { ...win, min_duration_s: String(SHORT_S), max_duration_s: String(LONG_S) }),
    get<HeroRow[]>("hero-stats", { ...win, min_duration_s: String(LONG_S) }),
  ]);
  const porRango = await get<HeroRow[]>("hero-stats", { ...win, bucket: "avg_badge" });
  const partidas = await get<GameRow[]>("game-stats", { ...win, bucket: "avg_badge" });

  const longHeroes: Record<string, [Cell, Cell, Cell]> = {};
  const longAll: [Cell, Cell, Cell] = [
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  [corta, media, larga].forEach((rows, i) => {
    for (const r of rows) {
      const h = (longHeroes[r.hero_id] ??= [
        [0, 0],
        [0, 0],
        [0, 0],
      ]);
      h[i] = add(h[i], r.wins, r.matches);
      longAll[i] = add(longAll[i], r.wins, r.matches);
    }
  });

  return {
    generatedAt: new Date(now).toISOString(),
    from: new Date(from * 1000).toISOString().slice(0, 10),
    to: new Date(to * 1000).toISOString().slice(0, 10),
    mastery: masteryFrom(mastery),
    longGames: { heroes: longHeroes, all: longAll },
    highRank: highRankFrom(porRango),
    byRank: byRankFrom(partidas),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = await build();
  mkdirSync("../data", { recursive: true });
  writeFileSync(OUT, JSON.stringify(file));
  const n = Object.keys(file.longGames.heroes).length;
  console.log(`questions.json: ${n} héroes, ${file.from} → ${file.to}`);
}
