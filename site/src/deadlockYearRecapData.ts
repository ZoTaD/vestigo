import { BRAWL_GAME_MODE, RANKED_MODE, RANKED_SINCE, fetchHistory, fetchNames, type HistoryRow } from "./deadlockMatch";
import { fetchPeers, type PeerRaw } from "./deadlockPeers";
import { SEASONS } from "./deadlockSeasons";

/**
 * El Recap 2026 (2026-12-10): el año de un jugador contado en pantallas, como
 * los resúmenes anuales de las apps de música. Sale del prototipo en canvas que
 * se armó con la cuenta de ZoTaD y se generaliza a cualquier cuenta.
 *
 * Todo se calcula en el navegador con cuatro pedidos a deadlock-api:
 * el historial, las estadísticas finales de cada partida del año (de a tandas),
 * compañeros y rivales, y quiénes jugaron en party. Los promedios por héroe
 * (para el estilo de juego) vienen precalculados en `recap-2026-baselines.json`
 * (`scripts/recap-baselines.mjs`): esa consulta tarda y a veces corta.
 *
 * **Cada pantalla existe sólo si hay de qué hablar** (sin ranked no hay
 * pantalla de ranked, una némesis sin nombre visible no se muestra, etc.).
 * Esa decisión vive en `recapSlides`, no en el componente.
 */

/** El año va del 1/1 al 1/12, como los resúmenes anuales: diciembre queda afuera. */
export const RECAP_YEAR = 2026;
const RECAP_FROM_MONTH = 0;
const RECAP_TO_MONTH = 11; // excluido: diciembre

export type RecapPeriod = "year" | "s1";

/** Las ventanas del recap, en segundos UTC. `offsetMin` es el huso del que mira (minutos al este de UTC). */
export function periodWindow(p: RecapPeriod, offsetMin: number): { from: number; to: number } {
  if (p === "s1") return { from: SEASONS[0].start, to: SEASONS[0].end ?? SEASONS[1].start };
  const local = (m: number) => Date.UTC(RECAP_YEAR, m, 1) / 1000 - offsetMin * 60;
  return { from: local(RECAP_FROM_MONTH), to: local(RECAP_TO_MONTH) };
}

/** Las estadísticas de fin de partida que usa el recap (de `include_player_final_stats`). */
export interface FinalStats {
  player_damage?: number;
  player_damage_taken?: number;
  player_healing?: number;
  teammate_healing?: number;
  damage_mitigated?: number;
  boss_damage?: number;
  neutral_damage?: number;
  ability_kills?: number;
  bullet_kills?: number;
  melee_kills?: number;
  headshot_kills?: number;
  shots_hit?: number;
  shots_missed?: number;
  hero_bullets_hit?: number;
  hero_bullets_hit_crit?: number;
  max_health?: number;
  kills?: number;
  assists?: number;
}

export interface MatchFinal {
  durationS: number;
  f: FinalStats;
}

/** Por héroe (su id), cada rasgo como [promedio, desvío] de sus partidas 6v6 del año. */
export type Baselines = Record<string, Record<string, [number, number]>>;

export interface RecapInput {
  rows: HistoryRow[];
  finals: Map<number, MatchFinal>;
  mates: PeerRaw[];
  enemies: PeerRaw[];
  /** Los `match_id` que jugó en party (de `mate-stats?same_party=true`). */
  party: Set<number>;
  baselines: Baselines | null;
  /** El badge actual, para elegir la banda contra la que se compara. */
  badge: number;
}

export interface RecordGame {
  heroId: number;
  kills: number;
  deaths: number;
  assists: number;
  netWorth: number;
  won: boolean;
  startTime: number;
  durationS: number;
}

export interface StyleTrait {
  key: StyleKey;
  /** Su promedio en el rasgo. */
  mine: number;
  /** Lo esperable con los mismos héroes: el promedio de cada héroe, pesado por cuántas partidas jugó con él. */
  avg: number;
  /** Cuánto mejor que lo esperable, como proporción: >1 es mejor (en muertes, menos es mejor). */
  ratio: number;
  /** Cuántos desvíos arriba de lo esperable quedó, en promedio por partida (en muertes, abajo). */
  z: number;
}

