import SectionHead from "./SectionHead";
import RouteLink from "./RouteLink";
import GameImg from "./GameImg";
import DeadlockYouBox from "./DeadlockYouBox";
import { heroes as heroSlugs } from "./deadlockSlugs";
import { useLang, useLocale, type Lang } from "./i18n";
import { text } from "./localized";
import { useCopy } from "./deadlockCopy";
import { catalog } from "./deadlockData";
import { heroImg, heroName } from "./deadlockReportData";
import { QUESTION_SLUGS, QUESTION_TEXT, isQuestionSlug, type QuestionSlug } from "./deadlockQuestionSlugs";
import questionsJson from "@deadlock/questions.json";
import type { Route } from "./route";

/** A dónde lleva cada héroe de las listas y la tabla: su ficha (2026-12-16; antes no llevaban a ningún lado). */
interface Nav {
  hero: (id: number) => Route | null;
  navigate: (r: Route) => void;
}

function HeroLink({ id, nav, className, children }: { id: number; nav: Nav; className?: string; children: React.ReactNode }) {
  const to = nav.hero(id);
  return to ? (
    <RouteLink className={className} to={to} onNavigate={nav.navigate}>
      {children}
    </RouteLink>
  ) : (
    <span className={className}>{children}</span>
  );
}
import "./styles/deadlock-questions.css";

/**
 * Preguntas con datos (2026-12-11): una página por pregunta concreta de
 * Deadlock, con la respuesta arriba, el gráfico y la tabla de donde sale.
 * Los datos los arma `games/deadlock/pipeline/src/questions.ts` una vez por día
 * (clasificatorias, dos semanas). Gráficos en HTML y CSS, nunca texto en SVG.
 */

type Cell = [number, number];
interface QuestionsFile {
  generatedAt: string;
  from: string;
  to: string;
  mastery: { buckets: number[]; all: Cell[]; heroes: Record<string, Cell[]> };
  longGames: { heroes: Record<string, [Cell, Cell, Cell]>; all: [Cell, Cell, Cell] };
  highRank: { heroes: Record<string, Cell[]> };
  byRank: {
    tiers: { tier: number; matches: number; durationS: number; kills: number; deaths: number; netWorth: number; accuracy: number; damage: number }[];
  };
}
const DATA = questionsJson as unknown as QuestionsFile;

/** Partidas mínimas de cada lado para que un héroe entre en una comparación. */
const MIN = 1500;
const TOP = 6;

const wr = (c: Cell | undefined) => (c && c[1] > 0 ? c[0] / c[1] : NaN);
const sum = (cs: Cell[]): Cell => cs.reduce<Cell>((a, c) => [a[0] + c[0], a[1] + c[1]], [0, 0]);

interface Compare {
  heroId: number;
  a: Cell;
  b: Cell;
  /** Puntos de winrate de `b` contra `a`. */
  diff: number;
}

/** Héroes con su lado A y B, ordenados de más a menos ganancia. */
function compare(entries: [string, Cell, Cell][]): Compare[] {
  return entries
    .filter(([id, a, b]) => heroName(Number(id)) && a[1] >= MIN && b[1] >= MIN)
    .map(([id, a, b]) => ({ heroId: Number(id), a, b, diff: (wr(b) - wr(a)) * 100 }))
    .sort((x, y) => y.diff - x.diff);
}

const MASTERY_NEW = (cs: Cell[]) => sum(cs.slice(0, 2)); // 1–24 partidas con el héroe
const MASTERY_OLD = (cs: Cell[]) => sum(cs.slice(4)); // 100 o más

export const masteryRows = (): Compare[] =>
  compare(Object.entries(DATA.mastery.heroes).map(([id, cs]) => [id, MASTERY_NEW(cs), MASTERY_OLD(cs)]));
export const longRows = (): Compare[] => compare(Object.entries(DATA.longGames.heroes).map(([id, cs]) => [id, cs[0], cs[2]]));
const LOW = (cs: Cell[]) => sum(cs.slice(0, 4)); // Iniciado a Centinela
const HIGH = (cs: Cell[]) => sum(cs.slice(8)); // Phantom para arriba
export const rankRows = (): Compare[] => compare(Object.entries(DATA.highRank.heroes).map(([id, cs]) => [id, LOW(cs), HIGH(cs)]));

