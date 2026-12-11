/**
 * La partida de Deadlock: de dónde sale y en qué se convierte.
 *
 * **El navegador le pega directo a `deadlock-api.com`, sin intermediario.** No
 * hay ninguna key que esconder: la API de Deadlock es pública, sin
 * autenticación, y contesta con `access-control-allow-origin: *` (verificado el
 * 2026-08-11). Un servidor propio en el medio sería una pieza más que se puede
 * caer para no ganar nada — y el límite por IP de ellos se cuenta por
 * visitante en vez de por un servidor nuestro, que es mejor para todos.
 *
 * Lo que llega es grande (1,2 MB por partida) y lo que se usa es poco, así que
 * `parseMatch` lo baja a lo mínimo antes de que nada más lo toque.
 */

import { parseReplay, type RawReplayInfo, type Replay } from "./deadlockReplay";
import { scoreOf, type RankPoint } from "./deadlockRankHistory";

const API = "https://api.deadlock-api.com/v1";

export type MatchErrorCode = "NOT_FOUND" | "RATE_LIMITED" | "UPSTREAM" | "NETWORK";

export class MatchError extends Error {
  constructor(readonly code: MatchErrorCode, message: string) {
    super(message);
  }
}

async function get<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}/${path}`);
  } catch {
    throw new MatchError("NETWORK", "no se pudo alcanzar deadlock-api");
  }
  if (res.status === 404) throw new MatchError("NOT_FOUND", `404 en ${path}`);
  if (res.status === 429) throw new MatchError("RATE_LIMITED", "429");
  if (!res.ok) throw new MatchError("UPSTREAM", `HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Una cuenta de Steam tal como la devuelve la búsqueda. */
export interface SteamAccount {
  accountId: number;
  name: string;
  avatar: string | null;
  country: string | null;
  recent: number;
  /**
   * El perfil público de Steam de esa persona.
   *
   * Lo devuelve el mismo endpoint (`profileurl`), así que no cuesta un pedido
   * más. Va como enlace saliente en el perfil: quien mira a un jugador de la
   * escalera suele querer ver quién es, y hoy tenía que buscarlo a mano.
   */
  steamUrl: string | null;
}

interface RawSteam {
  account_id: number;
  personaname: string;
  avatarfull?: string;
  avatarmedium?: string;
  avatar?: string;
  countrycode?: string | null;
  matches_played_last_30d?: number;
  profileurl?: string;
}

/**
 * Qué tan parecido es un nombre a lo buscado: 0 idéntico, 1 igual sin mirar
 * mayúsculas, 2 empieza igual, 3 lo contiene, 4 parecido (lo que la búsqueda
 * difusa de la API trae igual, como "Lotad" para "ZoTaD").
 */
export function nameMatch(name: string, query: string): number {
  const q = query.trim();
  if (name === q) return 0;
  const n = name.toLocaleLowerCase();
  const l = q.toLocaleLowerCase();
  if (n === l) return 1;
  if (n.startsWith(l)) return 2;
  if (n.includes(l)) return 3;
  return 4;
}

/**
 * El orden de los resultados: **primero el parecido del nombre**, y dentro de
 * cada nivel las partidas de los últimos treinta días, para que entre diez
 * "Lotad" salga primero el que juega.
 *
 * Hasta el 12/11 se ordenaba sólo por partidas, y quien buscaba su nombre
 * exacto con pocas partidas quedaba debajo de nombres parecidos y fuera de los
 * diez que se muestran.
 */
export function rankAccounts(accounts: SteamAccount[], query: string): SteamAccount[] {
  return accounts
    .map((a, i) => ({ a, i, m: nameMatch(a.name, query) }))
    .sort((x, y) => x.m - y.m || y.a.recent - x.a.recent || x.i - y.i)
    .map((x) => x.a);
}

/** Busca cuentas por nombre, ordenadas con `rankAccounts`. */
export async function searchAccounts(query: string): Promise<SteamAccount[]> {
  const raw = await get<RawSteam[]>(`players/steam-search?search_query=${encodeURIComponent(query)}`);
  const accounts = raw.map((r) => ({
    accountId: r.account_id,
    name: r.personaname,
    avatar: r.avatarmedium ?? r.avatar ?? null,
    country: r.countrycode ?? null,
    recent: r.matches_played_last_30d ?? 0,
    steamUrl: r.profileurl ?? null,
  }));
  return rankAccounts(accounts, query);
}

