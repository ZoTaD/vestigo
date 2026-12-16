import { trackEvent } from "./analytics";
import { useMemo, useState } from "react";
import { useLang, useLocale, type Lang } from "./i18n";
import { text } from "./localized";
import type { HistoryRow } from "./deadlockMatch";
import { heroCard, heroImg, heroName, rankLabel, rankOf } from "./deadlockReportData";
import RankBadge from "./DeadlockRankBadge";
import GameImg from "./GameImg";
import { myWeek, type MyWeek, type WeekStats } from "./deadlockMyWeekStats";
import { shareOrDownload } from "./deadlockImpactCard";
import "./styles/deadlock-myweek.css";

/**
 * "Tu semana" (2026-12-13), primera tarjeta del resumen del perfil: los últimos
 * 7 días contra los 7 anteriores (partidas, % de victoria, KDA, almas por
 * minuto), el héroe de la semana, la mejor partida, cómo se movió el rango y una
 * meta para la que viene. Con imagen para compartir.
 */

const COPY = {
  en: {
    title: "Your week",
    range: (a: string, b: string) => `${a} – ${b}, against the 7 days before`,
    none: "No matches in the last 7 days.",
    noneLast: (n: number) => `Last week: ${n} ${n === 1 ? "match" : "matches"}.`,
    tiles: { n: "Matches", wr: "Win rate", kda: "KDA", spm: "Souls per minute" },
    vsPrev: (v: string) => `last week ${v}`,
    noPrev: "nothing last week",
    hero: "Hero of the week",
    heroLine: (n: number, w: number) => `${n} ${n === 1 ? "match" : "matches"}, ${w} won`,
    best: "Best match",
    bestLine: (k: number, d: number, a: number, min: number) => `${k}/${d}/${a} in ${min} min`,
    rank: "Rank",
    rankUp: "Up this week",
    rankDown: "Down this week",
    rankSame: "Same as a week ago",
    goal: "Next week",
    goals: {
      wr: (p: string) => `Win rate fell to ${p}. Stick to your best heroes for a few games.`,
      deaths: (d: string, p: string) => `Deaths went up to ${d} per match (from ${p}). Play safer in the first 10 minutes.`,
      spm: (s: string, p: string) => `Souls per minute fell to ${s} (from ${p}). Clear more troopers and camps between fights.`,
      kda: (k: string, p: string) => `KDA fell to ${k} (from ${p}). Fewer solo fights, more with the team.`,
      none: "Better than last week in every number. Keep it up.",
      few: "Play a few more matches to compare with last week.",
    },
    share: "Share image",
    shared: "Shared",
    downloaded: "Image downloaded",
    shareText: "My Deadlock week on vestigo.gg",
    cardTitle: "My Deadlock week",
    hours: (h: string) => `${h} h played`,
  },
  es: {
    title: "Tu semana",
    range: (a: string, b: string) => `${a} – ${b}, contra los 7 días anteriores`,
    none: "No jugaste en los últimos 7 días.",
    noneLast: (n: number) => `La semana anterior: ${n} ${n === 1 ? "partida" : "partidas"}.`,
    tiles: { n: "Partidas", wr: "% de victoria", kda: "KDA", spm: "Almas por minuto" },
    vsPrev: (v: string) => `la anterior ${v}`,
    noPrev: "la anterior no jugaste",
    hero: "Héroe de la semana",
    heroLine: (n: number, w: number) => `${n} ${n === 1 ? "partida" : "partidas"}, ${w} ganadas`,
    best: "Mejor partida",
    bestLine: (k: number, d: number, a: number, min: number) => `${k}/${d}/${a} en ${min} min`,
    rank: "Rango",
    rankUp: "Subió esta semana",
    rankDown: "Bajó esta semana",
    rankSame: "Igual que hace una semana",
    goal: "Para la semana que viene",
    goals: {
      wr: (p: string) => `El % de victoria bajó a ${p}. Unas partidas con tus mejores héroes.`,
      deaths: (d: string, p: string) => `Las muertes subieron a ${d} por partida (venías de ${p}). Más cuidado en los primeros 10 minutos.`,
      spm: (s: string, p: string) => `Las almas por minuto bajaron a ${s} (venías de ${p}). Limpia más tropas y campamentos entre peleas.`,
      kda: (k: string, p: string) => `El KDA bajó a ${k} (venías de ${p}). Menos peleas solo, más con el equipo.`,
      none: "Mejor que la semana anterior en todos los números. Sigue así.",
      few: "Juega unas partidas más para comparar con la semana anterior.",
    },
    share: "Compartir imagen",
    shared: "Compartida",
    downloaded: "Imagen descargada",
    shareText: "Mi semana de Deadlock en vestigo.gg",
    cardTitle: "Mi semana en Deadlock",
    hours: (h: string) => `${h} h jugadas`,
  },
} satisfies Record<Lang, unknown>;

