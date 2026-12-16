import GameImg from "./GameImg";
import { useLang, useLocale, type Lang } from "./i18n";
import { text } from "./localized";
import { heroImg, heroName } from "./deadlockReportData";
import type { HistoryRow } from "./deadlockMatch";
import "./styles/deadlock-you.css";

/**
 * "Desde tu última visita" (2026-12-16): un motivo para volver.
 *
 * Statlocker hace volver con la app que sube cada partida y una racha diaria.
 * Lo nuestro, sin cuentas ni cosméticos: al abrir un perfil que ya se miró
 * antes en este navegador, arriba de todo, cuántas partidas jugó desde entonces,
 * cuántas ganó y la mejor, a un clic. La fecha sale de `lastProfile.seenAt`.
 *
 * Sólo aparece si hay algo nuevo: una caja que dice "0 partidas" es ruido.
 */

const COPY = {
  en: {
    kicker: "Since your last visit",
    when: (d: string) => `Last visit: ${d}`,
    games: (n: number) => (n === 1 ? "1 new match" : `${n} new matches`),
    won: (n: number) => `${n} won`,
    best: "Best match",
    open: "View match",
  },
  es: {
    kicker: "Desde tu última visita",
    when: (d: string) => `Última visita: ${d}`,
    games: (n: number) => (n === 1 ? "1 partida nueva" : `${n} partidas nuevas`),
    won: (n: number) => (n === 1 ? "1 ganada" : `${n} ganadas`),
    best: "Mejor partida",
    open: "Ver partida",
  },
};

/** La mejor partida: la ganada con mejor KDA; si no ganó ninguna, la de mejor KDA. */
export function bestOf(rows: HistoryRow[]): HistoryRow | null {
  const kda = (r: HistoryRow) => (r.kills + r.assists) / Math.max(1, r.deaths);
  const pool = rows.some((r) => r.won) ? rows.filter((r) => r.won) : rows;
  return pool.reduce<HistoryRow | null>((a, r) => (!a || kda(r) > kda(a) ? r : a), null);
}

export default function DeadlockSinceLast({
  rows,
  since,
  onOpenMatch,
}: {
  rows: HistoryRow[];
  /** Segundos Unix de la visita anterior; sin ella no hay "desde". */
  since: number | null;
  onOpenMatch: (id: number) => void;
}) {
  const { lang } = useLang();
  const locale = useLocale();
  const c = COPY[lang === "es" ? "es" : "en"];
  if (since === null) return null;
  const nuevas = rows.filter((r) => r.startTime > since);
  if (nuevas.length === 0) return null;
  const ganadas = nuevas.filter((r) => r.won).length;
  const mejor = bestOf(nuevas);
  const dia = new Date(since * 1000).toLocaleDateString(locale, { day: "numeric", month: "long" });
  const heroe = (id: number, l: Lang) => text(heroName(id) ?? undefined, l, "");

  return (
    <section className="dl-you dl-lastvisit" aria-label={c.kicker}>
      <div className="dl-you-text">
        <span className="dl-you-kicker">{c.kicker}</span>
        <p className="dl-lastvisit-nums">
          <b>{c.games(nuevas.length)}</b>
          <span>{c.won(ganadas)}</span>
        </p>
        <p className="dl-you-who">{c.when(dia)}</p>
      </div>
      {mejor && (
        <button type="button" className="dl-lastvisit-best" onClick={() => onOpenMatch(mejor.matchId)}>
          <GameImg src={heroImg(mejor.heroId) ?? ""} alt="" width={40} height={40} decoding="async" />
          <span>
            <span className="dl-lastvisit-best-label">{c.best}</span>
            <b>
              {heroe(mejor.heroId, lang)} · {mejor.kills}/{mejor.deaths}/{mejor.assists}
            </b>
          </span>
          <span className="dl-lastvisit-open">{c.open} →</span>
        </button>
      )}
    </section>
  );
}