export const STYLE_KEYS = [
  "player_healing_per_min",
  "teammate_healing",
  "player_damage_taken_per_min",
  "player_damage_per_min",
  "boss_damage_per_min",
  "neutral_damage_per_min",
  "crit_shot_rate",
  "accuracy",
  "assists",
  "kills",
  "deaths",
  "net_worth_per_min",
  "denies",
] as const;
export type StyleKey = (typeof STYLE_KEYS)[number];
/** Los perfiles: un rasgo, o "todoterreno" cuando ninguno sobresale de verdad. */
export type StyleName = StyleKey | "allround";

/**
 * Cuánto tiene que sobresalir un rasgo para ponerle nombre: en promedio, 0,3
 * desvíos por encima de lo que hace cualquiera con sus héroes. Con menos, un
 * 1 % más de tiros a la cabeza ya te hacía "Francotirador".
 */
export const STYLE_MIN_Z = 0.3;

/** Cómo sacar cada rasgo de una partida: por minuto, por partida o como proporción. `lower`: menos es mejor. */
const STYLE_GET: Record<StyleKey, { per: "min" | "match" | "ratio"; lower?: true; get: (f: FinalStats, r: HistoryRow) => number | null }> = {
  player_healing_per_min: { per: "min", get: (f) => f.player_healing ?? null },
  teammate_healing: { per: "match", get: (f) => f.teammate_healing ?? null },
  player_damage_taken_per_min: { per: "min", get: (f) => f.player_damage_taken ?? null },
  player_damage_per_min: { per: "min", get: (f) => f.player_damage ?? null },
  boss_damage_per_min: { per: "min", get: (f) => f.boss_damage ?? null },
  neutral_damage_per_min: { per: "min", get: (f) => f.neutral_damage ?? null },
  crit_shot_rate: { per: "ratio", get: (f) => (f.hero_bullets_hit ? (f.hero_bullets_hit_crit ?? 0) / f.hero_bullets_hit : null) },
  accuracy: { per: "ratio", get: (f) => (f.shots_hit != null && f.shots_hit + (f.shots_missed ?? 0) > 0 ? f.shots_hit / (f.shots_hit + (f.shots_missed ?? 0)) : null) },
  assists: { per: "match", get: (f) => f.assists ?? null },
  kills: { per: "match", get: (f) => f.kills ?? null },
  deaths: { per: "match", lower: true, get: (_f, r) => r.deaths },
  net_worth_per_min: { per: "min", get: (_f, r) => r.netWorth },
  denies: { per: "match", get: (_f, r) => r.denies },
};

export type Clock = "night" | "morning" | "afternoon" | "evening";