/** Una cuenta puntual, para poder dibujar el perfil de un link compartido. */
export async function fetchAccount(accountId: number): Promise<SteamAccount> {
  const r = await get<RawSteam | RawSteam[]>(`players/${accountId}/steam`);
  const one = Array.isArray(r) ? r[0] : r;
  if (!one) throw new MatchError("NOT_FOUND", "sin cuenta");
  return {
    accountId: one.account_id,
    name: one.personaname,
    avatar: one.avatarfull ?? one.avatarmedium ?? one.avatar ?? null,
    country: one.countrycode ?? null,
    recent: one.matches_played_last_30d ?? 0,
    steamUrl: one.profileurl ?? null,
  };
}

/**
 * Cuántas partidas de calibración pide Deadlock antes de destapar el rango.
 *
 * **Son ocho.** Medido el 2026-08-13 sobre once cuentas calibrando: para cada
 * una, el contador de su última clasificatoria menos uno, más las que le
 * faltaban al empezarla, da **8 en las once** — ver `PlayerRank.calibrationLeft`
 * para por qué va ese "menos uno". Se probó publicarlo como 9 y estaba mal.
 */
export const CALIBRATION_MATCHES = 8;

/** El rango actual de una cuenta, tal como lo cuenta el juego. */
export interface PlayerRank {
  /** `rango*10 + subnivel`. 0 mientras no haya rango. */
  badge: number;
  /**
   * Cuántas partidas de calibración le faltan **ahora**. Sólo importa mientras
   * `badge` sea 0.
   *
   * **La API no da este número: da el de antes de la última partida.** El campo
   * se llama `player_rank_initial_calibration_games`, y ese `initial` es literal
   * — como en sus hermanos del mismo bloque (`initial_display_rank`,
   * `initial_flat_progress`, `initial_win_streak`, verificado contra la racha
   * real), describe el estado **al empezar** esa partida, no al terminarla. Así
   * que las que faltan hoy son ese número menos uno.
   *
   * La prueba, sobre once cuentas: `(contador de esa partida − 1) + campo = 8`
   * en las once. El caso más limpio es el de quien lleva una sola calibración
   * —contador 1— y trae el campo en 8: antes de esa partida le faltaban las 8.
   *
   * **Se equivocó dos veces antes de quedar así.** Primero se leía como "cuántas
   * lleva", y una cuenta con 7 de 8 mostraba "2 de 8 · faltan 6" — el sitio le
   * decía que recién empezaba estando a una partida del rango, que es el "dice
   * que no tengo rango cuando ya terminé" que reportó ZoTaD. Después se
   * corrigió el sentido pero se tomó el número como si fuera el de ahora, y el
   * total se publicó como 9. **El nombre del campo era la pista las dos veces.**
   */
  calibrationLeft: number;
  /** Cuántas lleva jugadas, que es lo mismo dicho al derecho. */
  calibrationPlayed: number;
  /**
   * Si la cuenta está calibrando, que **no es lo mismo que `calibrationLeft > 0`**.
   *
   * Quien terminó las ocho y todavía no tiene insignia lleva 0 partidas por
   * delante y sigue calibrando; sin este campo aparte, esa persona vería
   * "todavía sin clasificatorias" justo el día que terminó de jugarlas.
   */
  calibrating: boolean;
  /** Lo que se movió el progreso en la última partida. Es el "LP" de Deadlock. */
  lastChange: number;
  /**
   * Los puntos acumulados después de la última clasificatoria
   * (`player_rank_final_flat_progress`). Cada subnivel son 1.000 y el sexto
   * 2.000: 44.370 es Arconte III con 370 adentro. `null` si no llegó.
   */
  progress: number | null;
  /** Victorias seguidas con que quedó: la de antes más uno si ganó la última, si no 0. */
  streak: number;
  /** Cuándo fue esa última clasificatoria, en segundos. 0 si no hay. */
  lastRankedAt: number;
}

/**
 * El rango, del endpoint que lo sabe.
 *
 * **No sale del historial, y eso está medido**: de las 461 partidas de una
 * cuenta real, **ninguna** trae `ranked_display_badge` distinto de cero. Leerlo
 * de ahí mostraría "sin rango" a todo el mundo para siempre. `players/{id}/rank`
 * además distingue las dos cosas que se ven igual: un 0 porque la cuenta está
 * calibrando y un 0 porque no jugó ranked.
 */