type T = (typeof COPY)["en"];

/** Las cuatro cifras, con su formato y si subir es bueno. */
function tiles(t: T, locale: string) {
  const num = (v: number, d = 0) => v.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: d });
  const wr = (s: WeekStats) => (s.n ? s.wins / s.n : 0);
  return [
    { key: "n", label: t.tiles.n, value: (s: WeekStats) => s.n, fmt: (v: number) => num(v), neutral: true },
    { key: "wr", label: t.tiles.wr, value: wr, fmt: (v: number) => `${num(v * 100, 1)}%` },
    { key: "kda", label: t.tiles.kda, value: (s: WeekStats) => s.kda, fmt: (v: number) => num(v, 2) },
    { key: "spm", label: t.tiles.spm, value: (s: WeekStats) => s.spm, fmt: (v: number) => num(v) },
  ] as const;
}

export function goalText(w: MyWeek, t: T, locale: string): string {
  const num = (v: number, d = 0) => v.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: d });
  if (w.focus === "wr") return t.goals.wr(`${num((w.cur.wins / w.cur.n) * 100, 1)}%`);
  if (w.focus === "deaths") return t.goals.deaths(num(w.cur.deaths, 1), num(w.prev.deaths, 1));
  if (w.focus === "spm") return t.goals.spm(num(w.cur.spm), num(w.prev.spm));
  if (w.focus === "kda") return t.goals.kda(num(w.cur.kda, 2), num(w.prev.kda, 2));
  return w.cur.n >= 5 && w.prev.n >= 5 ? t.goals.none : t.goals.few;
}