export interface Recap {
  period: RecapPeriod;
  total: number;
  normal: number;
  ranked: number;
  brawlN: number;
  wins: number;
  days: number;
  heroes: { heroId: number; n: number }[];
  main: { heroId: number; n: number; normal: number; ranked: number; brawl: number; wins: number; kda: number };
  podium: { heroId: number; n: number; wins: number }[];
  months: { month: number; n: number; w: number }[];
  bestMonth: { month: number; n: number; w: number };
  winStreak: number;
  dayStreak: number;
  busiest: { y: number; m: number; d: number; n: number };
  hours: number[];
  weekdays: number[];
  peakHour: number;
  clock: Clock;
  nightShare: number;
  topWeekday: number;
  combat: null | {
    matches: number;
    dmg: number;
    heal: number;
    teamHeal: number;
    taken: number;
    mitigated: number;
    boss: number;
    abilityKills: number;
    bulletKills: number;
    meleeKills: number;
    headshotKills: number;
    accuracy: number;
    crit: number;
    avgHp: number;
    bestHeal: { heroId: number; v: number; startTime: number };
    bestTank: { heroId: number; v: number; startTime: number };
    bestDmg: { heroId: number; v: number; startTime: number };
  };
  style: null | { key: StyleName; heroId: number; traits: StyleTrait[]; n6: number };
  rank: null | {
    n: number;
    wins: number;
    /**
     * Cómo terminó contra cómo empezó: `up`/`down`/`flat` comparan la última
     * ranked con la primera (el pico va aparte), y `none` es que jugó ranked
     * pero ninguna partida trae rango todavía (calibrando).
     */
    trend: "up" | "down" | "flat" | "none";
    /** 0 cuando `trend` es `none`. */
    start: number;
    peak: number;
    last: number;
    from: number;
    to: number;
    abandons: number;
    main: { heroId: number; n: number; wins: number; kda: number };
  };
  records: { all: Record<"kills" | "souls" | "clean", RecordGame> | null; ranked: Record<"kills" | "souls" | "clean", RecordGame> | null };
  souls: number;
  lastHits: number;
  denies: number;
  brawl: null | { n: number; wins: number; sweeps: number; best: RecordGame };
  gem: null | { heroId: number; n: number; kda: number; avgKda: number };
  social: {
    solo: number;
    /** Candidatos ordenados de mejor a peor; el nombre se resuelve después (`pickNamed`). */
    amulets: { id: number; n: number; w: number }[];
    nemeses: { id: number; n: number; w: number }[];
  };
}

const kdaOf = (rs: HistoryRow[]) => {
  let k = 0,
    d = 0,
    a = 0;
  for (const r of rs) {
    k += r.kills;
    d += r.deaths;
    a += r.assists;
  }
  return (k + a) / Math.max(1, d);
};

const isRanked = (r: HistoryRow) => r.mode === RANKED_MODE && r.startTime >= RANKED_SINCE;
const isBrawl = (r: HistoryRow) => r.gameMode === BRAWL_GAME_MODE;

const asRecord = (r: HistoryRow): RecordGame => ({
  heroId: r.heroId,
  kills: r.kills,
  deaths: r.deaths,
  assists: r.assists,
  netWorth: r.netWorth,
  won: r.won,
  startTime: r.startTime,
  durationS: r.durationS,
});

function recordsOf(rs: HistoryRow[]): Record<"kills" | "souls" | "clean", RecordGame> | null {
  if (rs.length === 0) return null;
  const kills = [...rs].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || a.startTime - b.startTime)[0];
  const souls = [...rs].sort((a, b) => b.netWorth - a.netWorth || a.startTime - b.startTime)[0];
  const clean = [...rs].sort(
    (a, b) => kdaOf([b]) - kdaOf([a]) || b.kills + b.assists - (a.kills + a.assists) || a.startTime - b.startTime
  )[0];
  return { kills: asRecord(kills), souls: asRecord(souls), clean: asRecord(clean) };
}

/** Si terminó arriba, abajo o igual que donde empezó. Sin ningún rango, `none`. */
export function trendOf(badges: number[]): "up" | "down" | "flat" | "none" {
  if (badges.length === 0) return "none";
  const a = badges[0];
  const b = badges[badges.length - 1];
  return b > a ? "up" : b < a ? "down" : "flat";
}

/**
 * El recap de un período. Pura: todo lo que necesita entra por `input`, y la
 * hora local entra como `offsetMin` (minutos al este de UTC) para que el
 * horario y los meses salgan en la hora de quien mira, y los tests no dependan
 * del huso de la máquina.
 */