const COPY = {
  en: {
    title: "Deadlock",
    titleBreak: " questions",
    lead: "Straight questions about Deadlock, answered with ranked matches from the last two weeks. Each one with its chart and the numbers behind it.",
    sample: (from: string, to: string) => `Ranked · ${from} → ${to} · updated daily`,
    all: "All questions",
    answer: "Short answer",
    q: {
      "how-many-games-to-master-a-hero": {
        answer: (n1: string, n2: string, peak: string) =>
          `Players with fewer than 10 games on a hero win ${n1}; by 25–49 games they're at ${n2}, and it tops out around ${peak}. After about 50 games the hero is learned: more games barely move it.`,
        chart: "Win rate by games played on the hero (whole career)",
        bucket: (a: number, b: number | null) => (b ? `${a}–${b - 1}` : `${a}+`),
        up: "Hardest to learn",
        upLead: "The biggest jump from the first 25 games to 100+.",
        down: "Pick up and play",
        downLead: "The smallest jump: new players already do fine.",
        colA: "First 25",
        colB: "100+",
      },
      "which-heroes-win-long-games": {
        answer: (best: string, worst: string) =>
          `${best} gains the most when the game goes past 35 minutes; ${worst} is the one that wants it over before 25.`,
        chart: "",
        up: "Scale into late game",
        upLead: "Win more in games over 35 minutes than under 25.",
        down: "Want it short",
        downLead: "Win more in games under 25 minutes.",
        colA: "< 25 min",
        colB: "> 35 min",
      },
      "which-heroes-are-better-at-high-rank": {
        answer: (best: string, worst: string) =>
          `${best} is the hero that improves the most from low rank to Phantom+; ${worst} is the one that does best in low rank and drops the most up high.`,
        chart: "",
        up: "Better up high",
        upLead: "Win more in Phantom and above than in Sentinel and below.",
        down: "Better down low",
        downLead: "Win more in Sentinel and below.",
        colA: "Sentinel −",
        colB: "Phantom +",
      },
      "how-games-change-by-rank": {
        answer: (low: string, high: string, accLow: string, accHigh: string) =>
          `A game averages ${low} in Initiate and ${high} in Eternus, and accuracy goes from ${accLow} to ${accHigh}.`,
        chart: "Average per player, per game",
        cols: { tier: "Rank", duration: "Length", kills: "Kills", deaths: "Deaths", netWorth: "Souls", accuracy: "Accuracy", damage: "Hero damage" },
      },
    },
    comebacks: {
      title: "Lose the lane, lose the game?",
      short: "How often a team wins by how many souls ahead or behind it was at each minute of a ranked match.",
    },
    hero: "Hero",
    diff: "Change",
    table: "Every hero",
    games: (n: string) => `${n} games`,
    note: `Only heroes with at least ${MIN.toLocaleString("en")} games on each side. "Games" are player games: each match counts once per player.`,
  },
  es: {
    title: "Preguntas",
    titleBreak: " de Deadlock",
    lead: "Preguntas concretas sobre Deadlock, contestadas con las partidas clasificatorias de las últimas dos semanas. Cada una con su gráfico y los números de donde sale.",
    sample: (from: string, to: string) => `Clasificatorias · ${from} → ${to} · se actualiza todos los días`,
    all: "Todas las preguntas",
    answer: "Respuesta corta",
    q: {
      "how-many-games-to-master-a-hero": {
        answer: (n1: string, n2: string, peak: string) =>
          `Con menos de 10 partidas con un héroe, los jugadores ganan el ${n1}; entre las 25 y las 49 ya están en ${n2}, y el techo anda por ${peak}. Pasadas unas 50 partidas el héroe está aprendido: jugar más casi no lo mueve.`,
        chart: "Porcentaje de victorias según partidas con el héroe (en toda la carrera)",
        bucket: (a: number, b: number | null) => (b ? `${a}–${b - 1}` : `${a}+`),
        up: "Los más difíciles de aprender",
        upLead: "El salto más grande entre las primeras 25 partidas y las 100 o más.",
        down: "Agarrar y jugar",
        downLead: "El salto más chico: a los nuevos ya les va bien.",
        colA: "Primeras 25",
        colB: "100+",
      },
      "which-heroes-win-long-games": {
        answer: (best: string, worst: string) =>
          `${best} es el que más gana cuando la partida pasa de los 35 minutos; ${worst} es el que la quiere terminada antes de los 25.`,
        chart: "",
        up: "Escalan hacia el final",
        upLead: "Ganan más en partidas de más de 35 minutos que en las de menos de 25.",
        down: "La quieren corta",
        downLead: "Ganan más en partidas de menos de 25 minutos.",
        colA: "< 25 min",
        colB: "> 35 min",
      },
      "which-heroes-are-better-at-high-rank": {
        answer: (best: string, worst: string) =>
          `${best} es el héroe que más mejora de rangos bajos a Fantasma+; ${worst} es el que mejor anda abajo y más cae arriba.`,
        chart: "",
        up: "Mejores arriba",
        upLead: "Ganan más en Fantasma para arriba que en Centinela para abajo.",
        down: "Mejores abajo",
        downLead: "Ganan más en Centinela para abajo.",
        colA: "Centinela −",
        colB: "Fantasma +",
      },
      "how-games-change-by-rank": {
        answer: (low: string, high: string, accLow: string, accHigh: string) =>
          `Una partida dura en promedio ${low} en Iniciado y ${high} en Eterno, y la puntería pasa de ${accLow} a ${accHigh}.`,
        chart: "Promedio por jugador y por partida",
        cols: { tier: "Rango", duration: "Duración", kills: "Bajas", deaths: "Muertes", netWorth: "Almas", accuracy: "Puntería", damage: "Daño a héroes" },
      },
    },
    comebacks: {
      title: "¿Pierdes la línea, pierdes la partida?",
      short: "Cuántas veces gana un equipo según cuántas almas de ventaja o de desventaja llevaba en cada minuto de una clasificatoria.",
    },
    hero: "Héroe",
    diff: "Cambio",
    table: "Todos los héroes",
    games: (n: string) => `${n} partidas`,
    note: `Sólo héroes con al menos ${MIN.toLocaleString("es-AR")} partidas de cada lado. Las "partidas" son de jugador: cada partida cuenta una vez por jugador.`,
  },
};
type Copy = (typeof COPY)["en"];

