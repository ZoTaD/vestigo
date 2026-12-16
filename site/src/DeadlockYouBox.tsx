import { useEffect, useState } from "react";
import RouteLink from "./RouteLink";
import GameImg from "./GameImg";
import { trackEvent } from "./analytics";
import { useLang, useLocale, type Lang } from "./i18n";
import { text } from "./localized";
import { myProfile, type LastProfile } from "./lastProfile";
import { setPendingSearch } from "./pendingSearch";
import { fetchHeroStats, heroStatsOf, type HeroStat } from "./deadlockHeroStats";
import { heroImg, heroName } from "./deadlockReportData";
import type { Route } from "./route";
import "./styles/deadlock-you.css";

/**
 * "Tus estadísticas" (2026-12-16): la caja que lleva de una página de datos generales a
 * los números del que la mira.
 *
 * Analytics del 18/11–15/12: el perfil retiene más que cualquier otra página
 * (3 min 13 s por sesión que entra por ahí) y sólo lo abre el 8 % de la gente.
 * La pregunta viral, las builds y la ficha de héroe no llevaban a él.
 *
 * - Sin perfil conocido: un buscador chico, que deja el nombre en
 *   `pendingSearch` y abre la pestaña Jugador (la misma vía que la barra).
 * - Con perfil (la cuenta de Steam o el último que se abrió): sus partidas con
 *   ese héroe, o sus héroes más jugados contra la marca de "aprendido".
 *
 * El prerender dibuja siempre el buscador: no sabe quién mira. El perfil se
 * lee recién en el navegador, así el HTML no cambia por visitante.
 */

/** Partidas con un héroe a partir de las cuales casi no se gana más: la respuesta de la pregunta. */
export const LEARNED = 50;

const COPY = {
  en: {
    kicker: "Your profile",
    titleHero: (h: string) => `Your ${h} stats`,
    titleAll: "How many matches do you have on each hero?",
    lead: "Look up your Steam profile to see every match with its grade, your win rate on each hero and your weekly summary.",
    placeholder: "Steam name or ID",
    search: "Search",
    heroLine: (name: string, hero: string) => `${name} on ${hero} · whole career`,
    games: (n: string) => (n === "1" ? "1 match" : `${n} matches`),
    wins: (p: string) => `${p} win rate`,
    kda: (k: string) => `KDA ${k}`,
    never: (hero: string) => `You have no matches on ${hero} yet.`,
    toLearn: (n: number) => `${n} more ${n === 1 ? "match" : "matches"} to reach ${LEARNED}. After that, win rate barely goes up.`,
    learned: `Over ${LEARNED} matches: hero learned. From here on, more games barely change your win rate.`,
    topLead: `Matches played on each hero, against the ${LEARNED}-match mark where win rate stops climbing.`,
    learnedTag: "Learned",
    left: (n: number) => `${n} to go`,
    open: "View your profile",
    notYou: "Not you? Search another player",
    loading: "Loading your matches…",
  },
  es: {
    kicker: "Tu perfil",
    titleHero: (h: string) => `Tus estadísticas con ${h}`,
    titleAll: "¿Cuántas partidas llevas con cada héroe?",
    lead: "Busca tu perfil de Steam para ver cada partida con su nota, tu porcentaje de victorias con cada héroe y tu resumen semanal.",
    placeholder: "Nombre o ID de Steam",
    search: "Buscar",
    heroLine: (name: string, hero: string) => `${name} con ${hero} · en toda la carrera`,
    games: (n: string) => (n === "1" ? "1 partida" : `${n} partidas`),
    wins: (p: string) => `${p} de victorias`,
    kda: (k: string) => `KDA ${k}`,
    never: (hero: string) => `Aún no tienes partidas con ${hero}.`,
    toLearn: (n: number) => `Te ${n === 1 ? "falta 1 partida" : `faltan ${n} partidas`} para llegar a ${LEARNED}. A partir de ahí, el porcentaje de victorias casi no sube.`,
    learned: `Más de ${LEARNED} partidas: héroe aprendido. A partir de aquí, jugar más casi no cambia tu porcentaje de victorias.`,
    topLead: `Partidas con cada héroe, frente a la marca de ${LEARNED} en la que el porcentaje de victorias deja de subir.`,
    learnedTag: "Aprendido",
    left: (n: number) => `faltan ${n}`,
    open: "Ver tu perfil",
    notYou: "¿No eres tú? Buscar otro jugador",
    loading: "Cargando tus partidas…",
  },
};

const nombre = (id: number, lang: Lang) => text(heroName(id) ?? undefined, lang, "");

