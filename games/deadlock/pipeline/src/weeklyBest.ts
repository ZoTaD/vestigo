import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  BADGE,
  connect,
  listPartitions,
  partitionRanges,
  partitionsCovering,
  PLAYED_GAME_MODE,
  partitionSource,
  PLAYED_MODE,
  runSnapshotBuild,
} from "./snapshot";
import { BANDS, bandForTier, tierOfBadge, type BandId } from "./bands";
import { steamNames } from "./records";

/**
 * Las mejores notas de la semana.
 *
 *   npm run build:weekly-best
 *
 * Publica `weekly-best.json`: las actuaciones con mejor nota de los últimos siete
 * días en rankeadas, por banda y por héroe, más el histograma de la nota de
 * TODAS las actuaciones de la semana por banda. Con el histograma la ficha de
 * partida puede decir "mejor que el 93 % de las actuaciones de la semana en tu
 * rango" sin bajar nada más.
 *
 * **Es la MISMA nota que la del informe de partida** (`gradeOf` en
 * `site/src/deadlockAdvice.ts`): cuota de almas, de daño y de muertes sobre el
 * total del propio equipo, cada una en desvíos contra lo típico del héroe en ese
 * tramo de duración, pesadas con `report.json`. Si se calculara distinto, una
 * partida podría ser A+ en el ranking y A− al abrirla.
 *
 * Se lee de a tandas desde la última corrida (con margen para las partidas que
 * llegan tarde) y se mezcla con lo publicado, tirando lo de más de siete días.
 * El histograma va por día para poder tirar los días viejos exacto.
 */

const OUT = "../data/weekly-best.json";
const REPORT = "../data/report.json";

/** La semana, en segundos. */
const WEEK_S = 7 * 86400;
/** El margen hacia atrás de cada corrida, por las partidas que llegan tarde. */
const OVERLAP_S = 6 * 3600;
/** El tamaño de cada tanda de lectura. */
const CHUNK_S = 86400;
/** Partidas más cortas no cuentan: abandonos y rendiciones tempranas. */
export const MIN_DURATION_S = 10 * 60;
/** Cuántas actuaciones por banda y por héroe. */
export const TOP_BAND = 30;
export const TOP_HERO = 5;
/** El histograma de la nota: de `HIST_MIN` a `HIST_MAX` en pasos de `HIST_STEP`. */
export const HIST_MIN = -4;
export const HIST_MAX = 3;
export const HIST_STEP = 0.05;
export const HIST_BINS = Math.round((HIST_MAX - HIST_MIN) / HIST_STEP);

/** Una actuación. Claves cortas: van cientos. */
export interface Perf {
  /** match_id */
  m: number;
  /** account_id */
  a: number;
  /** hero_id */
  h: number;
  /** la nota compuesta (la `c` de `gradeOf`), con tres decimales */
  c: number;
  /** la letra, índice en `LETTERS` */
  g: number;
  /** desvíos de almas, daño y muertes (las tres señales), con dos decimales */
  z: [number, number, number];
  /** cuota del equipo en almas, daño y muertes (lo que el jugador se llevó), con tres decimales */
  q: [number, number, number];
  /** la cuota típica del héroe en ese tramo, en el mismo orden */
  n: [number, number, number];
  /** kills, muertes, asistencias */
  k: [number, number, number];
  /** inicio, unix */
  t: number;
  /** duración, segundos */
  d: number;
  /** ganó */
  w: boolean;
  /** banda, índice en `BANDS` */
  b: number;
}

export interface WeeklyBestFile {
  generatedAt: string;
  /** Hasta dónde se leyó, unix. */
  readTo: number;
  /** Desde dónde cuenta la semana publicada, unix. */
  from: number;
  bands: BandId[];
  hist: { min: number; step: number; bins: number };
  /** Por banda: las mejores de la semana. */
  top: Perf[][];
  /** Por héroe: las mejores de la semana, todas las bandas. */
  heroes: Record<string, Perf[]>;
  /** Por día (unix del día, UTC) y banda: cuántas actuaciones cayeron en cada casillero. */
  days: Record<string, number[][]>;
  names: Record<string, string>;
}