export function computeRecap(input: RecapInput, period: RecapPeriod, offsetMin: number): Recap | null {
  const { from, to } = periodWindow(period, offsetMin);
  const all = input.rows.filter((r) => r.startTime >= from && r.startTime < to).sort((a, b) => a.startTime - b.startTime);
  if (all.length === 0) return null;
  const loc = (t: number) => new Date((t + offsetMin * 60) * 1000);

  const rk = all.filter(isRanked);
  const br = all.filter(isBrawl);
  const porHeroe = new Map<number, HistoryRow[]>();
  for (const r of all) porHeroe.set(r.heroId, [...(porHeroe.get(r.heroId) ?? []), r]);
  const heroes = [...porHeroe.entries()].sort((a, b) => b[1].length - a[1].length || kdaOf(b[1]) - kdaOf(a[1]) || a[0] - b[0]);
  const [mainId, mainRs] = heroes[0];
  const avgKda = kdaOf(all);

  // Meses, rachas y días.
  const mesDe = (t: number) => loc(t).getUTCMonth();
  // El año muestra enero a noviembre siempre; la temporada, de su primer a su último mes con partidas.
  const m0 = period === "year" ? RECAP_FROM_MONTH : mesDe(all[0].startTime);
  const m1 = period === "year" ? RECAP_TO_MONTH - 1 : mesDe(all[all.length - 1].startTime);
  const months: Recap["months"] = [];
  for (let m = m0; m <= m1; m++) {
    const rs = all.filter((r) => mesDe(r.startTime) === m);
    months.push({ month: m, n: rs.length, w: rs.filter((r) => r.won).length });
  }
  const bestMonth = months.reduce((a, b) => (b.n > a.n ? b : a));
  let racha = 0,
    winStreak = 0;
  for (const r of all) {
    racha = r.won ? racha + 1 : 0;
    winStreak = Math.max(winStreak, racha);
  }
  const porDia = new Map<string, number>();
  for (const r of all) {
    const k = loc(r.startTime).toISOString().slice(0, 10);
    porDia.set(k, (porDia.get(k) ?? 0) + 1);
  }
  const dias = [...porDia.keys()].sort();
  let seguidos = 1,
    dayStreak = 1;
  for (let i = 1; i < dias.length; i++) {
    seguidos = Date.parse(dias[i]) - Date.parse(dias[i - 1]) === 864e5 ? seguidos + 1 : 1;
    dayStreak = Math.max(dayStreak, seguidos);
  }
  const [bdKey, bdN] = [...porDia.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const [by, bm, bd] = bdKey.split("-").map(Number);

  // Horario.
  const hours = Array(24).fill(0) as number[];
  const weekdays = Array(7).fill(0) as number[];
  for (const r of all) {
    const d = loc(r.startTime);
    hours[d.getUTCHours()]++;
    weekdays[d.getUTCDay()]++;
  }
  const peakHour = hours.indexOf(Math.max(...hours));
  const nightShare = hours.slice(0, 6).reduce((a, b) => a + b, 0) / all.length;
  const clock: Clock = nightShare >= 0.2 ? "night" : peakHour >= 6 && peakHour < 13 ? "morning" : peakHour >= 13 && peakHour < 19 ? "afternoon" : "evening";
  const topWeekday = weekdays.indexOf(Math.max(...weekdays));

  // Combate: sólo las partidas con estadísticas finales.
  const conStats = all.flatMap((r) => {
    const m = input.finals.get(r.matchId);
    return m ? [{ r, f: m.f, min: Math.max(1, m.durationS / 60) }] : [];
  });
  let combat: Recap["combat"] = null;
  if (conStats.length >= 5) {
    const sum = (g: (f: FinalStats) => number | undefined) => conStats.reduce((s, x) => s + (g(x.f) ?? 0), 0);
    const shots = sum((f) => f.shots_hit) + sum((f) => f.shots_missed);
    const bullets = sum((f) => f.hero_bullets_hit);
    const topBy = (g: (f: FinalStats) => number | undefined) => {
      const x = conStats.reduce((a, b) => ((g(b.f) ?? 0) > (g(a.f) ?? 0) ? b : a));
      return { heroId: x.r.heroId, v: g(x.f) ?? 0, startTime: x.r.startTime };
    };
    combat = {
      matches: conStats.length,
      dmg: sum((f) => f.player_damage),
      heal: sum((f) => f.player_healing),
      teamHeal: sum((f) => f.teammate_healing),
      taken: sum((f) => f.player_damage_taken),
      mitigated: sum((f) => f.damage_mitigated),
      boss: sum((f) => f.boss_damage),
      abilityKills: sum((f) => f.ability_kills),
      bulletKills: sum((f) => f.bullet_kills),
      meleeKills: sum((f) => f.melee_kills),
      headshotKills: sum((f) => f.headshot_kills),
      accuracy: shots ? sum((f) => f.shots_hit) / shots : 0,
      crit: bullets ? sum((f) => f.hero_bullets_hit_crit) / bullets : 0,
      avgHp: sum((f) => f.max_health) / conStats.length,
      bestHeal: topBy((f) => f.player_healing),
      bestTank: topBy((f) => f.player_damage_taken),
      bestDmg: topBy((f) => f.player_damage),
    };
  }

  // Estilo: el rasgo en el que más sobresale contra la gente que juega SUS héroes, sólo en 6v6.
  // Cada partida se mide contra su héroe en desvíos (z), y se promedia: así un rasgo con mucha
  // dispersión (curación a compañeros) no le gana a uno con poca (tiros a la cabeza) sólo por eso.
  let style: Recap["style"] = null;
  const base = input.baselines;
  const six = conStats.filter((x) => !isBrawl(x.r) && base?.[x.r.heroId]);
  if (base && six.length >= 10) {
    const valor = (k: StyleKey, x: (typeof six)[number]) => {
      const s = STYLE_GET[k];
      const v = s.get(x.f, x.r);
      return v == null ? null : s.per === "min" ? v / x.min : v;
    };
    /** El z de una partida en un rasgo, con tope ±3: una partida rara no tiene que definir el año. */
    const zDe = (k: StyleKey, x: (typeof six)[number], v: number) => {
      const [avg, std] = base[x.r.heroId][k] ?? [0, 0];
      if (!std) return null;
      const z = Math.max(-3, Math.min(3, (v - avg) / std));
      return STYLE_GET[k].lower ? -z : z;
    };
    const rasgo = (k: StyleKey, xs: typeof six, minN = 5): StyleTrait | null => {
      let n = 0;
      let mine = 0;
      let avg = 0;
      let z = 0;
      for (const x of xs) {
        const v = valor(k, x);
        const zz = v == null ? null : zDe(k, x, v);
        if (v == null || zz == null) continue;
        n++;
        mine += v;
        avg += base[x.r.heroId][k][0];
        z += zz;
      }
      if (n < minN || avg <= 0) return null;
      mine /= n;
      avg /= n;
      const ratio = STYLE_GET[k].lower ? (mine > 0 ? avg / mine : 2) : mine / avg;
      return { key: k, mine, avg, ratio, z: z / n };
    };
    const traits = STYLE_KEYS.flatMap((k) => rasgo(k, six) ?? []).sort((a, b) => b.z - a.z);
    if (traits.length > 0) {
      const top = traits[0];
      if (top.z >= STYLE_MIN_Z) {
        // El héroe donde más se nota: el de mejor z en ese rasgo, con 3 partidas o más.
        const porH = new Map<number, typeof six>();
        for (const x of six) porH.set(x.r.heroId, [...(porH.get(x.r.heroId) ?? []), x]);
        const mejor = [...porH.entries()]
          .filter(([, xs]) => xs.length >= 3)
          .map(([h, xs]) => [h, rasgo(top.key, xs, 3)?.z ?? -Infinity] as const)
          .sort((a, b) => b[1] - a[1])[0];
        style = { key: top.key, heroId: mejor ? mejor[0] : mainId, traits: traits.filter((t) => t.z >= STYLE_MIN_Z / 2).slice(0, 3), n6: six.length };
      } else {
        // Nada sobresale de verdad: todoterreno, con sus tres mejores rasgos igual.
        style = { key: "allround", heroId: mainId, traits: traits.slice(0, 3), n6: six.length };
      }
    }
  }

  // Ranked.
  let rank: Recap["rank"] = null;
  const badges = rk.filter((r) => r.badge > 0);
  if (rk.length > 0) {
    const porH = new Map<number, HistoryRow[]>();
    for (const r of rk) porH.set(r.heroId, [...(porH.get(r.heroId) ?? []), r]);
    const [hid, rs] = [...porH.entries()].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])[0];
    rank = {
      n: rk.length,
      wins: rk.filter((r) => r.won).length,
      trend: trendOf(badges.map((r) => r.badge)),
      start: badges[0]?.badge ?? 0,
      peak: badges.length ? Math.max(...badges.map((r) => r.badge)) : 0,
      last: badges[badges.length - 1]?.badge ?? 0,
      from: rk[0].startTime,
      to: rk[rk.length - 1].startTime,
      abandons: rk.filter((r) => r.abandoned).length,
      main: { heroId: hid, n: rs.length, wins: rs.filter((r) => r.won).length, kda: kdaOf(rs) },
    };
  }

  // Pelea callejera: barrida = ganó sin perder una ronda.
  let brawl: Recap["brawl"] = null;
  if (br.length > 0) {
    const best = [...br].sort((a, b) => b.kills - a.kills || kdaOf([b]) - kdaOf([a]) || a.startTime - b.startTime)[0];
    const sweeps = br.filter((r) => r.won && r.brawlScore && r.team != null && r.brawlScore[r.team === 0 ? 1 : 0] === 0).length;
    brawl = { n: br.length, wins: br.filter((r) => r.won).length, sweeps, best: asRecord(best) };
  }

  // Joya escondida: mejor KDA fuera del podio, con un mínimo de partidas.
  const minG = Math.max(3, Math.ceil(all.length * 0.02));
  const podio = new Set(heroes.slice(0, 3).map((h) => h[0]));
  const joya = heroes.filter(([h, rs]) => !podio.has(h) && rs.length >= minG).sort((a, b) => kdaOf(b[1]) - kdaOf(a[1]))[0];
  const gem = joya ? { heroId: joya[0], n: joya[1].length, kda: kdaOf(joya[1]), avgKda } : null;

  // Compañeros y rivales: las victorias salen del historial, en las partidas del período.
  const ganada = new Map(all.map((r) => [r.matchId, r.won]));
  const cruzar = (ps: PeerRaw[]) =>
    ps
      .map((p) => {
        const ms = p.matches.filter((id) => ganada.has(id));
        return { id: p.accountId, n: ms.length, w: ms.filter((id) => ganada.get(id)).length };
      })
      .filter((p) => p.n >= 3);
  const amulets = cruzar(input.mates)
    .filter((p) => p.w / p.n >= 0.6)
    .sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n || a.id - b.id);
  const nemeses = cruzar(input.enemies)
    .filter((p) => p.w / p.n <= 0.4)
    .sort((a, b) => a.w / a.n - b.w / b.n || b.n - a.n || a.id - b.id);
  const solo = all.filter((r) => !input.party.has(r.matchId)).length;

  return {
    period,
    total: all.length,
    normal: all.filter((r) => !isRanked(r) && !isBrawl(r)).length,
    ranked: rk.length,
    brawlN: br.length,
    wins: all.filter((r) => r.won).length,
    days: dias.length,
    heroes: heroes.map(([heroId, rs]) => ({ heroId, n: rs.length })),
    main: {
      heroId: mainId,
      n: mainRs.length,
      normal: mainRs.filter((r) => !isRanked(r) && !isBrawl(r)).length,
      ranked: mainRs.filter(isRanked).length,
      brawl: mainRs.filter(isBrawl).length,
      wins: mainRs.filter((r) => r.won).length,
      kda: kdaOf(mainRs),
    },
    podium: heroes.slice(0, 3).map(([heroId, rs]) => ({ heroId, n: rs.length, wins: rs.filter((r) => r.won).length })),
    months,
    bestMonth,
    winStreak,
    dayStreak,
    busiest: { y: by, m: bm - 1, d: bd, n: bdN },
    hours,
    weekdays,
    peakHour,
    clock,
    nightShare,
    topWeekday,
    combat,
    style,
    rank,
    records: { all: recordsOf(all), ranked: rk.length >= 3 ? recordsOf(rk) : null },
    souls: all.reduce((s, r) => s + r.netWorth, 0),
    lastHits: all.reduce((s, r) => s + r.lastHits, 0),
    denies: all.reduce((s, r) => s + r.denies, 0),
    brawl,
    gem,
    social: { solo, amulets, nemeses },
  };
}

