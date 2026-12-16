import { useEffect, useMemo, useState } from "react";
import { useLang, useLocale } from "./i18n";
import { text } from "./localized";
import RouteLink from "./RouteLink";
import GameImg from "./GameImg";
import { heroImg, heroName } from "./deadlockReportData";
import { editions, lineText, loadEdition, type LoadedEdition, type Verdict } from "./deadlockNewsData";
import { NEWS_COPY } from "./newsCopy";
import type { HistoryRow } from "./deadlockMatch";
import type { Route } from "./route";
import "./styles/deadlock-patchheroes.css";

/**
 * El parche y tus héroes (2026-12-11), en la pestaña Héroes del perfil.
 *
 * Cruza tres cosas que ya tenemos por separado: qué le tocó a cada héroe en una
 * edición de Parches (`news/<fecha>.json`), cómo te fue a vos con ese héroe
 * antes y después (tu historial) y cómo le fue a todo el mundo en clasificatorias
 * la semana antes contra la semana después (`hero-stats` con fechas, en vivo).
 *
 * "Tus héroes" son los que jugaste en los 60 días antes del parche o después.
 */

const DAY = 86400;
const WEEK = 7 * DAY;
const BEFORE = 60 * DAY;
const TOP = 6;
const LINES = 3;

interface Global {
  before: Map<number, { w: number; n: number }>;
  after: Map<number, { w: number; n: number }>;
}

