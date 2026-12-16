import { useEffect, useMemo, useState } from "react";
import { useLang, useLocale } from "./i18n";
import { text } from "./localized";
import { heroImg, heroName } from "./deadlockReportData";
import GameImg from "./GameImg";
import { pickParams } from "./deadlockVsBand";
import type { SeasonPick } from "./deadlockSeasons";
import "./styles/deadlock-mycounters.css";

/**
 * Tus counters (2026-12-09), en la pestaña Héroes del perfil: contra qué
 * héroes te va peor y mejor **a vos**, no al promedio.
 *
 * `hero-counter-stats?account_id=` da, por cada héroe tuyo y cada rival,
 * partidas y victorias. Con `same_lane_filter=true` (la línea) cuenta sólo al
 * rival de tu línea; con `false` (la partida), a los seis rivales, así que cada
 * partida suma seis veces y el winrate base es el mismo. Sin `min_unix_timestamp`
 * la API mira sólo 30 días: siempre va el de la temporada elegida.
 *
 * Cada rival se compara contra **tu** winrate en esa vista, achicado hacia él
 * con 10 partidas de mentira (`K`): con 3 partidas, un 0-3 no te vuelve
 * "counter" de nadie. Una fila necesita `MIN` partidas.
 */

const API = "https://api.deadlock-api.com/v1/analytics/hero-counter-stats";
const K = 10;
const MIN = 5;
const TOP = 5;

interface Row {
  hero_id: number;
  enemy_hero_id: number;
  wins: number;
  matches_played: number;
}
type View = "lane" | "match";
/** Contra quién (rivales) o con quién (compañeros). */
type Side = "enemies" | "allies";
type State = { status: "loading" } | { status: "failed" } | { status: "ready"; rows: Row[] };

const memo = new Map<string, Promise<Row[]>>();
function load(accountId: number, view: View, pick: SeasonPick): Promise<Row[]> {
  const q = new URLSearchParams({
    account_id: String(accountId),
    min_matches: "1",
    same_lane_filter: String(view === "lane"),
    ...pickParams(pick),
  });
  const key = q.toString();
  let p = memo.get(key);
  if (!p) {
    p = fetch(`${API}?${q}`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<Row[]>;
    });
    p.catch(() => memo.delete(key));
    memo.set(key, p);
  }
  return p;
}

/**
 * Compañeros por héroe (2026-12-11): `hero-synergy-stats?account_id=` no dice
 * cuál de los dos héroes del par jugaste vos y corta por tiempo con las fechas
 * de la temporada, así que sale de la consulta en bloque de partidas con sólo
 * cuatro columnas por jugador (~1,2 KB por partida). Se arma con la misma forma
 * que los rivales —`enemy_hero_id` es el compañero— para reusar `counters`.
 * En "En la línea" cuenta sólo al compañero de tu línea (mismo `assigned_lane`).
 */
const BULK = "https://api.deadlock-api.com/v1/matches/metadata";
interface BulkPlayer {
  account_id: number;
  hero_id: number;
  team: string;
  assigned_lane?: number;
}
interface BulkMatch {
  winning_team?: string;
  players?: BulkPlayer[];
}
export function allyRows(matches: BulkMatch[], accountId: number, view: View): Row[] {
  const by = new Map<string, Row>();
  for (const m of matches) {
    const ps = m.players ?? [];
    const yo = ps.find((p) => p.account_id === accountId);
    if (!yo) continue;
    const gano = m.winning_team === yo.team ? 1 : 0;
    for (const p of ps) {
      if (p === yo || p.team !== yo.team) continue;
      if (view === "lane" && (!yo.assigned_lane || p.assigned_lane !== yo.assigned_lane)) continue;
      const key = `${yo.hero_id}:${p.hero_id}`;
      const r = by.get(key) ?? { hero_id: yo.hero_id, enemy_hero_id: p.hero_id, wins: 0, matches_played: 0 };
      r.wins += gano;
      r.matches_played += 1;
      by.set(key, r);
    }
  }
  return [...by.values()];
}

