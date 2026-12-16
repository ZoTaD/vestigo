import { trackEvent } from "./analytics";
import { useEffect, useState } from "react";
import RouteLink from "./RouteLink";
import type { Grade } from "./deadlockAdvice";
import type { MatchPlayer, ParsedMatch } from "./deadlockMatch";
import { DL_BAND_NAMES } from "./deadlockBandNames";
import { heroCard } from "./deadlockReportData";
import { drawGradeCard } from "./deadlockGradeCard";
import { shareOrDownload } from "./deadlockImpactCard";
import { WEEK_COPY } from "./deadlockWeekCopy";
import { loadWeek, weekBandOfBadge, weekStanding, weekTopPosition, type WeekFile } from "./deadlockWeekData";
import type { Lang } from "./i18n";
import type { Route } from "./route";
import "./styles/deadlock-week.css";

/**
 * "Esta partida en la semana" (2026-12-13), en el informe de partida, debajo de
 * la nota: dónde cae la nota entre todas las rankeadas de la semana del mismo
 * rango, el puesto si entró al ranking, y la tarjeta para compartir la nota.
 *
 * La nota compuesta es la suma de los aportes de las tres señales (`impact`),
 * que es exactamente el número que el pipeline ordena (`weeklyBest.ts`).
 */

const API = "https://api.deadlock-api.com/v1";

/**
 * El rango de la partida. La metadata entera dejó de traerlo (Valve dejó de
 * mandar `average_badge_team0/1`), pero el endpoint en bloque trae `average_badge`.
 */
async function badgeOf(match: ParsedMatch): Promise<number> {
  if (match.badge > 0) return match.badge;
  const r = await fetch(`${API}/matches/metadata?match_ids=${match.matchId}&include_info=true`);
  if (!r.ok) return 0;
  const a = (await r.json()) as { average_badge?: number; match_info?: { average_badge?: number } }[];
  const m = a[0]?.match_info ?? a[0];
  return Number(m?.average_badge ?? 0);
}

export default function DeadlockWeekStanding({
  match,
  player,
  grade,
  hero,
  playerName,
  lang,
  route,
  navigate,
}: {
  match: ParsedMatch;
  player: MatchPlayer;
  grade: Grade;
  hero: string;
  playerName: string;
  lang: Lang;
  route: Route;
  navigate: (r: Route) => void;
}) {
  const t = WEEK_COPY[lang];
  const [file, setFile] = useState<WeekFile | null>(null);
  const [badge, setBadge] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [armando, setArmando] = useState(false);

  useEffect(() => {
    let vivo = true;
    loadWeek().then((f) => vivo && setFile(f), () => {});
    badgeOf(match).then(
      (b) => vivo && setBadge(b),
      () => vivo && setBadge(0)
    );
    return () => {
      vivo = false;
    };
  }, [match]);

  const locale = lang === "es" ? "es-AR" : "en-US";
  const pct = (v: number) => (lang === "es" ? `${Math.round(v * 100)} %` : `${Math.round(v * 100)}%`);
  const señal = (id: string) => grade.signals.find((s) => s.id === id);
  const daño = señal("damage");
  const muertes = señal("deaths");
  const why = [
    daño ? t.why.damage(pct(daño.share), pct(daño.typical)) : null,
    player.deaths === 0 ? t.why.noDeaths : muertes ? t.why.deaths(pct(muertes.share), pct(muertes.typical)) : null,
  ].filter((x): x is string => !!x);

  const c = grade.signals.reduce((a, s) => a + s.impact, 0);
  const band = badge == null ? -1 : weekBandOfBadge(badge);
  const enSemana = !!file && match.startTime >= file.from;
  const standing = file && enSemana && band >= 0 ? weekStanding(file, band, c) : null;
  const puesto = file && enSemana && band >= 0 ? weekTopPosition(file, band, match.matchId, player.accountId) : null;
  const bandName = file && band >= 0 ? DL_BAND_NAMES[lang][file.bands[band]] : "";
  // Arriba de 99 % se muestra con un decimal y sin llegar a 100: "mejor que el
  // 100 %" no puede ser, siempre hay alguien en el mismo casillero.
  const mejorQue = (v: number) => {
    if (v < 0.99) return pct(v);
    const x = Math.min(99.9, Math.floor(v * 1000) / 10).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return lang === "es" ? `${x}\u00a0%` : `${x}%`;
  };
  const frase = standing && standing.total > 0 ? t.better(mejorQue(standing.better), bandName) : null;

  async function compartir() {
    trackEvent("share", { what: "week_standing" });
    setArmando(true);
    try {
      const cv = await drawGradeCard({
        hero,
        heroImg: heroCard(player.heroId),
        player: playerName,
        letter: grade.letter,
        index: grade.index,
        kda: `${player.kills}/${player.deaths}/${player.assists}`,
        result: player.won ? t.won : t.lost,
        won: player.won,
        why,
        standing: frase,
        title: t.cardTitle,
        footer: "vestigo.gg",
      });
      const r = await shareOrDownload(cv, `vestigo-${match.matchId}-${grade.letter}.png`, t.shareText(grade.letter, hero));
      setAviso(r === "shared" ? t.shared : t.downloaded);
    } catch {
      setAviso(null);
    } finally {
      setArmando(false);
    }
  }

  return (
    <div className="dl-week-standing">
      <h3 className="dl-week-standing-title">{t.boxTitle}</h3>
      {!file || badge == null ? (
        <p className="dl-week-standing-line is-quiet">…</p>
      ) : !enSemana ? (
        <p className="dl-week-standing-line is-quiet">{t.oldMatch}</p>
      ) : standing && standing.total > 0 ? (
        <>
          <p className="dl-week-standing-line">{frase}</p>
          <p className="dl-week-standing-line is-quiet">
            {puesto ? t.inTop(puesto) : t.place(standing.position.toLocaleString(locale), standing.total.toLocaleString(locale))}
          </p>
        </>
      ) : null}
      <div className="dl-week-standing-actions">
        <button type="button" className="dl-week-share" onClick={compartir} disabled={armando}>
          {t.share}
        </button>
        <RouteLink to={{ ...route, view: "deadlock", dlSection: "heroes", detail: "week" }} onNavigate={navigate}>
          {t.seeBoard}
        </RouteLink>
        {aviso && <span className="dl-week-standing-note" role="status">{aviso}</span>}
      </div>
    </div>
  );
}