export async function fetchRank(accountId: number): Promise<PlayerRank> {
  const r = await get<{
    badge?: number;
    last_match?: {
      start_time?: number;
      player_rank_initial_calibration_games?: number;
      player_rank_desired_progress_change?: number;
      player_rank_final_flat_progress?: number;
      player_rank_initial_win_streak?: number;
    };
  }>(`players/${accountId}/rank`);
  /**
   * El `-1` es el corazón del asunto: el campo describe el estado ANTES de la
   * última partida, y esa partida ya se jugó. Se acota a [0, 8] para que una
   * cuenta ya calibrada —que trae el campo en 0— no produzca un "faltan −1".
   */
  const antes = r.last_match?.player_rank_initial_calibration_games ?? 0;
  const left = Math.min(CALIBRATION_MATCHES, Math.max(0, antes - 1));
  return {
    badge: r.badge ?? 0,
    calibrationLeft: left,
    calibrationPlayed: CALIBRATION_MATCHES - left,
    // Sin `last_match` la cuenta no jugó una sola clasificatoria: eso es "sin
    // rango", no "calibrando en cero".
    calibrating: antes > 0,
    lastChange: r.last_match?.player_rank_desired_progress_change ?? 0,
    progress: r.last_match?.player_rank_final_flat_progress ?? null,
    // La racha de la API es la de ANTES de la partida, como el resto del bloque.
    streak:
      (r.last_match?.player_rank_desired_progress_change ?? 0) > 0
        ? (r.last_match?.player_rank_initial_win_streak ?? 0) + 1
        : 0,
    lastRankedAt: r.last_match?.start_time ?? 0,
  };
}

/**
 * Los nombres de varias cuentas de una sola vez.
 *
 * **Un marcador sin nombres no es un marcador.** La metadata de la partida trae
 * `account_id` y nada más, así que sin esto los doce jugadores son doce números.
 * Se piden todos juntos —un pedido, ~90 KB— en vez de doce sueltos.
 *
 * Falla en silencio devolviendo lo que haya: quedarse sin nombres tiene que
 * costar los nombres, no el informe.
 */
export async function fetchNames(accountIds: number[]): Promise<Map<number, SteamAccount>> {
  const out = new Map<number, SteamAccount>();
  if (accountIds.length === 0) return out;
  try {
    const r = await get<RawSteam[]>(`players/steam?account_ids=${accountIds.join(",")}`);
    for (const s of r) {
      out.set(s.account_id, {
        accountId: s.account_id,
        name: s.personaname,
        steamUrl: s.profileurl ?? null,
        avatar: s.avatarmedium ?? s.avatar ?? null,
        country: s.countrycode ?? null,
        recent: s.matches_played_last_30d ?? 0,
      });
    }
  } catch {
    /* sin nombres, pero con informe */
  }
  return out;
}

/** Una fila del historial. Lo mínimo para elegir cuál abrir. */
export interface HistoryRow {
  matchId: number;
  heroId: number;
  won: boolean;
  kills: number;
  deaths: number;
  assists: number;
  netWorth: number;
  durationS: number;
  startTime: number;
  /** El badge que el juego le mostró al jugador esa partida. 0 = sin rango. */
  badge: number;
  /** Golpes de gracia rematados. Medido sobre 475 filas: 99,8% distinto de cero, mediana 174. */
  lastHits: number;
  /** Súbditos negados al rival. Medido sobre 475 filas: 82,9% distinto de cero, mediana 4. */
  denies: number;
  /** El modo de esa partida, tal como lo manda la API. Ver `RANKED_MODE`. */
  mode: number;
  /**
   * En qué mapa se jugó. Ver `BRAWL_GAME_MODE`.
   *
   * **Es un campo distinto de `mode`, y hacen falta los dos**: `match_mode` dice
   * si contó para el rango y `game_mode` dice qué se jugó. La pelea callejera es
   * siempre `match_mode` sin rango, así que sólo con `mode` no se puede separar
   * de una partida normal.
   */
  gameMode: number;
  /** El equipo del jugador (0 o 1). El Recap lo usa para leer el marcador de la pelea callejera. */
  team?: number;
  /** Rondas ganadas por cada equipo en la pelea callejera; `undefined` en los otros modos. */
  brawlScore?: [number, number];
  /** Si abandonó la partida. */
  abandoned?: boolean;
}

interface RawHistory {
  match_id: number;
  hero_id: number;
  match_result: number;
  player_team: number;
  player_kills: number;
  player_deaths: number;
  player_assists: number;
  net_worth: number;
  match_duration_s: number;
  start_time: number;
  match_mode: number;
  game_mode: number;
  ranked_display_badge?: number;
  last_hits?: number;
  denies?: number;
  brawl_score_team0?: number | null;
  brawl_score_team1?: number | null;
  abandoned_time_s?: number | null;
}