interface ReportRef {
  durationCuts: [number, number];
  weights: number[];
  heroes: Record<string, { norm: Record<string, [number, number][]>; grade: Record<string, number[]> }>;
}

/** El orden: la nota más alta; si empatan, la que llegó primero. */
const better = (x: Perf, y: Perf) => y.c - x.c || x.t - y.t || x.m - y.m;

/** Mezcla dos listas y deja las `n` mejores, sin repetir jugador en una misma partida. */
export function mergeTop(a: Perf[], b: Perf[], n: number, desde: number): Perf[] {
  const seen = new Set<string>();
  const out: Perf[] = [];
  for (const r of [...a, ...b].sort(better)) {
    if (r.t < desde) continue;
    const k = `${r.m}:${r.a}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
    if (out.length === n) break;
  }
  return out;
}

/** La tabla de referencia (héroe × tramo → media y desvío de cada señal, y cortes) como SQL. */
export function normsSql(ref: ReportRef): string {
  const filas: string[] = [];
  for (const [h, x] of Object.entries(ref.heroes)) {
    for (const [dur, n] of Object.entries(x.norm)) {
      if (!x.grade[dur] || n.length < 3) continue;
      const v = n.flat().map((y) => Number(y) || 0);
      filas.push(`(${Number(h)}, ${Number(dur)}, ${v.join(", ")})`);
    }
  }
  if (!filas.length) throw new Error("report.json sin normas: correr build:report antes");
  return `select * from (values ${filas.join(", ")}) as t(hero_id, dur, m0, s0, m1, s1, m2, s2)`;
}

/**
 * Las filas de la tanda con su nota. Una fila por jugador.
 *
 * Las cuotas son sobre el propio equipo; si el equipo suma cero (no pasa en la
 * práctica, pero una división por cero no avisa) la cuota es una parte igual,
 * como en `gradeOf`.
 */
export function gradedSql(source: string, ref: ReportRef): string {
  const [c0, c1] = ref.durationCuts;
  const [w0, w1, w2] = ref.weights;
  const z = (v: string, m: string, s: string) => `case when ${s} = 0 then 0 else (${v} - ${m}) / ${s} end`;
  const share = (col: string) =>
    `case when sum(${col}) over eq = 0 then 1.0 / count(*) over eq else ${col}::DOUBLE / sum(${col}) over eq end`;
  return `with base as (${source}),
    cuotas as (
      select *, ${share("nw")} as q0, ${share("dmg")} as q1, ${share("de")} as q2,
        case when d < ${c0} then 0 when d < ${c1} then 1 else 2 end as dur
      from base
      window eq as (partition by m, team)
    )
    select q.m, q.a, q.h, q.t, q.d, q.w, q.badge, q.ki, q.de, q.asi,
      q.q0, q.q1, q.q2, n.m0, n.m1, n.m2,
      ${z("q.q0", "n.m0", "n.s0")} as z0,
      ${z("q.q1", "n.m1", "n.s1")} as z1,
      ${z("q.q2", "n.m2", "n.s2")} as z2,
      ${w0} * ${z("q.q0", "n.m0", "n.s0")} + ${w1} * ${z("q.q1", "n.m1", "n.s1")} + ${w2} * ${z("q.q2", "n.m2", "n.s2")} as c,
      q.dur
    from cuotas q join norms n on n.hero_id = q.h and n.dur = q.dur`;
}

/** Las filas crudas del lake para la ventana. */
export function rowsSql(partitions: number[], from: number, to: number, source: (n: number) => string): string {
  return partitions
    .map(
      (n) => `select match_id::BIGINT as m, account_id::BIGINT as a, hero_id as h, team,
        epoch(start_time)::BIGINT as t, duration_s as d, won as w, ${BADGE} as badge,
        kills as ki, deaths as de, assists as asi,
        net_worth::DOUBLE as nw, list_last("stats.player_damage")::DOUBLE as dmg
      from ${source(n)}
      where match_mode = '${PLAYED_MODE}' and game_mode = '${PLAYED_GAME_MODE}'
        and duration_s >= ${MIN_DURATION_S}
        and start_time >= to_timestamp(${from}) and start_time < to_timestamp(${to})`
    )
    .join(" union all ");
}

/** La letra de una nota compuesta, con los cortes del héroe en ese tramo. */
export function letterIndex(c: number, cuts: number[] | undefined): number {
  if (!cuts) return -1;
  return cuts.filter((x) => c >= x).length;
}

/** El casillero del histograma de una nota. */
export function binOf(c: number): number {
  return Math.max(0, Math.min(HIST_BINS - 1, Math.floor((c - HIST_MIN) / HIST_STEP)));
}

const dayOf = (t: number) => Math.floor(t / 86400) * 86400;

async function main() {
  const t0 = Date.now();
  const ref = JSON.parse(readFileSync(REPORT, "utf8")) as ReportRef;
  const prev: WeeklyBestFile | null = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
  const ahora = Math.floor(Date.now() / 1000);
  const semana = ahora - WEEK_S;
  // Para probar en la PC sin leer la semana entera: WEEKLY_HOURS=6.
  const horas = Number(process.env.WEEKLY_HOURS ?? 0);
  let desde = prev ? Math.max(semana, prev.readTo - OVERLAP_S) : semana;
  if (horas > 0) desde = Math.max(desde, ahora - horas * 3600);

  const parts = await listPartitions();
  const con = await connect(":memory:");
  if (process.env.WEEKLY_THREADS) await con.run(`set threads = ${Number(process.env.WEEKLY_THREADS) || 4};`);
  await con.run(`create or replace temp table norms as ${normsSql(ref)}`);
  const iso = (s: number) => new Date(s * 1000).toISOString().slice(0, 19) + "Z";
  const ranges = await partitionRanges(con, parts, 10);

  const nb = BANDS.length;
  const top: Perf[][] = BANDS.map((_, i) => prev?.top[i] ?? []);
  const heroes: Record<string, Perf[]> = { ...(prev?.heroes ?? {}) };
  // Los días que se vuelven a leer se recuentan desde cero: el margen los pisa.
  const days: Record<string, number[][]> = {};
  for (const [k, v] of Object.entries(prev?.days ?? {})) if (Number(k) >= dayOf(semana) && Number(k) < dayOf(desde)) days[k] = v;
  // La parte del día de `desde` que ya se había contado se pierde si no se recuenta:
  // se arranca la lectura desde el principio de ese día.
  desde = Math.max(dayOf(desde), semana);

  let total = 0;
  for (let a = desde; a < ahora; a += CHUNK_S) {
    const b = Math.min(ahora, a + CHUNK_S);
    const fuente = rowsSql(partitionsCovering(ranges, iso(a), iso(b)), a, b, partitionSource);
    await con.run(`create or replace temp table graded as ${gradedSql(fuente, ref)}`);
    const n = Number(
      ((await (await con.runAndReadAll("select count(*) as n from graded")).getRowObjects())[0] as { n: bigint }).n
    );
    total += n;

    // El histograma: por día, banda y casillero.
    const hist = (await (
      await con.runAndReadAll(
        `select (t // 86400) * 86400 as dia, badge, least(${HIST_BINS - 1}, greatest(0, floor((c - ${HIST_MIN}) / ${HIST_STEP})))::INT as bin, count(*) as n
         from graded group by all`
      )
    ).getRowObjects()) as { dia: bigint; badge: number | null; bin: number; n: bigint }[];
    for (const r of hist) {
      const band = bandForTier(tierOfBadge(r.badge) ?? -1);
      if (!band) continue;
      const bi = BANDS.findIndex((x) => x.id === band);
      const dia = String(Number(r.dia));
      const filas = (days[dia] ??= Array.from({ length: nb }, () => new Array(HIST_BINS).fill(0)));
      filas[bi][r.bin] += Number(r.n);
    }

    // Las mejores de la tanda: por rango (de ahí sale la banda) y por héroe.
    const filas = (await (
      await con.runAndReadAll(
        `select * from graded qualify row_number() over (partition by badge // 10 order by c desc, t, m) <= ${TOP_BAND}
         union
         select * from graded qualify row_number() over (partition by h order by c desc, t, m) <= ${TOP_HERO}`
      )
    ).getRowObjects()) as Record<string, unknown>[];
    for (const r of filas) {
      const band = bandForTier(tierOfBadge(r.badge as number | null) ?? -1);
      if (!band) continue;
      const c = Number(r.c);
      const p: Perf = {
        m: Number(r.m),
        a: Number(r.a),
        h: Number(r.h),
        c: Math.round(c * 1000) / 1000,
        g: letterIndex(c, ref.heroes[String(r.h)]?.grade[String(r.dur)]),
        z: [Number(r.z0), Number(r.z1), Number(r.z2)].map((x) => Math.round(x * 100) / 100) as Perf["z"],
        q: [Number(r.q0), Number(r.q1), Number(r.q2)].map((x) => Math.round(x * 1000) / 1000) as Perf["q"],
        n: [Number(r.m0), Number(r.m1), Number(r.m2)].map((x) => Math.round(x * 1000) / 1000) as Perf["n"],
        k: [Number(r.ki), Number(r.de), Number(r.asi)],
        t: Number(r.t),
        d: Number(r.d),
        w: Boolean(r.w),
        b: BANDS.findIndex((x) => x.id === band),
      };
      if (p.a <= 0) continue;
      top[p.b] = mergeTop(top[p.b], [p], TOP_BAND, semana);
      heroes[p.h] = mergeTop(heroes[p.h] ?? [], [p], TOP_HERO, semana);
    }
    console.log(`  ${iso(a).slice(0, 16)} → ${iso(b).slice(0, 16)}: ${total.toLocaleString("es")} actuaciones hasta acá`);
  }
  await con.run("drop table if exists graded");

  // Lo que quedó de más de siete días se va, aunque no haya entrado nada nuevo.
  for (let i = 0; i < nb; i++) top[i] = mergeTop(top[i], [], TOP_BAND, semana);
  for (const h of Object.keys(heroes)) {
    heroes[h] = mergeTop(heroes[h], [], TOP_HERO, semana);
    if (!heroes[h].length) delete heroes[h];
  }

  const cuentas = new Set<number>();
  for (const l of top) for (const r of l) cuentas.add(r.a);
  for (const l of Object.values(heroes)) for (const r of l) cuentas.add(r.a);
  const names = await steamNames([...cuentas]);
  for (const a of cuentas) if (!names[a] && prev?.names[a]) names[a] = prev.names[a];

  const out: WeeklyBestFile = {
    generatedAt: new Date().toISOString(),
    readTo: ahora,
    from: semana,
    bands: BANDS.map((b) => b.id),
    hist: { min: HIST_MIN, step: HIST_STEP, bins: HIST_BINS },
    top,
    heroes,
    days,
    names,
  };
  mkdirSync("../data", { recursive: true });
  writeFileSync(OUT, JSON.stringify(out));
  console.log(
    `mejores de la semana: ${total.toLocaleString("es")} actuaciones leídas desde ${iso(desde).slice(0, 16)}, ` +
      `${Object.keys(heroes).length} héroes, ${cuentas.size} jugadores (${((Date.now() - t0) / 1000).toFixed(0)} s)`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSnapshotBuild("weekly-best", main).catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