/** Un nombre de Steam que se puede mostrar: con al menos una letra o un número. */
export const visibleName = (name: string | null | undefined): boolean => !!name && /[\p{L}\p{N}]/u.test(name.trim());

/**
 * El primero de la lista, si tiene un nombre que se pueda mostrar; si no, `null`.
 *
 * **No se salta al segundo** (ZoTaD, 10/12: "si no tiene nombre sacamos esa
 * pantalla"): la némesis de verdad es la primera, y mostrar la segunda como si
 * fuera ella sería contar otra cosa. Sin nombre, la tarjeta no va, y si no
 * queda ninguna de las dos, tampoco la pantalla.
 */
export function pickNamed<T extends { id: number }>(
  cands: T[],
  names: Map<number, { name: string; avatar?: string | null }>
): (T & { name: string; avatar: string | null }) | null {
  const c = cands[0];
  const a = c ? names.get(c.id) : undefined;
  // La foto grande de Steam (184 px): la mediana (64 px) se ve borrosa con el lienzo escalado.
  const avatar = a?.avatar ? a.avatar.replace(/_medium\.jpg$/, "_full.jpg") : null;
  return c && visibleName(a?.name) ? { ...c, name: a!.name.trim(), avatar } : null;
}

export type RecapSlide =
  | "intro"
  | "year"
  | "months"
  | "clock"
  | "main"
  | "style"
  | "survive"
  | "damage"
  | "ranked"
  | "records"
  | "souls"
  | "social"
  | "gem"
  | "bye";