const memo = new Map<string, Promise<Map<number, { w: number; n: number }>>>();
function heroStats(from: number, to: number): Promise<Map<number, { w: number; n: number }>> {
  const q = new URLSearchParams({
    min_unix_timestamp: String(Math.floor(from)),
    max_unix_timestamp: String(Math.floor(to)),
    game_mode: "normal",
    match_mode: "Ranked",
  });
  const key = q.toString();
  let p = memo.get(key);
  if (!p) {
    p = fetch(`https://api.deadlock-api.com/v1/analytics/hero-stats?${key}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<{ hero_id: number; wins: number; matches: number }[]>;
      })
      .then((rows) => new Map(rows.map((r) => [r.hero_id, { w: r.wins, n: r.matches }])));
    p.catch(() => memo.delete(key));
    memo.set(key, p);
  }
  return p;
}

const COPY = {
  en: {
    title: "The patch and your heroes",
    lead: "What each patch changed on the heroes you play, how you did with them before and after, and how everyone did in ranked the week before and after.",
    patch: "Patch",
    none: "None of the heroes you played around this patch were changed.",
    noHistory: "No matches around this patch.",
    you: "You",
    everyone: "Everyone",
    before: "before",
    after: "after",
    record: (w: number, n: number) => `${w}–${n - w}`,
    more: (n: number) => `+${n} more changes`,
    open: "Read the patch",
    note: "Your win rate: 60 days before the patch against everything after it (until the next patch with hero changes). Everyone: ranked, the week before against the week after.",
    loading: "Loading…",
  },
  es: {
    title: "El parche y tus héroes",
    lead: "Qué cambió cada parche en los héroes que juegas, cómo te fue con ellos antes y después, y cómo le fue a todo el mundo en clasificatorias la semana antes y la semana después.",
    patch: "Parche",
    none: "Ninguno de los héroes que jugaste alrededor de este parche cambió.",
    noHistory: "No hay partidas alrededor de este parche.",
    you: "Vos",
    everyone: "Todos",
    before: "antes",
    after: "después",
    record: (w: number, n: number) => `${w}–${n - w}`,
    more: (n: number) => `+${n} cambios más`,
    open: "Ver el parche",
    note: "Tu porcentaje: 60 días antes del parche contra todo lo de después (hasta el próximo parche con cambios a héroes). Todos: clasificatorias, la semana antes contra la semana después.",
    loading: "Cargando…",
  },
};

/** Las ediciones con cambios a héroes, de la más nueva a la más vieja. */
const conHeroes = editions
  .filter((e) => e.score.nerf + e.score.buff + e.score.mixed + e.score.fix > 0)
  .sort((a, b) => b.date.localeCompare(a.date));

export interface PatchWindow {
  start: number;
  end: number;
}

/** Ganadas y jugadas con un héroe en una ventana. */
export function record(rows: HistoryRow[], heroId: number, from: number, to: number): { w: number; n: number } {
  let w = 0;
  let n = 0;
  for (const r of rows) {
    if (r.heroId !== heroId || r.startTime < from || r.startTime >= to) continue;
    n += 1;
    if (r.won) w += 1;
  }
  return { w, n };
}

export default function DeadlockPatchHeroesCard({
  rows,
  route,
  navigate,
}: {
  rows: HistoryRow[];
  route: Route;
  navigate: (r: Route) => void;
}) {
  const { lang } = useLang();
  const locale = useLocale();
  const c = COPY[lang === "es" ? "es" : "en"];
  const verdict = NEWS_COPY[lang].verdict;

  // Las ediciones en las que jugaste antes o después: las otras no dicen nada de vos.
  const opciones = useMemo(() => {
    return conHeroes.filter((e, i) => {
      const t = Date.parse(e.date) / 1000;
      const fin = i > 0 ? Date.parse(conHeroes[i - 1].date) / 1000 : Infinity;
      return rows.some((r) => r.startTime >= t - BEFORE && r.startTime < fin);
    });
  }, [rows]);
  const [slug, setSlug] = useState<string | null>(null);
  const actual = opciones.find((e) => e.slug === slug) ?? opciones[0] ?? null;

  const ventana: PatchWindow | null = useMemo(() => {
    if (!actual) return null;
    const i = conHeroes.indexOf(actual);
    const start = Date.parse(actual.date) / 1000;
    const end = i > 0 ? Date.parse(conHeroes[i - 1].date) / 1000 : Date.now() / 1000;
    return { start, end };
  }, [actual]);

  const [ed, setEd] = useState<LoadedEdition | null>(null);
  useEffect(() => {
    if (!actual) return;
    let vivo = true;
    setEd(null);
    loadEdition(actual.slug).then(
      (e) => vivo && setEd(e),
      () => undefined
    );
    return () => {
      vivo = false;
    };
  }, [actual]);

  const [global, setGlobal] = useState<Global | null>(null);
  useEffect(() => {
    if (!ventana) return;
    let vivo = true;
    setGlobal(null);
    const ahora = Date.now() / 1000;
    Promise.all([
      heroStats(ventana.start - WEEK, ventana.start),
      heroStats(ventana.start, Math.min(ventana.start + WEEK, ahora)),
    ]).then(
      ([before, after]) => vivo && setGlobal({ before, after }),
      () => undefined
    );
    return () => {
      vivo = false;
    };
  }, [ventana]);

  if (!actual || !ventana) return null;

  // Tus héroes alrededor del parche, de más a menos jugados, que el parche tocó.
  const jugados = new Map<number, number>();
  for (const r of rows) {
    if (r.startTime >= ventana.start - BEFORE && r.startTime < ventana.end) jugados.set(r.heroId, (jugados.get(r.heroId) ?? 0) + 1);
  }
  const cambios = ed
    ? ed.edition.heroes
        .filter((h) => jugados.has(h.heroId))
        .sort((a, b) => (jugados.get(b.heroId) ?? 0) - (jugados.get(a.heroId) ?? 0))
        .slice(0, TOP)
    : [];

  const pct = (v: { w: number; n: number } | undefined) =>
    v && v.n > 0 ? `${((v.w / v.n) * 100).toLocaleString(locale, { maximumFractionDigits: 0 })} %` : "—";
  const delta = (a?: { w: number; n: number }, b?: { w: number; n: number }) => {
    if (!a?.n || !b?.n) return null;
    const d = (b.w / b.n - a.w / a.n) * 100;
    return { d, s: `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d).toLocaleString(locale, { maximumFractionDigits: 1 })}` };
  };
  const nombre = (id: number) => {
    const n = heroName(id);
    return n ? text(n, lang, "") : String(id);
  };
  const fecha = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div className="box dl-pcard dl-ph">
      <h2 className="box-title dl-pcard-title">{c.title}</h2>
      <p className="detail-note">{c.lead}</p>
      <div className="dl-ph-controls">
        <label className="dl-ph-pick">
          <span>{c.patch}</span>
          <select value={actual.slug} onChange={(e) => setSlug(e.target.value)}>
            {opciones.map((e) => (
              <option key={e.slug} value={e.slug}>
                {fecha(e.date)}
              </option>
            ))}
          </select>
        </label>
        <RouteLink className="dl-ph-open" to={{ ...route, view: "deadlock", dlSection: "patches", detail: actual.slug }} onNavigate={navigate}>
          {c.open} →
        </RouteLink>
      </div>
      {!ed && <p className="detail-note">{c.loading}</p>}
      {ed && cambios.length === 0 && <p className="detail-note">{c.none}</p>}
      {ed && cambios.length > 0 && (
        <ul className="dl-ph-list">
          {cambios.map((h) => {
            const yoAntes = record(rows, h.heroId, ventana.start - BEFORE, ventana.start);
            const yoDespues = record(rows, h.heroId, ventana.start, ventana.end);
            const gA = global?.before.get(h.heroId);
            const gD = global?.after.get(h.heroId);
            const dYo = delta(yoAntes, yoDespues);
            const dTodos = delta(gA, gD);
            const lineas = h.groups.flatMap((g) => g.lines);
            return (
              <li key={h.heroId} className="dl-ph-hero">
                <div className="dl-ph-head">
                  <GameImg src={heroImg(h.heroId) ?? ""} alt="" width={40} height={40} loading="lazy" decoding="async" />
                  <span className="dl-ph-name">{nombre(h.heroId)}</span>
                  <span className={`dl-ph-verdict is-${h.verdict as Verdict}`}>{verdict[h.verdict]}</span>
                </div>
                <ul className="dl-ph-lines">
                  {lineas.slice(0, LINES).map((l) => (
                    <li key={l.src} data-dir={l.dir}>
                      {lineText(l, lang === "es" ? "es" : "en", ed.es)}
                    </li>
                  ))}
                  {lineas.length > LINES && <li className="dl-ph-more">{c.more(lineas.length - LINES)}</li>}
                </ul>
                <dl className="dl-ph-nums">
                  <div>
                    <dt>{c.you}</dt>
                    <dd>
                      {pct(yoAntes)} <span>{c.before}</span> → {pct(yoDespues)} <span>{c.after}</span>
                      {dYo && <b data-tone={dYo.d > 0 ? "up" : dYo.d < 0 ? "down" : undefined}>{dYo.s}</b>}
                      <small>
                        {c.record(yoAntes.w, yoAntes.n)} · {c.record(yoDespues.w, yoDespues.n)}
                      </small>
                    </dd>
                  </div>
                  <div>
                    <dt>{c.everyone}</dt>
                    <dd>
                      {global ? (
                        <>
                          {pct(gA)} <span>{c.before}</span> → {pct(gD)} <span>{c.after}</span>
                          {dTodos && <b data-tone={dTodos.d > 0 ? "up" : dTodos.d < 0 ? "down" : undefined}>{dTodos.s}</b>}
                        </>
                      ) : (
                        c.loading
                      )}
                    </dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ul>
      )}
      <p className="dl-hp-note">{c.note}</p>
    </div>
  );
}