const bulkMemo = new Map<string, Promise<BulkMatch[]>>();
function loadAllies(accountId: number, view: View, pick: SeasonPick): Promise<Row[]> {
  const q = new URLSearchParams({
    account_ids: String(accountId),
    extra_player_columns: "hero_id,team,assigned_lane",
    game_mode: "normal",
    limit: "10000",
    ...pickParams(pick),
  });
  const key = q.toString();
  let p = bulkMemo.get(key);
  if (!p) {
    p = fetch(`${BULK}?${q}`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<BulkMatch[]>;
    });
    p.catch(() => bulkMemo.delete(key));
    bulkMemo.set(key, p);
  }
  return p.then((ms) => allyRows(ms, accountId, view));
}

const COPY = {
  en: {
    title: "With and against every hero",
    lead: "The heroes you do worst and best against, and next to, compared with your own win rate, not the average player's.",
    sides: { enemies: "Against", allies: "Alongside" },
    sidesFull: { enemies: "Enemy heroes.", allies: "Heroes on your team." },
    views: { lane: "In lane", match: "Whole match" },
    viewsFull: {
      lane: "Only the hero in your lane.",
      match: "Any of the other heroes.",
    },
    with: "With",
    allHeroes: "All your heroes",
    hard: "Hardest for you",
    easy: "You beat",
    allyHard: "Worst next to",
    allyEasy: "Best next to",
    record: (w: number, l: number) => `${w}–${l}`,
    vs: (wr: string) => `you win ${wr}`,
    base: (wr: string, n: number) => `Your win rate in this view: ${wr} over ${n.toLocaleString("en")} matchups.`,
    loading: "Loading your matchups…",
    failed: "Couldn't load your matchups. Try again in a minute.",
    none: `Not enough matches yet: each hero needs ${MIN}. Try "Whole match", all your heroes or every season.`,
    note: `Points against your own win rate. Fewer matches pull the number toward zero, so a short streak doesn't make a counter. At least ${MIN} matches per hero.`,
  },
  es: {
    title: "Con y contra cada héroe",
    lead: "Los héroes contra los que y junto a los que peor y mejor te va, comparados con tu propio porcentaje de victorias, no con el del jugador promedio.",
    sides: { enemies: "Contra", allies: "Con" },
    sidesFull: { enemies: "Héroes rivales.", allies: "Héroes de tu equipo." },
    views: { lane: "En la línea", match: "En la partida" },
    viewsFull: {
      lane: "Sólo el héroe de tu línea.",
      match: "Cualquiera de los otros héroes.",
    },
    with: "Con",
    allHeroes: "Todos tus héroes",
    hard: "Te cuestan",
    easy: "Les ganas",
    allyHard: "Peor te va con",
    allyEasy: "Mejor te va con",
    record: (w: number, l: number) => `${w}–${l}`,
    vs: (wr: string) => `ganas ${wr}`,
    base: (wr: string, n: number) => `Tu porcentaje de victorias en esta vista: ${wr} en ${n.toLocaleString("es-AR")} cruces.`,
    loading: "Cargando tus cruces…",
    failed: "No se pudieron cargar tus cruces. Prueba de nuevo en un minuto.",
    none: `Todavía no hay partidas suficientes: cada héroe necesita ${MIN}. Prueba "En la partida", todos tus héroes o todas las temporadas.`,
    note: `Puntos contra tu propio porcentaje de victorias. Con pocas partidas la cifra se acerca a cero, así una racha corta no hace un counter. Al menos ${MIN} partidas por héroe.`,
  },
};

interface Line {
  heroId: number;
  wins: number;
  matches: number;
  diff: number;
}

/** Junta por rival (o sólo con `hero`) y ordena por puntos contra tu base, ya achicados. */
export function counters(rows: Row[], hero: number | null): { base: number; total: number; lines: Line[] } {
  const by = new Map<number, { w: number; n: number }>();
  let w = 0;
  let n = 0;
  for (const r of rows) {
    if (hero !== null && r.hero_id !== hero) continue;
    const e = by.get(r.enemy_hero_id) ?? { w: 0, n: 0 };
    e.w += r.wins;
    e.n += r.matches_played;
    by.set(r.enemy_hero_id, e);
    w += r.wins;
    n += r.matches_played;
  }
  const base = n ? w / n : 0.5;
  const lines = [...by]
    .filter(([, e]) => e.n >= MIN)
    .map(([heroId, e]) => ({ heroId, wins: e.w, matches: e.n, diff: (e.w + K * base) / (e.n + K) - base }))
    .sort((a, b) => a.diff - b.diff);
  return { base, total: n, lines };
}