/** Las pantallas de este recap, en orden. Una pantalla sin datos no se muestra. */
export function recapSlides(r: Recap, social: { amulet: unknown; nemesis: unknown }): RecapSlide[] {
  const out: RecapSlide[] = ["intro", "year"];
  if (r.months.filter((m) => m.n > 0).length >= 2) out.push("months");
  if (r.total >= 10) out.push("clock");
  out.push("main");
  if (r.style) out.push("style");
  if (r.combat) out.push("survive", "damage");
  if (r.rank) out.push("ranked");
  if (r.records.all) out.push("records");
  out.push("souls");
  if (social.amulet || social.nemesis) out.push("social");
  if (r.gem) out.push("gem");
  out.push("bye");
  return out;
}

// ---------------------------------------------------------------------------
// Pedidos

const API = "https://api.deadlock-api.com/v1";

interface RawBulk {
  match_id?: number;
  duration_s?: number;
  match_info?: { match_id: number; duration_s: number; players?: RawBulkPlayer[] };
  players?: RawBulkPlayer[];
}
interface RawBulkPlayer {
  account_id: number;
  final_stats?: FinalStats;
}

/**
 * Las estadísticas finales del jugador en cada partida de la ventana.
 *
 * **Partido en tandas de dos meses**: una cuenta de ~350 partidas al año baja
 * 1 MB en 7 s en un solo pedido, pero las del top juegan 3.000+ y un pedido
 * entero corta por tiempo. Tres tandas a la vez.
 */
