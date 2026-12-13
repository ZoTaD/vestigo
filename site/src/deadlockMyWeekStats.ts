import { RANKED_MODE, type HistoryRow } from "./deadlockMatch";

/**
 * "Tu semana" en el perfil (2026-12-13): los últimos 7 días contra los 7
 * anteriores, sobre el historial que el perfil ya bajó. Sin pedidos nuevos.
 */

const DAY = 86400;

export interface WeekStats {
  n: number;
  wins: number;
  /** (kills + asistencias) / muertes, sobre los totales (una partida sin muertes no lo rompe). */
  kda: number;
  deaths: number;
  /** Almas por minuto, sobre los totales. */
  spm: number;
  /** Horas jugadas. */
  hours: number;
}

export interface MyWeek {
  from: number;
  to: number;
  cur: WeekStats;
  prev: WeekStats;
  /** El héroe más jugado de la semana y cuántas veces. */
  hero: { heroId: number; n: number; wins: number } | null;
  /** La mejor partida: ganada, con el KDA más alto (desempate: más almas por minuto). */
  best: HistoryRow | null;
  /** El badge de la primera y la última clasificatoria de la semana. */
  rank: { from: number; to: number } | null;
  /** Lo que más empeoró contra la semana anterior, para la meta. `null` si mejoró en todo. */
  focus: "wr" | "deaths" | "spm" | "kda" | null;
}

export function statsOf(rows: HistoryRow[]): WeekStats {
  let k = 0;
  let d = 0;
  let a = 0;
  let nw = 0;
  let s = 0;
  let w = 0;
  for (const r of rows) {
    k += r.kills;
    d += r.deaths;
    a += r.assists;
    nw += r.netWorth;
    s += r.durationS;
    if (r.won) w++;
  }
  return {
    n: rows.length,
    wins: w,
    kda: (k + a) / Math.max(1, d),
    deaths: rows.length ? d / rows.length : 0,
    spm: s ? (nw / s) * 60 : 0,
    hours: s / 3600,
  };
}

const kdaOf = (r: HistoryRow) => (r.kills + r.assists) / Math.max(1, r.deaths);

/** Con menos partidas que esto en alguna de las dos semanas, no se propone meta. */
export const MIN_FOR_FOCUS = 5;

export function myWeek(rows: HistoryRow[], now: number = Date.now() / 1000): MyWeek {
  const to = now;
  const from = now - 7 * DAY;
  const cur = rows.filter((r) => r.startTime >= from && r.startTime < to);
  const prev = rows.filter((r) => r.startTime >= from - 7 * DAY && r.startTime < from);
  const c = statsOf(cur);
  const p = statsOf(prev);

  const porHeroe = new Map<number, { n: number; wins: number }>();
  for (const r of cur) {
    const h = porHeroe.get(r.heroId) ?? { n: 0, wins: 0 };
    h.n++;
    if (r.won) h.wins++;
    porHeroe.set(r.heroId, h);
  }
  const top = [...porHeroe].sort((x, y) => y[1].n - x[1].n || y[1].wins - x[1].wins)[0];

  const ganadas = cur.filter((r) => r.won);
  const best = ganadas.length
    ? ganadas.reduce((m, r) => (kdaOf(r) > kdaOf(m) || (kdaOf(r) === kdaOf(m) && r.netWorth / r.durationS > m.netWorth / m.durationS) ? r : m))
    : null;

  const ranked = cur.filter((r) => r.mode === RANKED_MODE && r.badge > 0).sort((x, y) => x.startTime - y.startTime);
  const rank = ranked.length >= 2 ? { from: ranked[0].badge, to: ranked[ranked.length - 1].badge } : null;

  // La meta: lo que más cayó, en términos relativos.
  let focus: MyWeek["focus"] = null;
  if (c.n >= MIN_FOR_FOCUS && p.n >= MIN_FOR_FOCUS) {
    const caidas: [NonNullable<MyWeek["focus"]>, number][] = [
      ["wr", p.wins / p.n - c.wins / c.n],
      ["deaths", p.deaths ? (c.deaths - p.deaths) / p.deaths : 0],
      ["spm", p.spm ? (p.spm - c.spm) / p.spm : 0],
      ["kda", p.kda ? (p.kda - c.kda) / p.kda : 0],
    ];
    const peor = caidas.sort((x, y) => y[1] - x[1])[0];
    if (peor[1] > 0.03) focus = peor[0];
  }

  return { from, to, cur: c, prev: p, hero: top ? { heroId: top[0], ...top[1] } : null, best, rank, focus };
}