const heroLabel = (id: number, lang: Lang) => {
  const n = heroName(id);
  return n ? text(n, lang, "") : String(id);
};

function Bars({ rows, locale }: { rows: { label: string; value: number; sub?: string }[]; locale: string }) {
  const max = Math.max(...rows.map((r) => r.value));
  const min = Math.min(...rows.map((r) => r.value));
  // El eje arranca un poco abajo del mínimo: los porcentajes viven entre 40 y 55.
  const piso = Math.max(0, Math.floor((min - 0.03) * 20) / 20);
  return (
    <div className="dl-qs-bars" role="img">
      {rows.map((r) => (
        <div className="dl-qs-bar" key={r.label}>
          <span className="dl-qs-bar-val">{(r.value * 100).toLocaleString(locale, { maximumFractionDigits: 1 })} %</span>
          <span className="dl-qs-bar-col" style={{ height: `${Math.max(4, ((r.value - piso) / (max - piso)) * 100)}%` }} />
          <span className="dl-qs-bar-label">{r.label}</span>
          {r.sub && <span className="dl-qs-bar-sub">{r.sub}</span>}
        </div>
      ))}
    </div>
  );
}

function CompareView({ rows, q, c, lang, locale, nav }: { rows: Compare[]; q: Copy["q"]["which-heroes-win-long-games"]; c: Copy; lang: Lang; locale: string; nav: Nav }) {
  const pct = (cell: Cell) => `${(wr(cell) * 100).toLocaleString(locale, { maximumFractionDigits: 1 })} %`;
  const pts = (d: number) => `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d).toLocaleString(locale, { maximumFractionDigits: 1 })}`;
  const lista = (titulo: string, lead: string, ls: Compare[]) => (
    <section className="box dl-qs-col">
      <h2 className="box-title">{titulo}</h2>
      <p className="detail-note">{lead}</p>
      <ol>
        {ls.map((l) => (
          <li key={l.heroId}>
            <HeroLink id={l.heroId} nav={nav} className="dl-qs-row">
              <GameImg src={heroImg(l.heroId) ?? ""} alt="" width={32} height={32} loading="lazy" decoding="async" />
              <span className="dl-qs-name">
                {heroLabel(l.heroId, lang)}
                <span>
                  {pct(l.a)} → {pct(l.b)}
                </span>
              </span>
              <b data-tone={l.diff > 0 ? "up" : l.diff < 0 ? "down" : undefined}>{pts(l.diff)}</b>
            </HeroLink>
          </li>
        ))}
      </ol>
    </section>
  );
  return (
    <>
      <div className="dl-qs-cols">
        {lista(q.up, q.upLead, rows.slice(0, TOP))}
        {lista(q.down, q.downLead, rows.slice(-TOP).reverse())}
      </div>
      <section className="box">
        <h2 className="box-title">{c.table}</h2>
        <div className="dl-qs-table-wrap">
          <table className="dl-qs-table">
            <thead>
              <tr>
                <th scope="col">{c.hero}</th>
                <th scope="col">{q.colA}</th>
                <th scope="col">{q.colB}</th>
                <th scope="col">{c.diff}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.heroId}>
                  <th scope="row">
                    <HeroLink id={l.heroId} nav={nav}>
                      {heroLabel(l.heroId, lang)}
                    </HeroLink>
                  </th>
                  <td title={c.games(l.a[1].toLocaleString(locale))}>{pct(l.a)}</td>
                  <td title={c.games(l.b[1].toLocaleString(locale))}>{pct(l.b)}</td>
                  <td data-tone={l.diff > 0 ? "up" : l.diff < 0 ? "down" : undefined}>{pts(l.diff)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="dl-hp-note">{c.note}</p>
      </section>
    </>
  );
}