export async function fetchFinals(accountId: number, from: number, to: number): Promise<Map<number, MatchFinal>> {
  const tramos: [number, number][] = [];
  const paso = 61 * 86400;
  for (let t = from; t < to; t += paso) tramos.push([t, Math.min(to, t + paso)]);
  const out = new Map<number, MatchFinal>();
  const pedir = async ([a, b]: [number, number]) => {
    const q = new URLSearchParams({
      account_ids: String(accountId),
      only_filtered_players: "true",
      include_player_final_stats: "true",
      min_unix_timestamp: String(a),
      max_unix_timestamp: String(b - 1),
      limit: "10000",
    });
    for (let intento = 0; intento < 3; intento++) {
      const res = await fetch(`${API}/matches/metadata?${q}`);
      if (res.ok) {
        const raw = (await res.json()) as RawBulk[];
        for (const m of raw) {
          const info = m.match_info ?? m;
          const id = info.match_id ?? m.match_id;
          const p = (info.players ?? []).find((x) => x.account_id === accountId);
          if (id != null && p?.final_stats) out.set(id, { durationS: info.duration_s ?? 0, f: p.final_stats });
        }
        return;
      }
      if (res.status !== 429 && res.status < 500) return;
      await new Promise((r) => setTimeout(r, 1500 * (intento + 1)));
    }
  };
  for (let i = 0; i < tramos.length; i += 3) await Promise.all(tramos.slice(i, i + 3).map(pedir));
  return out;
}