/**
 * El historial de una cuenta, de la más nueva a la más vieja.
 *
 * `match_result` es **el equipo que ganó**, no si ganó este jugador: hay que
 * compararlo contra `player_team`. Leerlo como un booleano da el resultado dado
 * vuelta para la mitad de las partidas, que es la clase de error que se ve bien
 * en una captura y está mal en la mitad de los casos.
 *
 * **Trae todo lo que la API contesta, sin cortar.** El pedido ya baja el
 * historial entero en una sola respuesta (475 filas medidas sobre la cuenta de
 * prueba); cortarlo acá tiraba 435 filas que no costaban nada de guardar, y
 * filtrar por un héroe poco jugado devolvía dos partidas de las cuarenta
 * visibles en vez de las veinte que existen de verdad. `limit` queda
 * disponible para quien de verdad quiera un tope.
 */
export async function fetchHistory(accountId: number, limit = Infinity): Promise<HistoryRow[]> {
  const raw = await get<RawHistory[]>(`players/${accountId}/match-history`);
  return raw
    .slice(0, limit)
    .map((r) => ({
      matchId: r.match_id,
      heroId: r.hero_id,
      won: r.match_result === r.player_team,
      kills: r.player_kills,
      deaths: r.player_deaths,
      assists: r.player_assists,
      netWorth: r.net_worth,
      durationS: r.match_duration_s,
      startTime: r.start_time,
      badge: r.ranked_display_badge ?? 0,
      lastHits: r.last_hits ?? 0,
      denies: r.denies ?? 0,
      mode: r.match_mode,
      gameMode: r.game_mode,
      team: r.player_team,
      brawlScore: r.brawl_score_team0 != null && r.brawl_score_team1 != null ? [r.brawl_score_team0, r.brawl_score_team1] : undefined,
      abandoned: (r.abandoned_time_s ?? 0) > 0,
    }));
}

/**
 * El modo de las partidas clasificatorias.
 *
 * **[asumido]**, sin documentación oficial: se dedujo de que el 4 es el único
 * modo donde aparece `ranked_calibration_match`, y de que las seis partidas
 * jugadas después del reset del 2026-07-30 lo traen todas. Ver el diseño.
 */
export const RANKED_MODE = 4;

/** La apertura de ranked, 2026-07-30 16:19 UTC, en segundos. */
export const RANKED_SINCE = Date.UTC(2026, 6, 30, 16, 19, 0) / 1000;

/**
 * El `game_mode` de la pelea callejera.
 *
 * **Medido, no leído de una tabla de enums**: el `GameMode` del OpenAPI es un
 * enum de strings (`normal`, `street_brawl`, …) y no dice qué número es cuál.
 * Sobre las 475 partidas de una cuenta real, las **42** filas con `game_mode` 4
 * son exactamente las que traen `brawl_score_team0/1` cargado, y ninguna de las
 * 433 con `game_mode` 1 lo trae. El marcador de rondas sólo existe en la pelea
 * callejera, así que el 4 es ese modo.
 */
export const BRAWL_GAME_MODE = 4;

/**
 * En qué modo mirar el perfil.
 *
 * **Los tres PARTEN el historial sin superponerse y sin dejar nada afuera**, que
 * es lo que hace que las cuentas cierren contra "todas". El orden importa: se
 * pregunta primero por la pelea callejera y después por las clasificatorias.
 *
 * `normal` es "ni una ni la otra", y eso incluye tres cosas que conviene saber
 * que están adentro: las sin clasificar de siempre, alguna partida contra bots
 * (1 de 475 en la cuenta medida) y **las de `match_mode` 4 anteriores al reset
 * del 2026-07-30** —40 en esa cuenta, de hasta 632 días antes, de una época en
 * la que ese modo significaba otra cosa—. Meterlas en "clasificatorias" sería
 * mezclar dos juegos distintos: no dan insignia ni cuentan para el rango de hoy.
 */
export type MatchScope = "all" | "ranked" | "normal" | "brawl";

export const MATCH_SCOPES: MatchScope[] = ["all", "ranked", "normal", "brawl"];

/** Si una partida entra en un modo. */
export function inScope(r: HistoryRow, scope: MatchScope): boolean {
  if (scope === "all") return true;
  const brawl = r.gameMode === BRAWL_GAME_MODE;
  if (scope === "brawl") return brawl;
  const ranked = !brawl && r.mode === RANKED_MODE && r.startTime >= RANKED_SINCE;
  return scope === "ranked" ? ranked : !brawl && !ranked;
}

export function scopeRows(rows: HistoryRow[], scope: MatchScope): HistoryRow[] {
  return scope === "all" ? rows : rows.filter((r) => inScope(r, scope));
}

/**
 * Cuántas partidas hay en cada modo.
 *
 * Va en las pastillas del filtro: **una opción que no dice cuántas tiene obliga
 * a apretarla para descubrir que está vacía.** Se recorre una sola vez y no
 * cuatro, que sobre 475 filas da igual pero deja la suma a la vista.
 */