function Question({ slug, c, lang, locale, nav, you }: { slug: QuestionSlug; c: Copy; lang: Lang; locale: string; nav: Nav; you: React.ReactNode }) {
  const pct = (v: number) => `${(v * 100).toLocaleString(locale, { maximumFractionDigits: 1 })} %`;
  if (slug === "how-many-games-to-master-a-hero") {
    const q = c.q[slug];
    const b = DATA.mastery.buckets;
    const all = DATA.mastery.all;
    const rows = masteryRows();
    const pico = Math.max(...all.map(wr).filter((v) => !Number.isNaN(v)));
    return (
      <>
        <p className="dl-qs-answer">
          <b>{c.answer}:</b> {q.answer(pct(wr(all[0])), pct(wr(all[2])), pct(pico))}
        </p>
        {you}
        <section className="box">
          <h2 className="box-title">{q.chart}</h2>
          <Bars
            locale={locale}
            rows={b.map((x, i) => ({ label: q.bucket(x, b[i + 1] ?? null), value: wr(all[i]), sub: c.games(all[i][1].toLocaleString(locale)) }))}
          />
        </section>
        <CompareView rows={rows} q={q as unknown as Copy["q"]["which-heroes-win-long-games"]} c={c} lang={lang} locale={locale} nav={nav} />
      </>
    );
  }
  if (slug === "which-heroes-win-long-games" || slug === "which-heroes-are-better-at-high-rank") {
    const q = c.q[slug];
    const rows = slug === "which-heroes-win-long-games" ? longRows() : rankRows();
    return (
      <>
        {rows.length > 1 && (
          <p className="dl-qs-answer">
            <b>{c.answer}:</b> {q.answer(heroLabel(rows[0].heroId, lang), heroLabel(rows[rows.length - 1].heroId, lang))}
          </p>
        )}
        {you}
        <CompareView rows={rows} q={q} c={c} lang={lang} locale={locale} nav={nav} />
      </>
    );
  }
  const q = c.q["how-games-change-by-rank"];
  const ts = DATA.byRank.tiers;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const primero = ts[0];
  const ultimo = ts[ts.length - 1];
  const maxDur = Math.max(...ts.map((t) => t.durationS));
  const rankName = (tier: number) => text(catalog.ranks.find((r) => r.tier === tier)?.name, lang, String(tier));
  return (
    <>
      {primero && ultimo && (
        <p className="dl-qs-answer">
          <b>{c.answer}:</b> {q.answer(mmss(primero.durationS), mmss(ultimo.durationS), pct(primero.accuracy), pct(ultimo.accuracy))}
        </p>
      )}
      {you}
      <section className="box">
        <h2 className="box-title">{q.chart}</h2>
        <div className="dl-qs-table-wrap">
          <table className="dl-qs-table is-ranks">
            <thead>
              <tr>
                {(["tier", "duration", "kills", "deaths", "netWorth", "accuracy", "damage"] as const).map((k) => (
                  <th scope="col" key={k}>
                    {q.cols[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ts.map((t) => (
                <tr key={t.tier}>
                  <th scope="row">{rankName(t.tier)}</th>
                  <td>
                    <span className="dl-qs-inline-bar" style={{ width: `${(t.durationS / maxDur) * 100}%` }} aria-hidden="true" />
                    {mmss(t.durationS)}
                  </td>
                  <td>{t.kills.toLocaleString(locale, { maximumFractionDigits: 1 })}</td>
                  <td>{t.deaths.toLocaleString(locale, { maximumFractionDigits: 1 })}</td>
                  <td>{t.netWorth.toLocaleString(locale)}</td>
                  <td>{pct(t.accuracy)}</td>
                  <td>{t.damage.toLocaleString(locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export default function DeadlockQuestions({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const copy = useCopy();
  const { lang } = useLang();
  const locale = useLocale();
  const c = COPY[lang === "es" ? "es" : "en"];
  const qt = QUESTION_TEXT[lang === "es" ? "es" : "en"];
  const slug = isQuestionSlug(route.detail) ? route.detail : null;
  const to = (detail?: string) => ({ ...route, view: "deadlock" as const, dlSection: "questions" as const, detail });
  const nav: Nav = {
    hero: (id) => {
      const s = heroSlugs.toSlug.get(String(id));
      return s ? { ...route, view: "deadlock", dlSection: "heroes", detail: s } : null;
    },
    navigate,
  };

  return (
    <main className="deadlock deadlock-questions">
      <SectionHead
        eyebrow={copy.deadlock.eyebrow}
        title={slug ? qt[slug].title : c.title}
        accent={slug ? undefined : c.titleBreak}
        lead={slug ? qt[slug].short : c.lead}
        meta={<span className="dl-meta-line">{c.sample(DATA.from, DATA.to)}</span>}
      />
      <div className="page">
        {slug ? (
          <>
            <Question
              slug={slug}
              c={c}
              lang={lang}
              locale={locale}
              nav={nav}
              you={<DeadlockYouBox route={route} navigate={navigate} from={`question:${slug}`} />}
            />
            <nav className="dl-qs-more" aria-label={c.all}>
              <RouteLink to={to()} onNavigate={navigate}>
                ← {c.all}
              </RouteLink>
              {QUESTION_SLUGS.filter((s) => s !== slug).map((s) => (
                <RouteLink key={s} to={to(s)} onNavigate={navigate}>
                  {qt[s].title}
                </RouteLink>
              ))}
              <RouteLink to={{ ...route, view: "deadlock", dlSection: "comebacks", detail: undefined }} onNavigate={navigate}>
                {c.comebacks.title}
              </RouteLink>
            </nav>
          </>
        ) : (
          <ul className="dl-qs-index">
            {QUESTION_SLUGS.map((s) => (
              <li key={s}>
                <RouteLink className="box dl-qs-card" to={to(s)} onNavigate={navigate}>
                  <h2>{qt[s].title}</h2>
                  <p>{qt[s].short}</p>
                </RouteLink>
              </li>
            ))}
            {/* Remontadas (2026-12-11) salió de la barra: es una pregunta más, con su página de siempre. */}
            <li>
              <RouteLink className="box dl-qs-card" to={{ ...route, view: "deadlock", dlSection: "comebacks", detail: undefined }} onNavigate={navigate}>
                <h2>{c.comebacks.title}</h2>
                <p>{c.comebacks.short}</p>
              </RouteLink>
            </li>
          </ul>
        )}
      </div>
    </main>
  );
}