async function fetchParty(accountId: number, from: number): Promise<Set<number>> {
  try {
    const res = await fetch(`${API}/players/${accountId}/mate-stats?same_party=true&min_unix_timestamp=${from}`);
    if (!res.ok) return new Set();
    const raw = (await res.json()) as { matches?: number[] }[];
    return new Set(raw.flatMap((m) => m.matches ?? []));
  } catch {
    return new Set();
  }
}

export type RecapStep = "history" | "stats" | "people" | "done";

export interface RecapBundle {
  input: RecapInput;
  names: Map<number, { name: string; avatar?: string | null }>;
}

/**
 * Baja todo lo que el recap necesita. `onStep` avisa en qué va, para la
 * pantalla de carga. Los compañeros, la party y los promedios fallan en
 * silencio: sin ellos se pierden pantallas, no el recap.
 */
export async function loadRecap(
  accountId: number,
  onStep: (s: RecapStep) => void,
  /** El historial, si el perfil ya lo bajó: así no se pide dos veces. */
  known?: HistoryRow[]
): Promise<RecapBundle> {
  // La ventana más ancha posible: el año desde el huso más al oeste (−12 h) al más al este (+14 h).
  const from = Date.UTC(RECAP_YEAR, 0, 1) / 1000 - 14 * 3600;
  const to = Date.UTC(RECAP_YEAR, RECAP_TO_MONTH, 1) / 1000 + 12 * 3600;
  onStep("history");
  const rows = known && known.length > 0 ? known : await fetchHistory(accountId);
  onStep("stats");
  const [finals, baselines] = await Promise.all([
    fetchFinals(accountId, from, to),
    import("@deadlock/recap-2026-baselines.json").then((m) => (m.default as unknown as { heroes: Baselines }).heroes).catch(() => null),
  ]);
  onStep("people");
  const [mates, enemies, party] = await Promise.all([
    fetchPeers(accountId, "mates").catch(() => [] as PeerRaw[]),
    fetchPeers(accountId, "enemies").catch(() => [] as PeerRaw[]),
    fetchParty(accountId, from),
  ]);
  // El badge lo pone quien calcula (`computeRecap({ ...input, badge })`): el rango del perfil llega
  // después que el historial, y no tiene por qué volver a pedir todo.
  const input: RecapInput = { rows, finals, mates, enemies, party, baselines, badge: 0 };
  // Los nombres de los candidatos de los dos períodos, en un solo pedido.
  const ids = new Set<number>();
  const offset = -new Date().getTimezoneOffset();
  for (const p of ["year", "s1"] as RecapPeriod[]) {
    const r = computeRecap(input, p, offset);
    if (!r) continue;
    for (const c of [r.social.amulets[0], r.social.nemeses[0]]) if (c) ids.add(c.id);
  }
  const names = await fetchNames([...ids]);
  onStep("done");
  return { input, names };
}