export function scopeCounts(rows: HistoryRow[]): Record<MatchScope, number> {
  const out: Record<MatchScope, number> = { all: rows.length, ranked: 0, normal: 0, brawl: 0 };
  for (const r of rows) {
    if (r.gameMode === BRAWL_GAME_MODE) out.brawl++;
    else if (r.mode === RANKED_MODE && r.startTime >= RANKED_SINCE) out.ranked++;
    else out.normal++;
  }
  return out;
}

/**
 * Mínimo de partidas ranked para medir sólo sobre ellas.
 *
 * **[asumido]**: no sale de una medición —no hay con qué medirla todavía—, sino
 * de que 10 es la mitad de la ventana de `FORM_WINDOW` y el mínimo con el que
 * una racha no es anécdota. Revisar cuando haya cuentas con ranked de verdad.
 */
export const RANKED_MIN = 10;

/** La ventana de "forma reciente". */
export const FORM_WINDOW = 20;

export interface Corpus {
  /** Las filas sobre las que se mide, de la más nueva a la más vieja. */
  rows: HistoryRow[];
  /** true = no había ranked suficiente y se está midiendo sobre todas. */
  fallback: boolean;
  /** Cuántas ranked posteriores al reset se encontraron, se use o no ese camino. */
  ranked: number;
  /** Qué modo está mirando el perfil, para que el pie diga la verdad. */
  scope: MatchScope;
}

/**
 * Elige sobre qué filas medir la racha y la forma: mismo mecanismo que ya usa
 * la tier list para publicar una banda con muestra (`ON_FALLBACK_BAND`).
 *
 * **El modo 4 anterior al reset no cuenta nunca, ni en el camino de
 * respaldo.** Medido: hay 40 filas modo 4 de hasta 632 días antes del reset,
 * de una época del juego donde ese modo significaba otra cosa. Por eso el
 * corte exige el modo Y la fecha, no uno de los dos.
 *
 * **Con un modo elegido a mano no hay elección que hacer: manda el modo.** El
 * respaldo automático existe para cuando nadie dijo nada; si el visitante pidió
 * pelea callejera, medir sobre "todas porque hay pocas clasificatorias" sería
 * contestarle otra pregunta.
 */
export function rankedCorpus(rows: HistoryRow[], scope: MatchScope = "all"): Corpus {
  const ranked = rows.filter((r) => inScope(r, "ranked"));
  if (scope !== "all") {
    return { rows: scopeRows(rows, scope), fallback: false, ranked: ranked.length, scope };
  }
  if (ranked.length < RANKED_MIN) {
    return { rows: [...rows], fallback: true, ranked: ranked.length, scope: "all" };
  }
  return { rows: ranked, fallback: false, ranked: ranked.length, scope: "all" };
}

export interface Streak {
  length: number;
  won: boolean;
}

/**
 * La racha actual, contando desde la partida más reciente.
 *
 * Menos de dos partidas seguidas no es una racha: "1 victoria seguida" es la
 * última partida, no una tendencia.
 */
export function streakOf(rows: HistoryRow[]): Streak | null {
  if (rows.length === 0) return null;
  const won = rows[0].won;
  let length = 0;
  for (const r of rows) {
    if (r.won !== won) break;
    length++;
  }
  return length < 2 ? null : { length, won };
}

export interface Form {
  wins: number;
  losses: number;
  /** Un booleano por partida, la más reciente primero. Nunca se rellena. */
  results: boolean[];
}

/**
 * El resultado de las últimas `n` partidas del corpus.
 *
 * Con menos filas que la ventana, se informa lo que hay: no se rellena hasta
 * `n` con partidas que no se jugaron.
 */
export function formOf(rows: HistoryRow[], n: number = FORM_WINDOW): Form | null {
  if (rows.length === 0) return null;
  const results = rows.slice(0, n).map((r) => r.won);
  const wins = results.filter(Boolean).length;
  return { wins, losses: results.length - wins, results };
}

/** El resumen de un jugador sobre las partidas que trajo el historial. */
export interface PlayerSummary {
  matches: number;
  wins: number;
  winRate: number;
  kills: number;
  deaths: number;
  assists: number;
  /** (muertes + asistencias) / muertes, con las muertes en cero tratadas como una. */
  kda: number;
  netWorth: number;
  /** Almas por minuto, que es lo comparable entre partidas de distinto largo. */
  soulsPerMin: number;
  /** Golpes de gracia rematados, promedio por partida. */
  lastHits: number;
  /** Súbditos negados al rival, promedio por partida. */
  denies: number;
  /** El badge más reciente que no sea cero. 0 si ninguna partida lo trae. */
  badge: number;
  /** Los héroes más jugados, del más al menos. */
  heroes: { heroId: number; matches: number; wins: number }[];
}