export default function DeadlockYouBox({
  route,
  navigate,
  heroId,
  from,
}: {
  route: Route;
  navigate: (r: Route) => void;
  /** El héroe de la página; sin él, los más jugados. */
  heroId?: number;
  /** De dónde se tocó, para `profile_cta`. */
  from: string;
}) {
  const { lang } = useLang();
  const locale = useLocale();
  const c = COPY[lang === "es" ? "es" : "en"];
  const [me, setMe] = useState<LastProfile | null>(null);
  const [stats, setStats] = useState<HeroStat[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => setMe(myProfile()), []);
  useEffect(() => {
    if (!me) return;
    let vivo = true;
    setStats(null);
    fetchHeroStats(me.accountId).then(
      (raw) => vivo && setStats(heroStatsOf(raw, 1)),
      () => vivo && setStats([])
    );
    return () => {
      vivo = false;
    };
  }, [me]);

  const player: Route = { ...route, view: "deadlock", dlSection: "player", detail: undefined };
  const heroLabel = heroId !== undefined ? nombre(heroId, lang) : "";
  const pct = (v: number) => `${(v * 100).toLocaleString(locale, { maximumFractionDigits: 1 })}${lang === "es" ? " %" : "%"}`;
  const num = (n: number) => n.toLocaleString(locale);

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    trackEvent("profile_cta", { from, kind: "search" });
    setPendingSearch(q);
    navigate(player);
  }

  const head = (
    <>
      <span className="dl-you-kicker">{c.kicker}</span>
      <h2 className="dl-you-title">{heroId !== undefined ? c.titleHero(heroLabel) : c.titleAll}</h2>
    </>
  );

  if (!me) {
    return (
      <section className="dl-you" aria-label={c.kicker}>
        <div className="dl-you-text">
          {head}
          <p className="dl-you-lead">{c.lead}</p>
        </div>
        <form className="dl-you-search" onSubmit={buscar}>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={c.placeholder}
            aria-label={c.placeholder}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit">{c.search}</button>
        </form>
      </section>
    );
  }

  const perfil: Route = { ...player, detail: String(me.accountId) };
  const pie = (
    <div className="dl-you-foot">
      <RouteLink
        className="dl-you-open"
        to={perfil}
        // RouteLink pisa `onClick` con `{...rest}`: el evento va al navegar, no al clic.
        onNavigate={(r) => {
          trackEvent("profile_cta", { from, kind: "profile" });
          navigate(r);
        }}
      >
        {c.open} →
      </RouteLink>
      <RouteLink className="dl-you-other" to={player} onNavigate={navigate}>
        {c.notYou}
      </RouteLink>
    </div>
  );

  if (heroId !== undefined) {
    const s = stats?.find((x) => x.heroId === heroId);
    return (
      <section className="dl-you is-known" aria-label={c.kicker}>
        <div className="dl-you-text">
          {head}
          {stats === null ? (
            <p className="dl-you-lead">{c.loading}</p>
          ) : !s ? (
            <p className="dl-you-lead">{c.never(heroLabel)}</p>
          ) : (
            <>
              <p className="dl-you-who">{c.heroLine(me.name, heroLabel)}</p>
              <p className="dl-you-nums">
                <b>{c.games(num(s.matches))}</b>
                <b>{c.wins(pct(s.winRate))}</b>
                <b>{c.kda(s.kda.toLocaleString(locale, { maximumFractionDigits: 2 }))}</b>
              </p>
              <Progress n={s.matches} c={c} />
            </>
          )}
        </div>
        {pie}
      </section>
    );
  }

  const top = (stats ?? []).slice(0, 5);
  return (
    <section className="dl-you is-known" aria-label={c.kicker}>
      <div className="dl-you-text">
        {head}
        <p className="dl-you-lead">{stats === null ? c.loading : c.topLead}</p>
        {top.length > 0 && (
          <ul className="dl-you-top">
            {top.map((s) => {
              const falta = LEARNED - s.matches;
              return (
                <li key={s.heroId}>
                  <GameImg src={heroImg(s.heroId) ?? ""} alt="" width={28} height={28} loading="lazy" decoding="async" />
                  <span className="dl-you-top-name">{nombre(s.heroId, lang)}</span>
                  <span className="dl-you-track" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (s.matches / LEARNED) * 100)}%` }} />
                  </span>
                  <span className="dl-you-top-n">{num(s.matches)}</span>
                  <span className={falta > 0 ? "dl-you-tag" : "dl-you-tag is-done"}>{falta > 0 ? c.left(falta) : c.learnedTag}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {pie}
    </section>
  );
}

function Progress({ n, c }: { n: number; c: (typeof COPY)["en"] }) {
  const falta = LEARNED - n;
  return (
    <div className="dl-you-progress">
      <span className="dl-you-track" aria-hidden="true">
        <span style={{ width: `${Math.min(100, (n / LEARNED) * 100)}%` }} />
      </span>
      <p>{falta > 0 ? c.toLearn(falta) : c.learned}</p>
    </div>
  );
}