export default function DeadlockMyWeek({
  rows,
  player,
  onOpenMatch,
}: {
  rows: HistoryRow[];
  player: string;
  onOpenMatch: (id: number) => void;
}) {
  const { lang } = useLang();
  const locale = useLocale();
  const t = COPY[lang];
  const w = useMemo(() => myWeek(rows), [rows]);
  const [aviso, setAviso] = useState<string | null>(null);
  const dia = (s: number) => new Date(s * 1000).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const cifras = tiles(t, locale);
  const nombre = (id: number) => text(heroName(id) ?? undefined, lang, "");
  const rangoDe = (badge: number) => {
    const r = rankOf(badge);
    return r ? rankLabel(r, lang) : "";
  };

  async function compartir() {
    trackEvent("share", { what: "my_week" });
    const { drawMyWeekCard } = await import("./deadlockMyWeekCard");
    const cv = await drawMyWeekCard({
      title: t.cardTitle,
      player,
      range: `${dia(w.from)} – ${dia(w.to)}`,
      heroImg: w.hero ? heroCard(w.hero.heroId) ?? heroImg(w.hero.heroId) : null,
      hero: w.hero ? `${nombre(w.hero.heroId)} · ${t.heroLine(w.hero.n, w.hero.wins)}` : null,
      tiles: cifras.map((c) => {
        const v = c.value(w.cur);
        const p = c.value(w.prev);
        const neutral = "neutral" in c && c.neutral;
        return { label: c.label, value: c.fmt(v), delta: w.prev.n ? (v === p ? 0 : v > p ? 1 : -1) * (neutral ? 0 : 1) : 0, prev: w.prev.n ? t.vsPrev(c.fmt(p)) : t.noPrev };
      }),
      rank: w.rank ? (w.rank.from === w.rank.to ? rangoDe(w.rank.to) : `${rangoDe(w.rank.from)} → ${rangoDe(w.rank.to)}`) : null,
      goal: goalText(w, t, locale),
      footer: "vestigo.gg",
    });
    const r = await shareOrDownload(cv, "vestigo-semana.png", t.shareText);
    setAviso(r === "shared" ? t.shared : t.downloaded);
    setTimeout(() => setAviso(null), 2500);
  }

  if (w.cur.n === 0) {
    return (
      <div className="box dl-pcard dl-myweek">
        <h2 className="box-title dl-pcard-title">{t.title}</h2>
        <p className="detail-note">
          {t.none} {w.prev.n > 0 && t.noneLast(w.prev.n)}
        </p>
      </div>
    );
  }

  const subio = w.rank ? Math.sign(w.rank.to - w.rank.from) : 0;
  return (
    <div className="box dl-pcard dl-myweek">
      <h2 className="box-title dl-pcard-title">{t.title}</h2>
      <p className="detail-note dl-myweek-range">
        {t.range(dia(w.from), dia(w.to))} · {t.hours(w.cur.hours.toLocaleString(locale, { maximumFractionDigits: 1 }))}
      </p>

      <dl className="dl-myweek-tiles">
        {cifras.map((c) => {
          const v = c.value(w.cur);
          const p = c.value(w.prev);
          const neutral = "neutral" in c && c.neutral;
          const sign = !w.prev.n || neutral || v === p ? "even" : v > p ? "up" : "down";
          return (
            <div key={c.key}>
              <dt>{c.label}</dt>
              <dd>
                <b>{c.fmt(v)}</b>
                <span className="dl-myweek-delta" data-sign={sign}>
                  {sign === "up" ? "▲ " : sign === "down" ? "▼ " : ""}
                  {w.prev.n ? t.vsPrev(c.fmt(p)) : t.noPrev}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>

      <ul className="dl-myweek-facts">
        {w.hero && (
          <li>
            <GameImg src={heroImg(w.hero.heroId) ?? ""} alt="" width={36} height={36} loading="lazy" decoding="async" />
            <span>
              <small>{t.hero}</small>
              <b>{nombre(w.hero.heroId)}</b> · {t.heroLine(w.hero.n, w.hero.wins)}
            </span>
          </li>
        )}
        {w.best && (
          <li>
            <GameImg src={heroImg(w.best.heroId) ?? ""} alt="" width={36} height={36} loading="lazy" decoding="async" />
            <span>
              <small>{t.best}</small>
              <button type="button" className="dl-myweek-link" onClick={() => onOpenMatch(w.best!.matchId)}>
                <b>{nombre(w.best.heroId)}</b> · {t.bestLine(w.best.kills, w.best.deaths, w.best.assists, Math.round(w.best.durationS / 60))}
              </button>
            </span>
          </li>
        )}
        {w.rank && (
          <li>
            <RankBadge badge={w.rank.to} height={36} />
            <span>
              <small>{t.rank}</small>
              <b>{rangoDe(w.rank.to)}</b> · {subio > 0 ? t.rankUp : subio < 0 ? t.rankDown : t.rankSame}
              {subio !== 0 && ` (${rangoDe(w.rank.from)})`}
            </span>
          </li>
        )}
      </ul>

      <p className="dl-myweek-goal">
        <small>{t.goal}</small>
        {goalText(w, t, locale)}
      </p>

      <div className="dl-myweek-actions">
        <button type="button" className="dl-myweek-share" onClick={compartir}>
          {t.share}
        </button>
        {aviso && <span className="dl-myweek-aviso" role="status">{aviso}</span>}
      </div>
    </div>
  );
}