/**
 * El resumen del perfil, calculado sobre lo que ya se bajó.
 *
 * **No pide un endpoint más**: sale del mismo historial que dibuja la lista. La
 * API tiene `players/hero-stats` con la carrera entera, pero eso contesta otra
 * pregunta —cómo jugaste siempre— y acá lo que se muestra es cómo venís.
 *
 * El badge sale de la partida más reciente que traiga uno **distinto de cero**:
 * desde el reset del 2026-07-30 una partida sin rango trae 0, y 0 no es Obscurus
 * —es "todavía no calibró"—. Ver `deadlock-ranked-y-reset`.
 */
export function summarize(rows: HistoryRow[]): PlayerSummary | null {
  if (rows.length === 0) return null;
  const n = rows.length;
  const suma = (f: (r: HistoryRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  const wins = rows.filter((r) => r.won).length;
  const deaths = suma((r) => r.deaths) / n;
  const kills = suma((r) => r.kills) / n;
  const assists = suma((r) => r.assists) / n;

  const porHeroe = new Map<number, { heroId: number; matches: number; wins: number }>();
  for (const r of rows) {
    const h = porHeroe.get(r.heroId) ?? { heroId: r.heroId, matches: 0, wins: 0 };
    h.matches++;
    if (r.won) h.wins++;
    porHeroe.set(r.heroId, h);
  }

  return {
    matches: n,
    wins,
    winRate: wins / n,
    kills,
    deaths,
    assists,
    kda: (kills + assists) / Math.max(1, deaths),
    netWorth: suma((r) => r.netWorth) / n,
    soulsPerMin: suma((r) => r.netWorth) / Math.max(1, suma((r) => r.durationS) / 60),
    lastHits: suma((r) => r.lastHits) / n,
    denies: suma((r) => r.denies) / n,
    badge: rows.find((r) => r.badge > 0)?.badge ?? 0,
    heroes: [...porHeroe.values()].sort((a, b) => b.matches - a.matches || b.wins - a.wins),
  };
}

/**
 * El rango partida por partida, sacado del historial.
 *
 * **`mmr-history` murió el 2026-11-05** (404, sin aviso, como `/players/mmr` el
 * 4/11). Hoy cada fila de `match-history` trae `ranked_display_badge`, el rango
 * con que se jugó esa clasificatoria: medido sobre una cuenta del top, 587
 * clasificatorias con rango de 3.128 partidas. Sale del mismo pedido que el
 * historial, así que es uno menos por perfil. Alimenta las marcas de ascenso
 * del historial (`rankSteps`), el gráfico de rango (`trailOf`) y los picos.
 *
 * Hasta el 4/11 este campo venía en 0 (medido en 475 filas el 2026-08-13).
 */
export function rankSeriesOf(rows: HistoryRow[]): RankPoint[] {
  return rows
    .filter((r) => r.badge > 0 && r.mode === RANKED_MODE)
    .map((r) => ({ matchId: r.matchId, startTime: r.startTime, badge: r.badge, score: scoreOf(r.badge) }))
    .sort((a, b) => a.startTime - b.startTime);
}


/** Una compra: qué, cuándo, y si dejó de estar. */
export interface Purchase {
  itemId: number;
  /** Segundo de partida en que se compró. */
  buyS: number;
  /** Segundo en que dejó de tenerlo, 0 si lo terminó con él. Mejorar también cuenta. */
  soldS: number;
  /** La habilidad a la que se imbuyó, 0 si a ninguna. */
  imbued: number;
}

/** Un punto de la partida: cuántas almas llevaba ese jugador en ese segundo. */
export interface SoulPoint {
  t: number;
  netWorth: number;
}

/**
 * Las almas de un jugador en un segundo cualquiera.
 *
 * La partida trae el patrimonio muestreado cada ~4 minutos. Entre dos muestras
 * se interpola en línea recta (y desde cero hasta la primera): así la lectura
 * acompaña al puntero en vez de saltar de muestra en muestra.
 */
export function soulsAt(p: MatchPlayer, t: number): number {
  let prev = { t: 0, netWorth: 0 };
  for (const s of p.souls) {
    if (t <= s.t) return prev.netWorth + ((t - prev.t) / (s.t - prev.t)) * (s.netWorth - prev.netWorth);
    prev = s;
  }
  return prev.netWorth;
}

export interface MatchPlayer {
  accountId: number;
  slot: number;
  heroId: number;
  team: number;
  won: boolean;
  kills: number;
  deaths: number;
  assists: number;
  netWorth: number;
  level: number;
  /** Daño a héroes al terminar. */
  damage: number;
  /** Daño a objetivos al terminar. */
  boss: number;
  /** Curación repartida al terminar, propia y a compañeros. */
  healing: number;
  /** Cuántos puntos de habilidad llegó a gastar. */
  abilityPoints: number;
  /** El carril que le tocó, si la partida lo trae. */
  lane: number;
  purchases: Purchase[];
  /**
   * La curva de patrimonio, muestreada cada ~4 minutos.
   *
   * Viene en la misma metadata que todo lo demás, así que dibujarla no cuesta
   * un pedido más: es la serie `stats` que ya se lee para sacar el daño final.
   */
  souls: SoulPoint[];
  /** Cuánto daño le hizo cada rival, por `slot`. */
  damageFrom: Map<number, number>;
  /** Cada muerte: el segundo y quién lo mató (`slot`, 0 si nadie). Para las peleas. */
  deathsAt: { t: number; killer: number }[];
  /**
   * Las muestras crudas de `stats` (cada 3 minutos hasta el 15, después cada 5),
   * acumuladas. La línea lee la de ~9 minutos; "Todas las cifras", la última.
   */
  samples: Record<string, number>[];
  lastHits: number;
  denies: number;
}

export interface ParsedMatch {
  matchId: number;
  durationS: number;
  startTime: number;
  winningTeam: number;
  /** El promedio de rango de la sala, `rango*10 + subnivel`. 0 si no lo trae. */
  badge: number;
  players: MatchPlayer[];
  /** Los jefes del medio: cuándo cayó y qué equipo se llevó el premio. */
  midBoss: { t: number; team: number }[];
  /** Posiciones segundo a segundo, muertes y estructuras. `null` si la partida no las trae. */
  replay: Replay | null;
}

interface RawPlayer {
  account_id: number;
  player_slot: number;
  hero_id: number;
  team: number;
  kills: number;
  deaths: number;
  assists: number;
  net_worth: number;
  level: number;
  ability_points?: number;
  assigned_lane?: number;
  last_hits?: number;
  denies?: number;
  death_details?: { game_time_s: number; killer_player_slot?: number }[];
  items?: { item_id: number; game_time_s: number; sold_time_s?: number; imbued_ability_id?: number }[];
  stats?: Record<string, number>[];
}

interface RawMatch {
  match_info: {
    match_id: number;
    duration_s: number;
    start_time: number;
    winning_team: number;
    average_badge_team0?: number;
    average_badge_team1?: number;
    players: RawPlayer[];
    mid_boss?: { team_claimed?: number; destroyed_time_s?: number }[];
    damage_matrix?: {
      damage_dealers?: {
        dealer_player_slot: number;
        damage_sources?: { damage_to_players?: { target_player_slot: number; damage: number[] }[] }[];
      }[];
    };
  };
}

/** El último valor de una serie acumulada, que es el total al terminar. */
const last = (rows: Record<string, number>[] | undefined, key: string): number => {
  if (!rows || rows.length === 0) return 0;
  return Number(rows[rows.length - 1]?.[key] ?? 0);
};

/**
 * Reduce la metadata cruda a lo que el informe usa.
 *
 * **El `game_time_s` de una compra puede venir envuelto.** Es UINTEGER del lado
 * del snapshot y una compra anterior al reloj —en la pantalla de picks— aparece
 * como ~2^32 en vez de negativa. Se descartan las que caen fuera de las seis
 * horas, que no existen como partida.
 */
export function parseMatch(raw: RawMatch): ParsedMatch {
  const mi = raw.match_info;
  const desde = new Map<number, Map<number, number>>();

  for (const d of mi.damage_matrix?.damage_dealers ?? []) {
    for (const s of d.damage_sources ?? []) {
      for (const t of s.damage_to_players ?? []) {
        const serie = t.damage ?? [];
        if (serie.length === 0) continue;
        const porVictima = desde.get(t.target_player_slot) ?? new Map<number, number>();
        // Las series son acumuladas: el último punto es el total de esa fuente.
        porVictima.set(d.dealer_player_slot, (porVictima.get(d.dealer_player_slot) ?? 0) + serie[serie.length - 1]);
        desde.set(t.target_player_slot, porVictima);
      }
    }
  }

  const players = mi.players.map((p) => ({
    accountId: p.account_id,
    slot: p.player_slot,
    heroId: p.hero_id,
    team: p.team,
    won: p.team === mi.winning_team,
    kills: p.kills ?? 0,
    deaths: p.deaths ?? 0,
    assists: p.assists ?? 0,
    netWorth: p.net_worth ?? 0,
    level: p.level ?? 0,
    damage: last(p.stats, "player_damage"),
    boss: last(p.stats, "boss_damage"),
    // player_healing ya incluye lo que cura a los compañeros (teammate_healing): sumarlos lo contaba dos veces.
    healing: last(p.stats, "player_healing"),
    abilityPoints: p.ability_points ?? 0,
    lane: p.assigned_lane ?? 0,
    purchases: (p.items ?? [])
      .filter((i) => i.item_id > 0 && i.game_time_s >= 0 && i.game_time_s <= 21_600)
      .map((i) => ({
        itemId: i.item_id,
        buyS: i.game_time_s,
        soldS: i.sold_time_s ?? 0,
        imbued: i.imbued_ability_id ?? 0,
      }))
      .sort((a, b) => a.buyS - b.buyS),
    souls: (p.stats ?? [])
      .map((s) => ({ t: Number(s.time_stamp_s ?? 0), netWorth: Number(s.net_worth ?? 0) }))
      .filter((s) => s.t > 0),
    damageFrom: desde.get(p.player_slot) ?? new Map<number, number>(),
    deathsAt: (p.death_details ?? [])
      .map((d) => ({ t: d.game_time_s, killer: d.killer_player_slot ?? 0 }))
      .filter((d) => d.t >= 0 && d.t <= 21_600),
    samples: (p.stats ?? []).filter((s) => Number(s.time_stamp_s ?? 0) > 0),
    lastHits: p.last_hits ?? 0,
    denies: p.denies ?? 0,
  }));

  return {
    matchId: mi.match_id,
    durationS: mi.duration_s,
    startTime: mi.start_time,
    winningTeam: mi.winning_team,
    // Se promedian **los que vinieron**: uno de los dos equipos puede llegar en
    // cero, y dividir siempre por dos convertiría un Oráculo en un Ritualista.
    badge: (() => {
      const b = [mi.average_badge_team0 ?? 0, mi.average_badge_team1 ?? 0].filter((x) => x > 0);
      return b.length === 0 ? 0 : Math.round(b.reduce((a, x) => a + x, 0) / b.length);
    })(),
    players,
    midBoss: (mi.mid_boss ?? [])
      .filter((b) => (b.destroyed_time_s ?? 0) > 0)
      .map((b) => ({ t: b.destroyed_time_s ?? 0, team: b.team_claimed ?? -1 })),
    replay: parseReplay(mi as unknown as RawReplayInfo),
  };
}

export async function fetchMatch(matchId: number): Promise<ParsedMatch> {
  return parseMatch(await get<RawMatch>(`matches/${matchId}/metadata`));
}

/** Una fila de la matriz de una partida: quién, a quién, de qué fuente y cuánto. */
export interface MatrixRow {
  /** damage, healing, regen, crowd_control, mitigated_by_source, heal_prevented. */
  stat: string;
  source: string;
  from: number;
  to: number;
  value: number;
}

/**
 * La matriz de daño por fuente de una partida (habilidad, arma, objeto).
 *
 * No viene en `matches/<id>/metadata`, que es lo que baja `fetchMatch`: sale de
 * la consulta en bloque con `include_player_damage_matrix` (desde el 2026-12-03),
 * que la trae ya plana y con nombres internos. Pesa ~200 KB, por eso se pide
 * sólo al abrir la pestaña "Daño". Las sumas por categoría ("Ability",
 * "Bullet"…) repiten el detalle y se descartan.
 */
const CATEGORIAS = new Set(["Ability", "Bullet", "Melee", "Misc", "UnknownAbility"]);

export async function fetchMatrix(matchId: number): Promise<MatrixRow[]> {
  type Raw = {
    players: {
      player_slot: number;
      damage_matrix?: { stat_type: string; source: string; dealer_slot: number; target_slot: number; value: number }[];
    }[];
  }[];
  const raw = await get<Raw>(`matches/metadata?match_ids=${matchId}&include_player_damage_matrix=true`);
  const m = raw[0];
  if (!m) throw new MatchError("NOT_FOUND", `sin matriz para ${matchId}`);
  const out: MatrixRow[] = [];
  for (const p of m.players) {
    for (const d of p.damage_matrix ?? []) {
      // Cada jugador trae lo que hizo él; lo que viene de "0" es del mundo y se repite.
      if (d.dealer_slot !== p.player_slot || !d.value) continue;
      if (CATEGORIAS.has(d.source)) continue;
      out.push({ stat: d.stat_type, source: d.source, from: d.dealer_slot, to: d.target_slot, value: d.value });
    }
  }
  return out;
}