export default function DeadlockMyCountersCard({ accountId, pick }: { accountId: number; pick: SeasonPick }) {
  const { lang } = useLang();
  const locale = useLocale();
  const c = COPY[lang === "es" ? "es" : "en"];
  const [side, setSide] = useState<Side>("enemies");
  const [view, setView] = useState<View>("lane");
  const [hero, setHero] = useState<number | null>(null);
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let vivo = true;
    setState({ status: "loading" });
    (side === "allies" ? loadAllies(accountId, view, pick) : load(accountId, view, pick)).then(
      (rows) => vivo && setState({ status: "ready", rows }),
      () => vivo && setState({ status: "failed" })
    );
    return () => {
      vivo = false;
    };
  }, [accountId, side, view, pick]);

  const rows = state.status === "ready" ? state.rows : [];
  // Tus héroes, de más a menos jugados en esta vista, para el selector.
  const mios = useMemo(() => {
    const m = new Map<number, number>();
    for (const r of rows) m.set(r.hero_id, (m.get(r.hero_id) ?? 0) + r.matches_played);
    return [...m].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [rows]);
  useEffect(() => {
    if (hero !== null && rows.length && !mios.includes(hero)) setHero(null);
  }, [hero, mios, rows.length]);

  const { base, total, lines } = useMemo(() => counters(rows, hero), [rows, hero]);
  const duros = lines.filter((l) => l.diff < 0).slice(0, TOP);
  const faciles = lines
    .filter((l) => l.diff > 0)
    .slice(-TOP)
    .reverse();

  const pct = (v: number) => `${(v * 100).toLocaleString(locale, { maximumFractionDigits: 0 })} %`;
  const pts = (d: number) =>
    `${d > 0 ? "+" : "−"}${Math.abs(d * 100).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  const nombre = (id: number) => {
    const n = heroName(id);
    return n ? text(n, lang, "") : String(id);
  };

  const lista = (titulo: string, ls: Line[], tono: "down" | "up") => (
    <section className="dl-myc-col">
      <h3>{titulo}</h3>
      {ls.length === 0 ? (
        <p className="detail-note">—</p>
      ) : (
        <ol>
          {ls.map((l) => (
            <li key={l.heroId}>
              <GameImg src={heroImg(l.heroId) ?? ""} alt="" width={32} height={32} loading="lazy" decoding="async" />
              <span className="dl-myc-name">
                {nombre(l.heroId)}
                <span>
                  {c.record(l.wins, l.matches - l.wins)} · {c.vs(pct(l.wins / l.matches))}
                </span>
              </span>
              <b data-tone={tono}>{pts(l.diff)}</b>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  return (
    <div className="box dl-pcard dl-myc">
      <h2 className="box-title dl-pcard-title">{c.title}</h2>
      <p className="detail-note">{c.lead}</p>
      <div className="dl-myc-controls">
        <div className="dl-myc-seg" role="group">
          {(["enemies", "allies"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={side === v} title={c.sidesFull[v]} onClick={() => setSide(v)}>
              {c.sides[v]}
            </button>
          ))}
        </div>
        <div className="dl-myc-seg" role="group">
          {(["lane", "match"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} title={c.viewsFull[v]} onClick={() => setView(v)}>
              {c.views[v]}
            </button>
          ))}
        </div>
        {mios.length > 1 && (
          <label className="dl-myc-hero">
            <span>{c.with}</span>
            <select value={hero ?? ""} onChange={(e) => setHero(e.target.value ? Number(e.target.value) : null)}>
              <option value="">{c.allHeroes}</option>
              {mios.map((id) => (
                <option key={id} value={id}>
                  {nombre(id)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {state.status === "loading" && <p className="detail-note">{c.loading}</p>}
      {state.status === "failed" && <p className="detail-note">{c.failed}</p>}
      {state.status === "ready" && lines.length === 0 && <p className="detail-note">{c.none}</p>}
      {state.status === "ready" && lines.length > 0 && (
        <>
          <div className="dl-myc-cols">
            {lista(side === "allies" ? c.allyHard : c.hard, duros, "down")}
            {lista(side === "allies" ? c.allyEasy : c.easy, faciles, "up")}
          </div>
          <p className="dl-hp-note">{c.base(pct(base), total)}</p>
          <p className="dl-hp-note">{c.note}</p>
        </>
      )}
    </div>
  );
}
