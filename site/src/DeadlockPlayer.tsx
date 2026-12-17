import { trackEvent } from "./analytics";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMasonry } from "./useMasonry";
import RouteLink from "./RouteLink";
import type { Route } from "./route";
import DeadlockAchievements, { BestAchievements } from "./DeadlockAchievementsTab";
import { seasonAchievements, seasonsWithMatches, useRecords, type Achievement } from "./deadlockAchievements";
import { ACH_COPY, PROFILE_TABS, type ProfileTab } from "./deadlockAchievementsCopy";
import SectionHead from "./SectionHead";
import { takePendingSearch } from "./pendingSearch";
import { lastProfile, nextVisit, rememberProfile, visitSince } from "./lastProfile";
import DeadlockSinceLast from "./DeadlockSinceLast";
import { useLang, useLocale, type Lang } from "./i18n";
import { useCopy } from "./deadlockCopy";
import { text } from "./localized";
import {
  searchAccounts,
  fetchHistory,
  fetchAccount,
  fetchRank,
  rankSeriesOf,
  summarize,
  rankedCorpus,
  scopeCounts,
  scopeRows,
  inScope,
  streakOf,
  formOf,
  CALIBRATION_MATCHES,
  MatchError,
  type MatchScope,
  type SteamAccount,
  type HistoryRow,
  type PlayerSummary,
  type PlayerRank,
} from "./deadlockMatch";
import { gradeVerdict, gradeWhy, useGrades } from "./deadlockGrades";
import { heroCard, heroImg, heroName, rankLabel, rankOf } from "./deadlockReportData";
import RankBadge from "./DeadlockRankBadge";
import { useRanks } from "./deadlockRanksData";
import DeadlockStreakForm from "./DeadlockStreakForm";
import DeadlockActivity from "./DeadlockActivity";
import DeadlockMyWeek from "./DeadlockMyWeek";
import DeadlockScopePicker from "./DeadlockScopePicker";
import DeadlockSeasonPicker from "./DeadlockSeasonPicker";
import DeadlockShareCard from "./DeadlockShareCard";
import DeadlockRankCalc from "./DeadlockRankCalcCard";
import DeadlockRankLuckCard from "./DeadlockRankLuckCard";
import { LUCK_MATCHES, useRankLuck } from "./deadlockRankLuck";
import DeadlockHeroVsBandCard from "./DeadlockHeroVsBandCard";
import DeadlockBuildVsBandCard from "./DeadlockBuildVsBandCard";
import { useHeroVsBand } from "./deadlockHeroVsBand";
import DeadlockMyCountersCard from "./DeadlockMyCountersCard";
import DeadlockPatchHeroesCard from "./DeadlockPatchHeroesCard";
import { bandRangeOf } from "./deadlockVsBand";
import { currentSeason, defaultSeason, inSeason, ladderSeason, seasonCounts, SEASONS, type SeasonPick } from "./deadlockSeasons";
import DeadlockPeerCard from "./DeadlockPeerCard";
import { peersInScope, usePeers } from "./deadlockPeers";
import DeadlockCareerHeroes from "./DeadlockCareerHeroes";
import DeadlockHeroFitCard from "./DeadlockHeroFitCard";
import DeadlockPerformance, { DeadlockStandoutCard } from "./DeadlockPerformance";
import DeadlockRankTrail from "./DeadlockRankTrail";
import { rankSteps, trailOf, type RankPoint } from "./deadlockRankHistory";
import { useHeroStats } from "./deadlockHeroStats";
import GameImg from "./GameImg";
import DeadlockSeasonRecap from "./DeadlockSeasonRecap";
import DeadlockLanePartnerCard from "./DeadlockLanePartnerCard";
import { seasonRecap } from "./deadlockSeasonRecapData";
import DeadlockTraits from "./DeadlockTraitList";

/** El impacto partida a partida: en su pedazo, porque trae el cálculo de la Repetición. */
const DeadlockImpactHistory = lazy(() => import("./DeadlockImpactHistory"));
const DeadlockItemHistory = lazy(() => import("./DeadlockItemHistory"));
/** El Recap 2026: su propio chunk, se baja recién al abrirlo. */
const DeadlockYearRecap = lazy(() => import("./DeadlockYearRecap"));
import { profileTraits } from "./deadlockTraits";
import { useVsBand } from "./deadlockVsBand";
import { flagUrl } from "./flags";
import { safeHref } from "./safeHref";
import {
  metalOf,
  useHeroPlacings,
  type HeroPlacing,
  type WorldStanding,
} from "./deadlockHeroLadder";

/**
 * El buscador, el perfil y el historial de Deadlock.
 *
 * **Sin login, y eso no es una etapa: es el diseño.** `steam-search` resuelve un
 * nombre y `match-history` contesta con el `account_id` pelado, así que "buscá tu
 * perfil" no necesita tocar Steam OpenID. Entrar con la cuenta serviría para
 * recordarla, que no es el camino crítico.
 *
 * El resumen de arriba **no pide un endpoint más**: sale del mismo historial que
 * dibuja la lista (ver `summarize`). Lo único que se pide aparte es la ficha de
 * Steam, y sólo cuando se llega por link directo sin haber buscado.
 */

/**
 * La última cuenta que se miró.
 *
 * La usa el informe para saber **de quién** hablar cuando alguien llega desde el
 * historial. En un link compartido no hay cuenta previa y la página pide que se
 * elija un jugador, que es lo correcto: la partida es de doce personas.
 */
let ultimaCuenta: number | null = null;
export const lastAccount = (): number | null => ultimaCuenta;
export const rememberAccount = (id: number): void => {
  ultimaCuenta = id;
};

const mmss = (s: number): string =>
  `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/**
 * Cuándo se jugó, en corto.
 *
 * `start_time` viene en segundos, no en milisegundos: multiplicarlo mal manda la
 * partida a 1970 y la fecha se ve rara sin que nada falle.
 */
const fecha = (s: number, lang: Lang): string =>
  new Date(s * 1000).toLocaleDateString(lang, { day: "numeric", month: "short" });

/**
 * Cuántas filas del historial se dibujan de entrada, y de a cuántas crece.
 *
 * **Bajó de 40 a 15 el 2026-08-12**, con el botón de "mostrar más" al pie. El
 * informe competitivo midió que ninguno de los cuatro sitios del género deja la
 * lista abierta: op.gg corta en 20 con "Show more", OpenDota topea en 20 y
 * enlaza a la pestaña completa, Dotabuff hace top-N por módulo. Cuarenta filas
 * eran 2.746px de página nuestra contra 1.569px de página entera de Statlocker.
 *
 * Sigue siendo un tope de PRESENTACIÓN: el filtro por héroe elige sobre el
 * historial entero y el resumen describe lo visible, nunca las 475.
 */
const HISTORY_PAGE = 15;

/**
 * El alto de la insignia en la fila del historial, y el de cada una de las dos
 * de un ascenso.
 *
 * **Eran 18 px, y a ese tamaño la insignia no dice nada**: el numeral del
 * subnivel vive en un rombo que ocupa un séptimo de la imagen, así que "Eternus
 * 3 → Eternus 4" se veía como dos manchas iguales. El ancho sale de la
 * proporción real (ver `rankArtW`). **No estiran la fila**: el retrato del héroe
 * son 40 px y sigue mandando el alto.
 *
 * El ascenso va un escalón más chico porque son dos insignias y una flecha en la
 * misma celda — el par entero mide 83,2 px de los 91,2 que da la columna a 19px
 * de raíz. Si alguna de las dos medidas sube, sube también `4.8rem` en
 * `codex.css`.
 */
const RANK_H = 34;
const RANKUP_H = 26;

/**
 * La ficha del jugador: quién es y en qué rango está.
 *
 * **La insignia de rango es lo primero que se ve**, no un ícono de 30px al lado
 * del texto (pedido de ZoTaD el 2026-08-12). En un juego con clasificatorias
 * el rango es la identidad del jugador, y así lo tratan los cuatro sitios
 * medidos. Vive en la columna lateral: dejó de ser una fila de 1163px.
 */
function Profile({
  account,
  resumen,
  rank,
  rankReady,
  world,
  peak,
  final,
}: {
  account: SteamAccount | null;
  resumen: PlayerSummary;
  rank: PlayerRank | null;
  /** Si el pedido del rango ya volvió. Sin esto, una falla se dibuja como un hecho. */
  rankReady: boolean;
  /** El puesto mundial, si llegó al piso de clasificatorias. */
  world: WorldStanding | null;
  /** El rango más alto de la temporada elegida, si es distinto del actual. */
  peak: number | null;
  /** Con una temporada ya cerrada: cómo la terminó (la foto de esa temporada). */
  final?: { season: number; badge: number } | null;
}) {
  const copy = useCopy();
  const { lang } = useLang();
  const c = copy.deadlock.report;
  /**
   * El rango sale SÓLO del endpoint que lo sabe.
   *
   * El respaldo `|| resumen.badge` —el badge de alguna partida del historial— se
   * borró el 2026-08-13. Medido sobre las 475 partidas de una cuenta real:
   * **ninguna trae badge**, así que el respaldo nunca ayudaba. Y si algún día
   * trajera uno viejo, taparía al endpoint autoritativo con un rango vencido:
   * un respaldo que sólo puede mentir no es un respaldo.
   */
  const rango = rankOf(rank?.badge ?? 0);
  const escalera = useRanks();
  const debajo = useMemo(() => {
    if (!escalera || !rank?.badge) return null;
    const total = escalera.bins.reduce((t, b) => t + b.players, 0);
    const bajo = escalera.bins.filter((b) => b.badge < rank.badge).reduce((t, b) => t + b.players, 0);
    return total ? `${Math.round((bajo / total) * 100)} %` : null;
  }, [escalera, rank?.badge]);
  const num = (x: number, d = 0) => x.toLocaleString(lang, { maximumFractionDigits: d });
  const calibrando = !rango && rank !== null && rank.calibrating;

  return (
    <div className="dl-rep-profile">
      <div className="dl-profile-id-row">
        {account?.avatar && (
          <img className="dl-rep-avatar" src={account.avatar} alt="" width={104} height={104} />
        )}
        <div className="dl-rep-profile-id">
          <h2 className="dl-rep-profile-name">
            {/* La bandera del país que la persona puso en Steam, como imagen:
                el emoji no tiene fuente en Windows. Ver `Flag` en la escalera. */}
            {account?.country && account.country.length === 2 && (
              <img
                className="dl-flag"
                src={flagUrl(account.country)}
                srcSet={`${flagUrl(account.country, "64x48")} 2x`}
                alt={account.country.toUpperCase()}
                title={account.country.toUpperCase()}
                width={22}
                height={17}
              />
            )}
            {account?.name ?? ""}
          </h2>
          {/* El enlace al perfil de Steam. `rel="noopener"` porque abre en otra
              pestaña, y `nofollow` porque es un perfil de un tercero: no le
              pasamos autoridad ni le pedimos a Google que lo rastree. */}
          {safeHref(account?.steamUrl) && (
            <a
              className="dl-steam-link"
              href={safeHref(account?.steamUrl)}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              {c.steamProfile}
            </a>
          )}
        </div>
      </div>

      {/* Tres estados y no dos, porque en los datos dos de ellos son el mismo
          cero: con rango, calibrando (y cuántas faltan), y nunca jugó
          clasificatorias. Statlocker rellena la calibración con un rango propio
          inventado; nosotros decimos la verdad y decimos cuánto falta. */}
      {rango ? (
        <div className="dl-rank-badge">
          {/* La insignia con el numeral encima, que es la identidad del jugador:
              va grande y es lo primero que se ve de la tarjeta. */}
          <RankBadge badge={rank!.badge} height={54} eager />
          <span>
            {/* El nombre en texto y el numeral EN LA INSIGNIA, no repetido acá:
                antes iba una segunda imagen al lado que era la misma insignia
                apretada en 22px, y se leía como un borrón. */}
            <strong className="dl-rank-name" title={rankLabel(rango, lang)}>
              {text(rango.name, lang, "")}
            </strong>
            {rank && rank.lastChange !== 0 && (
              <span className="dl-rank-note">
                <span className="dl-rep-progress">
                  {rank.lastChange > 0 ? "+" : ""}
                  {rank.lastChange}
                </span>
              </span>
            )}
            {/* Dónde queda en el juego (2026-12-09): la misma cuenta que
                "¿Dónde estás tú?" en Rangos, con su archivo (~20 KB). */}
            {debajo !== null && <span className="dl-rank-note dl-rank-share">{c.rankShare(debajo)}</span>}
          </span>
          <WorldTag world={world} />
        </div>
      ) : (
        <div className="dl-rank-badge is-calibrating">
          <span className="dl-rank-slot" aria-hidden="true" />
          <span>
            <strong className="dl-rank-name">
              {/* Tres estados y no dos: mientras el pedido no volvió no se
                  afirma nada. Decir "sin rango" porque la API no contestó es
                  poner una falla de red en boca del dato. */}
              {!rankReady
                ? c.rankUnknown
                : calibrando
                  ? c.calibrating(rank!.calibrationPlayed, CALIBRATION_MATCHES)
                  : c.noRank}
            </strong>
            {/* "Faltan 0" no es una frase: cuando terminó las ocho y el juego
                todavía no destapó la insignia, alcanza con "8 de 8". */}
            {rankReady && calibrando && rank!.calibrationLeft > 0 && (
              <span className="dl-rank-note">{c.calibratingLeft(rank!.calibrationLeft)}</span>
            )}
          </span>
        </div>
      )}

      {/* El pico de la temporada: Valve lo guarda como premio y es lo que la
          gente compara. Sólo cuando se lee distinto del rango de hoy: arriba de
          Eternus II los badges siguen subiendo con el mismo nombre. */}
      {peak != null && rankOf(peak) && (!rango || rankLabel(rankOf(peak)!, lang) !== rankLabel(rango, lang)) && (
        <p className="dl-peak">
          <span>{c.seasons.peak}</span>
          <RankBadge badge={peak} height={26} />
          <strong>{rankLabel(rankOf(peak)!, lang)}</strong>
        </p>
      )}

      {final && rankOf(final.badge) && (
        <p className="dl-peak">
          <span>{c.seasons.final(final.season)}</span>
          <RankBadge badge={final.badge} height={26} />
          <strong>{rankLabel(rankOf(final.badge)!, lang)}</strong>
        </p>
      )}

      <dl className="dl-rep-stats">
        <div>
          <dt>{c.stats.matches}</dt>
          <dd>{resumen.matches}</dd>
        </div>
        <div>
          <dt>{c.stats.winRate}</dt>
          <dd>{num(resumen.winRate * 100, 0)}%</dd>
        </div>
        <div>
          <dt>{c.stats.kda}</dt>
          <dd>
            {num(resumen.kills, 1)}/{num(resumen.deaths, 1)}/{num(resumen.assists, 1)}
          </dd>
        </div>
        <div>
          <dt>{c.stats.souls}</dt>
          <dd>{num(resumen.soulsPerMin, 0)}</dd>
        </div>
        <div>
          <dt>{c.stats.lastHitsDenies}</dt>
          <dd>
            {num(resumen.lastHits, 0)} / {num(resumen.denies, 0)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * El puesto mundial, al lado del rango.
 *
 * **Es un número absoluto, no un top.** El ranking por héroe premia estar entre
 * los cien; esto contesta la otra pregunta —"¿dónde estoy yo?"— y la contesta
 * para cualquiera que llegue al piso de partidas, sea el #7 o el #7.412.
 *
 * Se dibuja sólo cuando hay número. Un cartel de "no calificás" al lado del rango
 * sería lo primero que ve todo el que abre su perfil, y no es información: es un
 * recordatorio de que no jugaste lo suficiente.
 */
function WorldTag({ world }: { world: WorldStanding | null }) {
  const copy = useCopy();
  const locale = useLocale();
  const c = copy.deadlock.report;
  if (!world) return null;
  return (
    <span
      className="dl-world-tag"
      title={c.worldTagTitle(world.of.toLocaleString(locale), world.minMatches)}
    >
      <em>{c.worldTagLabel}</em>#{world.place.toLocaleString(locale)}
    </span>
  );
}

/**
 * En qué héroes el jugador entra al top 100 del mundo.
 *
 * **Es la tarjeta que contesta "¿soy bueno con alguien?" de una mirada**, y es
 * lo único del perfil que compara al jugador contra el mundo entero en vez de
 * contra sí mismo. Del primero al tercero llevan metal —oro, plata y bronce, con
 * un brillo apenas— y del cuarto al centésimo el número va en blanco: si todo
 * brillara, nada brillaría.
 *
 * No cuesta ningún pedido: sale del archivo que publica el pipeline. Ver
 * `deadlockHeroLadder.ts`.
 */
function HeroPlacings({ placings }: { placings: HeroPlacing[] }) {
  const copy = useCopy();
  const { lang } = useLang();
  const c = copy.deadlock.report;

  if (placings.length === 0) return null;

  return (
    <div className="box dl-pcard">
      <h2 className="box-title dl-pcard-title">{c.cards.placings}</h2>
      {/* La temporada en la frase: la primera semana de una temporada nueva la
          lista sigue siendo la de la anterior (ver `ladderSeason`). */}
      <p className="detail-note dl-placings-note">
        {c.placingsLead(placings.length, ladderSeason().season.id, ladderSeason().final)}
      </p>
      {/* Filas y no una grilla de retratos con el número encima: "sos el #1 del
          mundo con Abrams" es una frase, y se lee como tal — héroe, puesto, y
          de cuántos. Los tres primeros llevan su metal en el número. */}
      <ol className="dl-placing-rows">
        {placings.map((p) => {
          const n = heroName(p.heroId);
          const nombre = n ? text(n, lang, "") : String(p.heroId);
          return (
            <li className="dl-placing-row" key={p.heroId} data-metal={metalOf(p.place) ?? undefined}>
              <GameImg src={heroImg(p.heroId) ?? ""} alt="" width={32} height={32} loading="lazy" decoding="async" />
              <span className="dl-placing-hero">{nombre}</span>
              <span className="dl-placing-place" title={c.placingTitle(nombre, p.place)}>
                #{p.place}
                <small>/100</small>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Los héroes más jugados, que son además los botones del filtro del historial. */
function TopHeroes({
  heroes,
  activeHero,
  onToggleHero,
}: {
  /** Sale del historial ENTERO, no del filtrado: si siguiera al filtro, elegir
   *  un héroe borraría los botones de los demás y no se podría cambiar. */
  heroes: { heroId: number; matches: number; wins: number }[];
  activeHero: number | null;
  onToggleHero: (heroId: number) => void;
}) {
  const copy = useCopy();
  const { lang } = useLang();
  const c = copy.deadlock.report;

  return (
    <div className="dl-rep-top" role="group" aria-label={c.stats.top}>
      {heroes.slice(0, 5).map((h) => {
        const n = heroName(h.heroId);
        const nombre = n ? text(n, lang, "") : String(h.heroId);
        const activo = activeHero === h.heroId;
        return (
          <button
            type="button"
            className="dl-rep-top-hero"
            key={h.heroId}
            data-active={activo}
            aria-pressed={activo}
            aria-label={c.filterByHero(nombre)}
            title={`${nombre} · ${h.matches}`}
            onClick={() => onToggleHero(h.heroId)}
          >
            <GameImg src={heroImg(h.heroId) ?? ""} alt="" width={34} height={34} loading="lazy" decoding="async" />
            <span>{h.matches}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Un piso de tarjetas en columnas de diario: `useMasonry` las reparte en la
 * columna más corta (ZoTaD, 2/11: "evitar espacios en blanco"). Es un
 * componente para que cada pestaña tenga su propia grilla al montarse.
 */
function Piso({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useMasonry(ref);
  return (
    <div className="dl-profile-aside dl-profile-top dl-masonry" ref={ref}>
      {children}
    </div>
  );
}

export default function DeadlockPlayer({
  accountId,
  tab,
  route,
  navigate,
  onOpenAccount,
  onOpenMatch,
}: {
  accountId?: string;
  /** La pestaña del perfil, el segmento después de la cuenta en la URL. */
  tab?: string;
  route: Route;
  navigate: (r: Route) => void;
  onOpenAccount: (id: number) => void;
  onOpenMatch: (id: number) => void;
}) {
  const copy = useCopy();
  const { lang } = useLang();
  const c = copy.deadlock.report;

  const [query, setQuery] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [cuentas, setCuentas] = useState<SteamAccount[] | null>(null);
  const [historial, setHistorial] = useState<HistoryRow[] | null>(null);
  const [cuenta, setCuenta] = useState<SteamAccount | null>(null);
  /** La visita anterior a este perfil en este navegador, leída antes de pisarla (ver `DeadlockSinceLast`). */
  const [vistoAntes, setVistoAntes] = useState<number | null>(null);
  const [rango, setRango] = useState<PlayerRank | null>(null);
  /**
   * Si el pedido del rango llegó, aunque haya llegado vacío.
   *
   * **Sin esto, un pedido que falla se dibuja como un hecho.** `fetchRank`
   * fallaba en silencio y dejaba `rango` en `null`, y la ficha renderiza con
   * `null` exactamente lo mismo que cuando la API contesta "no tiene rango": el
   * cartel de "Todavía sin partidas rankeadas". Un 429 pasajero se veía, así,
   * como una afirmación sobre el jugador — y al recargar volvía a aparecer el
   * rango. Es el "a veces lo veo y a veces no" que reportó ZoTaD.
   */
  const [rangoListo, setRangoListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** El héroe elegido en "Most played". `null` = sin filtro, historial entero. */
  const [heroFiltro, setHeroFiltro] = useState<number | null>(null);
  /** En qué modo se está mirando el perfil entero. */
  const [modo, setModo] = useState<MatchScope>("all");
  /** Qué temporada mira el perfil. Va antes que el modo: es la primera lupa. */
  const [temporada, setTemporada] = useState<SeasonPick>("all");
  /** Cuántas filas del historial se están dibujando. Crece con el botón del pie. */
  const [verFilas, setVerFilas] = useState(HISTORY_PAGE);
  const id = accountId ? Number(accountId) : null;

  /** En qué héroes entra al top 100 del mundo. No cuesta ningún pedido. */
  const { placings, world } = useHeroPlacings(id);
  /**
   * Con quién jugó y contra quién se cruzó. **Dos pedidos por perfil, no por
   * modo**: el cruce con el filtro se hace en memoria (ver `peersInScope`).
   */
  const { mates, enemies } = usePeers(id);
  /**
   * La carrera por héroe. **No sigue al modo** —es la carrera entera, y la
   * tarjeta lo dice— así que se pide una vez por cuenta y no por click.
   */
  /** La carrera por héroe de la temporada elegida (con "todas", la entera). */
  const carrera = useHeroStats(id, temporada);
  /** El rango partida por partida, para marcar en cuál ascendió. */
  /**
   * El rango después de cada clasificatoria, un pedido por perfil. De acá salen
   * las marcas de ascenso del historial Y el gráfico de rango en el tiempo:
   * los pasos se derivan en memoria, no se piden dos veces.
   */
  const serie = useMemo<RankPoint[]>(() => rankSeriesOf(historial ?? []), [historial]);
  const pasos = useMemo(() => rankSteps(serie), [serie]);

  useEffect(() => {
    if (!id || !Number.isFinite(id)) {
      setHistorial(null);
      setCuenta(null);
      setRango(null);
      setHeroFiltro(null);
      // Volver al buscador deja el filtro como lo encuentra el próximo perfil
      // antes de que llegue su historial: sin esto, la lista aparecería un
      // instante filtrada al modo del jugador anterior.
      setModo("all");
      setTemporada("all");
      return;
    }
    let vivo = true;
    rememberAccount(id);
    const guardado = lastProfile();
    const propio = guardado?.accountId === id ? guardado : null;
    setVistoAntes(visitSince(propio));
    setHistorial(null);
    setError(null);
    // Cambiar de cuenta con un héroe filtrado dejaría el filtro puesto sobre
    // un historial que todavía no llegó — y encima de otro jugador.
    setHeroFiltro(null);
    // Y dejaría abiertas las 60 filas que se pidieron del jugador anterior.
    setVerFilas(HISTORY_PAGE);
    fetchHistory(id).then(
      (h) => {
        if (!vivo) return;
        setHistorial(h);
        /**
         * **Un perfil abre en clasificatorias, si la cuenta tiene.**
         *
         * Es la pregunta con la que alguien entra a un perfil —el suyo o el de
         * otro—: cómo le va en lo que cuenta. Mezclar ahí las normales y la
         * pelea callejera contesta otra cosa, y hasta hoy había que apretar el
         * filtro todas las veces.
         *
         * **El respaldo no es cosmético**: hay cuentas con cero clasificatorias
         * —ranked abrió hace dos semanas— y abrirlas en un modo vacío mostraría
         * un perfil sin una sola cifra, con la pastilla elegida deshabilitada.
         * Con historial en cero también cae acá, y `all` es lo único honesto.
         *
         * Se decide por cuenta y no una sola vez: entrar a otro perfil vuelve a
         * elegir, en vez de arrastrar el modo del jugador anterior.
         */
        // Primero la temporada (la más nueva con partidas, ver
        // `defaultSeason`) y el modo adentro de ella.
        const t = defaultSeason(h.map((r) => r.startTime));
        setTemporada(t);
        const enT = h.filter((r) => inSeason(r.startTime, t));
        setModo(scopeCounts(enT).ranked > 0 ? "ranked" : "all");
      },
      (e) =>
        vivo && setError(e instanceof MatchError && e.code === "NOT_FOUND" ? c.noAccounts : c.apiDown)
    );
    // La ficha de Steam va aparte y **puede fallar sin llevarse la página**: si
    // no llega, se pierden el avatar y el nombre, no el historial.
    fetchAccount(id).then(
      (a) => {
        if (!vivo) return;
        setCuenta(a);
        // Para la portada: "último visto", a un clic.
        // La visita se anota ahora, pero una recarga dentro de la hora no la cierra
        // (ver `nextVisit`): si no, "desde tu última visita" desaparecería al primer F5.
        if (a?.name) rememberProfile({ accountId: id, name: a.name, ...nextVisit(propio) });
      },
      () => undefined
    );
    setRango(null);
    setRangoListo(false);
    fetchRank(id).then(
      (r) => {
        if (!vivo) return;
        setRango(r);
        setRangoListo(true);
      },
      // Falla: `rangoListo` queda en false y la ficha NO afirma nada sobre el
      // rango. Callar es correcto; inventar "no tiene rango" no lo es.
      () => undefined
    );
    return () => {
      vivo = false;
    };
  }, [id, c.apiDown, c.noAccounts]);

  async function buscarNombre(nombre: string) {
    if (nombre.trim()) trackEvent("player_search", { from: "player" });
    if (nombre.trim().length < 2) return;
    setBuscando(true);
    setError(null);
    try {
      setCuentas(await searchAccounts(nombre.trim()));
    } catch {
      setError(c.apiDown);
    } finally {
      setBuscando(false);
    }
  }

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    void buscarNombre(query);
  }

  /**
   * El buscador de la barra superior deja el nombre en `pendingSearch` y
   * navega hasta acá; se recoge una sola vez al montar y se busca sin que
   * haya que apretar el botón otra vez. Sólo cuando la pestaña abre sin cuenta:
   * con un `accountId` en la URL, el perfil manda.
   */
  useEffect(() => {
    if (id) return;
    const pendiente = takePendingSearch();
    if (pendiente) {
      setQuery(pendiente);
      void buscarNombre(pendiente);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // El filtro elige sobre el historial entero (hasta 475 filas medidas); el
  // tope de dibujado se aplica después, sobre lo ya elegido.
  const historialTodo: HistoryRow[] = historial ?? [];
  const porTemporada = seasonCounts(historialTodo.map((r) => r.startTime));
  /**
   * **La temporada se aplica antes que todo**, y de ahí para abajo el perfil
   * entero habla de ella: el modo, la lista, el resumen, la racha y la tarjeta
   * contra tu banda. El 5/11 terminó la temporada 1 y mezclarlas daría un
   * winrate de dos escaleras distintas.
   */
  const historialCompleto: HistoryRow[] =
    temporada === "all" ? historialTodo : historialTodo.filter((r) => inSeason(r.startTime, temporada));
  const serieTemp = useMemo(() => serie.filter((p) => inSeason(p.startTime, temporada)), [serie, temporada]);
  const pico =
    temporada !== "all" && serieTemp.length > 0 ? Math.max(...serieTemp.map((p) => p.badge)) : null;
  /**
   * El rango con que terminó una temporada ya cerrada: la última clasificatoria
   * de esa temporada. Con la Season 1 elegida la ficha es una foto de cómo
   * terminó, no el rango de hoy.
   */
  const temporadaCerrada = temporada !== "all" && SEASONS.some((s) => s.id === temporada && s.end != null && s.end <= Date.now() / 1000);
  const ultimaTemp = serieTemp.length > 0 ? serieTemp.reduce((a, b) => (b.startTime > a.startTime ? b : a)) : null;
  const finalTemp = temporadaCerrada && ultimaTemp ? { season: temporada as number, badge: ultimaTemp.badge } : null;
  /**
   * **El modo se aplica ANTES que el héroe, y de ahí sale todo lo demás.**
   *
   * `enModo` es el historial del jugador tal como lo pidió: si eligió
   * clasificatorias, el perfil entero habla de clasificatorias. El filtro de
   * héroe se apila encima y sólo afecta a la lista y a su resumen, porque es una
   * lupa sobre lo mismo; el modo es otra pregunta.
   */
  const conteos = scopeCounts(historialCompleto);
  const enModo = scopeRows(historialCompleto, modo);
  const filtrado = heroFiltro != null ? enModo.filter((r) => r.heroId === heroFiltro) : enModo;
  const visibles = filtrado.slice(0, verFilas);
  /**
   * **El resumen describe el historial ENTERO, no una ventana.**
   *
   * Describió `visibles` primero y una ventana fija de 15 después, y las dos
   * estaban mal por el mismo motivo: la ficha decía "PARTIDAS 15" —el tamaño de
   * la ventana, no un dato del jugador— justo al lado de "Calibrando · 2 de 8".
   * ZoTaD lo leyó como "tengo 15 clasificatorias y me sigue diciendo que
   * calibro", que es exactamente lo que ese par de números aparenta.
   *
   * Un número que en realidad es una constante de presentación no es una
   * estadística. Ahora las cinco cifras hablan de todo lo que la API devolvió, y
   * la forma reciente vive en su propia tarjeta, que dice sobre cuántas mide.
   */
  const resumen = filtrado.length > 0 ? summarize(filtrado) : null;
  // "Most played" NO sigue al filtro de héroe —si lo hiciera, elegir un héroe
  // borraría los botones de los demás y nadie podría cambiar sin soltarlo
  // primero— pero SÍ sigue al modo: los héroes que más jugás en pelea callejera
  // no tienen por qué ser los de tus clasificatorias.
  const heroesTop = summarize(enModo)?.heroes ?? [];
  // La racha y la forma nunca miran el filtro de héroe (ver el comentario de
  // `DeadlockStreakForm`), pero sí el modo: con "todas" siguen eligiendo solas
  // entre ranked y el historial completo, y con un modo elegido miran ese.
  const corpus = historial ? rankedCorpus(historialCompleto, modo) : null;
  const streak = corpus ? streakOf(corpus.rows) : null;
  const forma = corpus ? formOf(corpus.rows) : null;

  // Tus promedios contra tu banda se piden acá y no en su tarjeta: los leen la
  // tarjeta y los rasgos, y así es un solo pedido.
  const vs = useVsBand(id, rango?.badge ?? 0, temporada);
  /** Las últimas clasificatorias de la temporada elegida, para la suerte de rango. */
  const rankedIds = historialCompleto
    .filter((r) => inScope(r, "ranked"))
    .slice(0, LUCK_MATCHES)
    .map((r) => r.matchId);
  const suerte = useRankLuck(id, rankedIds);
  /** Tus clasificatorias por héroe en la temporada: el piso de "tus héroes contra tu banda". */
  const porHeroe = useMemo(() => {
    const m = new Map<number, number>();
    for (const r of historialCompleto) if (inScope(r, "ranked")) m.set(r.heroId, (m.get(r.heroId) ?? 0) + 1);
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historial, temporada]);
  const heroVs = useHeroVsBand(id, rango?.badge ?? 0, temporada, porHeroe);
  const banda = bandRangeOf(rango?.badge ?? 0);
  const bandaNombre = banda ? copy.deadlock.bands[banda.band] : "";
  const rasgos = useMemo(
    () =>
      corpus
        ? profileTraits({
            rows: corpus.rows,
            vs: vs.status === "ready" ? vs.rows : [],
            streak,
            forma,
            rankNet: trailOf(serieTemp)?.net ?? null,
            mates: peersInScope(mates, corpus.rows),
            now: Date.now() / 1000,
          })
        : [],
    // `streak` y `forma` salen de `corpus`: con él alcanza.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [corpus?.rows, vs, serieTemp, mates]
  );

  /**
   * Las notas de las partidas que se están viendo.
   *
   * Se piden sobre las visibles y no sobre las 475: un pedido de 204 KB por
   * quince partidas, contra 3 MB si se pidieran todas las que el filtro deja.
   */
  const grades = useGrades(
    id,
    visibles.map((m) => m.matchId)
  );

  function alternarHeroe(heroId: number) {
    setHeroFiltro((actual) => (actual === heroId ? null : heroId));
  }

  /**
   * Cambiar de modo **suelta el héroe y vuelve a la primera página**.
   *
   * Un héroe elegido sobre "todas" puede no tener ni una partida en pelea
   * callejera: quedaría una lista vacía con un filtro puesto que el visitante no
   * ve como la causa. Y las filas abiertas del modo anterior no significan nada
   * en el nuevo. Es el mismo criterio que ya se aplica al cambiar de cuenta.
   */
  /** Cambiar de temporada suelta el héroe y, si el modo queda vacío, vuelve a "todas". */
  function cambiarTemporada(t: SeasonPick) {
    setTemporada(t);
    setHeroFiltro(null);
    setVerFilas(HISTORY_PAGE);
    const enT = historialTodo.filter((r) => inSeason(r.startTime, t));
    if (modo !== "all" && scopeCounts(enT)[modo] === 0) setModo("all");
  }

  function cambiarModo(s: MatchScope) {
    setModo(s);
    setHeroFiltro(null);
    setVerFilas(HISTORY_PAGE);
  }

  const reciente = lastProfile();

  /** La pestaña del perfil, de la URL. Sin pestaña (o una que no existe), el resumen. */
  const pestana: ProfileTab = PROFILE_TABS.includes(tab as ProfileTab) ? (tab as ProfileTab) : "overview";
  const tabRoute = (t: ProfileTab): Route => ({
    ...route,
    view: "deadlock",
    dlSection: "player",
    detail: t === "overview" ? String(id) : `${id}/${t}`,
  });
  const irA = (t: ProfileTab) => navigate(tabRoute(t));
  /**
   * El Recap 2026 (ZoTaD, 10/12): una dirección propia (…/player/<id>/recap)
   * que abre la historia a pantalla completa encima del perfil. No es una
   * pestaña más: debajo sigue el resumen, y cerrarla vuelve ahí. Se entra
   * desde el menú de la cuenta (NavAccount) o con el link directo.
   */
  const verRecap = tab === "recap";

  /**
   * Los logros. Salen de lo que el perfil ya bajó, más el archivo de récords
   * (uno solo, cacheado): ver `deadlockAchievements.ts`.
   */
  const records = useRecords();
  /**
   * Los logros, temporada por temporada (ZoTaD, 6/11): la que terminó queda
   * congelada y la vigente arranca de cero. `todos` junta las de todas para
   * la cabecera, ordenados por rareza.
   */
  const logros = useMemo(() => {
    const vacio = { seasons: [] as number[], bySeason: new Map<number, { earned: Achievement[]; next: Achievement[] }>(), todos: [] as Achievement[] };
    if (id == null || !historial) return vacio;
    const vigente = currentSeason().id;
    const seasons = seasonsWithMatches(historialTodo);
    const bySeason = new Map(
      seasons.map((s) => [
        s,
        seasonAchievements({ accountId: id, season: s, history: historialTodo, rankSeries: serie, records, current: s === vigente }),
      ])
    );
    const valor = (a: Achievement) => a.rarity ?? 1;
    const todos = [...bySeason.values()].flatMap((x) => x.earned).sort((a, b) => valor(a) - valor(b));
    return { seasons, bySeason, todos };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, historial, serie, records]);

  /**
   * El resumen de temporada (2026-11-25): de la temporada elegida, o con
   * "todas" de la más nueva con partidas. Todas las partidas de la temporada,
   * no sólo el modo elegido: es la temporada entera de la persona.
   */
  const recap = useMemo(() => {
    if (!historial || historialTodo.length === 0) return null;
    const s = temporada === "all" ? defaultSeason(historialTodo.map((r) => r.startTime)) : temporada;
    if (s === "all") return null;
    const filas = historialTodo.filter((r) => inSeason(r.startTime, s));
    return seasonRecap(s, filas, serie.filter((p) => inSeason(p.startTime, s)), logros.bySeason.get(s)?.earned ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historial, temporada, serie, logros]);

  return (
    <section className="tool">
      <SectionHead eyebrow={copy.deadlock.eyebrow} title={c.searchTitle} lead={c.searchLead} />

      <form className="dl-rep-search" onSubmit={buscar}>
        <input
          className="dl-rep-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={c.placeholder}
          aria-label={c.placeholder}
        />
        <button className="dl-rep-go" type="submit" disabled={buscando}>
          {buscando ? c.searching : c.search}
        </button>
      </form>

      {/* Sin búsqueda ni perfil abierto: el último visto, a un clic. */}
      {!historial && !cuentas && reciente && (
        <p className="dl-recent">
          <span className="dl-recent-label">{copy.home.search.lastSeen}</span>
          <button type="button" className="dl-recent-link" onClick={() => onOpenAccount(reciente.accountId)}>
            {reciente.name}
          </button>
        </p>
      )}

      {error && <p className="dl-notice">{error}</p>}

      {cuentas && cuentas.length === 0 && <p className="dl-notice">{c.noAccounts}</p>}

      {cuentas && cuentas.length > 0 && !historial && (
        <ul className="dl-rep-accounts">
          {cuentas.slice(0, 10).map((a) => (
            <li key={a.accountId}>
              <button className="dl-rep-account" onClick={() => onOpenAccount(a.accountId)}>
                {a.avatar && <img src={a.avatar} alt="" width={40} height={40} loading="lazy" decoding="async" />}
                <span className="dl-rep-account-name">{a.name}</span>
                <span className="dl-rep-account-note">{c.recent(a.recent)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/*
        El perfil en pestañas (ZoTaD, 5/11: "el perfil quedó muy cargado").
        Arriba, siempre: la ficha y las mejores medallas. Abajo, una pestaña
        por pregunta: resumen, partidas, héroes, rango y logros. Cada una con
        su dirección, así se comparte directo (…/player/123/achievements).
        Los pedidos son los mismos que antes: se hacen al abrir el perfil y
        cambiar de pestaña no pide nada.
      */}
      {historial && (
        <>
          <div className="dl-phead">
            {resumen && (
              <div className="box dl-pcard dl-pcard-id dl-chalkboard dl-cred">
                {/* La credencial (ZoTaD, 5/11): pizarrón, la foto de Steam con
                    marco, y de fondo la carta del héroe que más juega. */}
                {heroesTop[0] && heroCard(heroesTop[0].heroId) && (
                  <GameImg
                    className="dl-cred-hero"
                    src={heroCard(heroesTop[0].heroId)!}
                    alt=""
                    width={280}
                    height={380}
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <p className="dl-cred-strip" aria-hidden="true">
                  <span>Vestigo · Deadlock</span>
                  <span>{temporada === "all" ? c.seasons.all : c.seasons.name(temporada)}</span>
                </p>
                <h2 className="box-title dl-pcard-title">{c.cards.profile}</h2>
                <Profile
                  account={cuenta}
                  resumen={resumen}
                  rank={rango}
                  rankReady={rangoListo}
                  world={world}
                  peak={pico}
                  final={finalTemp}
                />
                {/* La tarjeta para compartir sale de lo mismo que dice la ficha. */}
                {id != null && (
                  <DeadlockShareCard
                    data={{
                      accountId: id,
                      name: cuenta?.name ?? String(id),
                      avatar: cuenta?.avatar ?? undefined,
                      badge: rango?.badge ?? 0,
                      peak: pico,
                      matches: resumen.matches,
                      winRate: resumen.winRate,
                      kda: `${resumen.kills.toFixed(1)}/${resumen.deaths.toFixed(1)}/${resumen.assists.toFixed(1)}`,
                      heroes: heroesTop.map((h) => h.heroId),
                      scope: temporada === "all" ? c.seasons.all : c.seasons.name(temporada),
                    }}
                  />
                )}

              </div>
            )}
            <BestAchievements earned={logros.todos} onOpen={() => irA("achievements")} />
          </div>

          <nav className="dl-ptabs" aria-label={c.cards.profile}>
            {PROFILE_TABS.map((t) => (
              <RouteLink
                key={t}
                className="dl-ptab"
                to={tabRoute(t)}
                onNavigate={navigate}
                active={pestana === t}
              >
                {ACH_COPY[lang].tabs[t]}
                {t === "achievements" && logros.todos.length > 0 && <sup>{logros.todos.length}</sup>}
              </RouteLink>
            ))}
          </nav>

          {/* La temporada y el modo mandan sobre todo el perfil menos los
              logros, que son de la carrera entera. */}
          {pestana !== "achievements" && (
              <div className="dl-pickers">
                <DeadlockSeasonPicker
                  pick={temporada}
                  counts={porTemporada}
                  total={historialTodo.length}
                  onChange={cambiarTemporada}
                />
                {/* Rendimiento se mide siempre en clasificatorias: el modo no le cambia nada. */}
                {pestana !== "performance" && <DeadlockScopePicker scope={modo} counts={conteos} onChange={cambiarModo} />}
              </div>
          )}

          {verRecap && id != null && (
            <Suspense fallback={null}>
              <DeadlockYearRecap
                accountId={id}
                name={cuenta?.name ?? String(id)}
                badge={rango?.badge ?? 0}
                rows={historialTodo}
                onClose={() => irA("overview")}
              />
            </Suspense>
          )}

          {pestana === "overview" && <DeadlockSinceLast rows={historialTodo} since={vistoAntes} onOpenMatch={onOpenMatch} />}

          {pestana === "overview" && recap && <DeadlockSeasonRecap recap={recap} player={cuenta?.name ?? String(id)} />}

          {pestana === "overview" && (
            <Piso>
            {/* Tu semana (2026-12-13): los últimos 7 días contra los 7 anteriores. */}
            <DeadlockMyWeek rows={enModo} player={cuenta?.name ?? String(id)} onOpenMatch={onOpenMatch} />
            {rasgos.length > 0 && (
              <div className="box dl-pcard">
                <h2 className="box-title dl-pcard-title">{copy.deadlock.report.traits.title}</h2>
                <p className="detail-note dl-traits-lead">{copy.deadlock.report.traits.lead}</p>
                <DeadlockTraits traits={rasgos} />
              </div>
            )}
            <div className="box dl-pcard">
              <h2 className="box-title dl-pcard-title">{c.cards.activity}</h2>
              <DeadlockActivity rows={enModo} />
            </div>
            {corpus && (
                <div className="box dl-pcard">
                  <DeadlockStreakForm corpus={corpus} streak={streak} forma={forma} />
                </div>
              )}
              {/* Tu compañero de línea ideal (2026-11-25): de los dúos de línea de tu banda. */}
              <DeadlockLanePartnerCard heroIds={heroesTop.map((h) => h.heroId)} badge={rango?.badge ?? 0} route={route} navigate={navigate} />
              <DeadlockPeerCard
                kind="mates"
                peers={mates}
                rows={enModo}
                onOpenAccount={onOpenAccount}
              />
              <DeadlockPeerCard
                kind="enemies"
                peers={enemies}
                rows={enModo}
                onOpenAccount={onOpenAccount}
              />
              <DeadlockStandoutCard state={vs} compact onMore={() => irA("performance")} />
            </Piso>
          )}

          {pestana === "matches" && (
            <div className="page has-rail dl-profile-grid">
              <div className="page-main dl-profile-main">
              <section className="box dl-matches">
              <div className="box-head">
                <h2 className="box-title">{c.history}</h2>
                <span className="box-aside">{c.shown(visibles.length, filtrado.length)}</span>
              </div>
              {/* El filtro va ARRIBA de la lista y no en la ficha lateral: manda
                  sobre las dos columnas, y el lugar donde se ve el efecto más
                  grande es acá. */}

              {/**
               * **Encabezado de columnas, que la lista no tenía.**
               *
               * ZoTaD miró su propio historial y no supo qué era el número al
               * lado del KDA (eran golpes/denies). Una columna sin rótulo no es un
               * dato: es una cifra que el lector tiene que adivinar, y la que no se
               * adivina se ignora. Comparte la misma grilla que la fila, así que
               * cada rótulo cae sobre lo que rotula.
               */}
              <div className="dl-rep-match-head" aria-hidden="true">
                <span className="dl-rep-face" />
                <span className="dl-rep-match-hero">{c.histCols.hero}</span>
                {/* El rango va pegado al héroe en el encabezado Y en la fila: si
                    el orden del DOM difiere entre los dos, cada rótulo cae sobre
                    otra columna — que es exactamente lo que pasó al agregarla. */}
                <span className="dl-rep-match-rank">{c.histCols.rank}</span>
                <span className="dl-rep-match-result">{c.histCols.result}</span>
                <span className="dl-rep-match-grade">{c.histCols.grade}</span>
                <span className="dl-rep-match-kda" title={c.histColsFull.kda}>
                  {c.histCols.kda}
                </span>
                <span className="dl-rep-match-farm" title={c.histColsFull.farm}>
                  {c.histCols.farm}
                </span>
                <span className="dl-rep-match-num">{c.histCols.souls}</span>
                <span className="dl-rep-match-num">{c.histCols.length}</span>
                <span className="dl-rep-match-date">{c.histCols.when}</span>
              </div>

              <ul className="dl-rep-matches">
              {visibles.map((m) => {
                const nombre = heroName(m.heroId);
                const paso = pasos.get(m.matchId);
                /**
                 * El rango que tenía en esa partida, y de dónde venía.
                 *
                 * Sólo el ASCENSO se marca con la flecha. Bajar de rango también
                 * está en los datos, pero un cartel de "descendiste" en tu propio
                 * perfil no es algo que nadie viniera a buscar; en ese caso queda
                 * la insignia sola, que es el dato sin el juicio.
                 */
                const enEsa = paso ? rankOf(paso.badge) : null;
                const nuevo = paso && paso.delta > 0 ? rankOf(paso.badge) : null;
                const previo = paso && paso.delta > 0 && paso.previo > 0 ? rankOf(paso.previo) : null;
                /**
                 * **La flecha sólo si las dos insignias se ven distintas.**
                 *
                 * Arriba del último rango publicado el badge sigue subiendo pero se
                 * dibuja siempre igual —Eternus sin numeral, ver `rankOf`—, así que
                 * 122 → 123 pintaba dos insignias idénticas separadas por una flecha:
                 * la forma visual de "cambiaste de rango" puesta sobre un rango que
                 * no cambió. Ahí la insignia sola dice lo mismo sin prometer nada.
                 */
                const cambioVisible =
                  nuevo && previo && (nuevo.img !== previo.img || nuevo.sub !== previo.sub);
                const subio = cambioVisible ? nuevo : null;
                const desde = cambioVisible ? previo : null;
                return (
                  <li key={m.matchId}>
                    <button
                      className={`dl-rep-match ${m.won ? "is-win" : "is-loss"}`}
                      onClick={() => onOpenMatch(m.matchId)}
                    >
                      <GameImg
                        className="dl-rep-face"
                        src={heroImg(m.heroId) ?? ""}
                        alt={nombre ? text(nombre, lang, "") : ""}
                        width={44}
                        height={44}
                        loading="lazy" decoding="async"
                      />
                      <span className="dl-rep-match-hero">
                        {/* El nombre en su propio `<span>`: la elipsis necesita un
                            elemento al que agarrarse, y con el nombre como nodo de
                            texto suelto la regla terminaba recortando la insignia
                            de ascenso que va al lado. */}
                        <span className="dl-rep-hero-name">
                          {nombre ? text(nombre, lang, "") : m.heroId}
                        </span>
                      </span>

                      {/**
                       * El rango que el jugador tenía en esa partida, siempre que
                       * exista — y **el ascenso mostrado como el cambio que fue**:
                       * la insignia vieja, una flecha y la nueva. "Eternus 3 →
                       * Eternus 4" cuenta algo; una insignia sola sólo dice dónde
                       * quedó, que es justo lo que la fila de al lado ya dice.
                       */}
                      <span className="dl-rep-match-rank">
                        {subio && desde && paso ? (
                          <span
                            className="dl-rankup"
                            title={c.rankUpTitle(rankLabel(desde, lang), rankLabel(subio, lang))}
                          >
                            <RankBadge badge={paso.previo} height={RANKUP_H} title="" />
                            <em aria-hidden="true">→</em>
                            <RankBadge
                              className="dl-rankup-new"
                              badge={paso.badge}
                              height={RANKUP_H}
                              title=""
                            />
                          </span>
                        ) : (
                          paso &&
                          enEsa && (
                            <RankBadge className="dl-rep-rank" badge={paso.badge} height={RANK_H} />
                          )
                        )}
                      </span>
                      <span className="dl-rep-match-result">{m.won ? c.win : c.loss}</span>
                      <span className="dl-rep-match-grade">
                        {(() => {
                          const g = grades.get(m.matchId);
                          if (!g) return null;
                          // Por qué esa letra, sin abrir la partida (2026-12-16): la señal que más
                          // restó (o sumó), con la misma frase que el informe en el tooltip.
                          const v = gradeVerdict(g);
                          const nombre = v ? (c.signals[v.signal.id as keyof typeof c.signals] ?? v.signal.id) : "";
                          const share = (x: number) => `${(x * 100).toLocaleString(lang, { maximumFractionDigits: 1 })}%`;
                          const frase = v
                            ? (v.bad ? c.costMost : c.helpedMost)({
                                signal: nombre,
                                mine: share(v.signal.share),
                                typical: share(v.signal.typical),
                                hero: text(heroName(m.heroId) ?? undefined, lang, ""),
                              })
                            : undefined;
                          return (
                            <>
                              <em data-grade={g.letter} title={frase}>
                                {g.letter}
                              </em>
                              {v && (
                                <small className="dl-grade-why" data-tone={v.bad ? "bad" : "good"} aria-label={frase}>
                                  {gradeWhy(v.signal.id, v.bad, lang)}
                                </small>
                              )}
                            </>
                          );
                        })()}
                      </span>
                      <span className="dl-rep-match-kda">
                        {m.kills}/{m.deaths}/{m.assists}
                      </span>
                      {/* Golpes y denies, en ese orden: es el par que el jugador de
                          este género ya lee junto. */}
                      <span className="dl-rep-match-farm" title={c.farmTitle(m.lastHits, m.denies)}>
                        {m.lastHits}/{m.denies}
                      </span>
                      <span className="dl-rep-match-num">{m.netWorth.toLocaleString(lang)}</span>
                      <span className="dl-rep-match-num">{mmss(m.durationS)}</span>
                      <span className="dl-rep-match-date">{fecha(m.startTime, lang)}</span>
                      {/* La insignia por fila se fue: `ranked_display_badge` da 0
                          en las 475 partidas medidas, así que no dibujaba nunca.
                          El rango de cada partida ahora sale de `mmr-history` y se
                          muestra donde importa: en la que ascendió. */}
                    </button>
                  </li>
                );
              })}
              </ul>

              {/* Sólo cuando hay algo más que mostrar. Un botón que no hace nada
                  es peor que ningún botón. */}
              {visibles.length < filtrado.length && (
                <button
                  type="button"
                  className="dl-more"
                  onClick={() => setVerFilas((n) => n + HISTORY_PAGE)}
                >
                  {c.showMore}
                </button>
              )}
              </section>
              </div>
              <aside className="page-rail is-first dl-profile-aside">
              {heroesTop.length > 0 && (
                <div className="box dl-pcard">
                  <h2 className="box-title dl-pcard-title">{c.cards.heroes}</h2>
                  <TopHeroes
                    heroes={heroesTop}
                    activeHero={heroFiltro}
                    onToggleHero={alternarHeroe}
                  />
                </div>
              )}
              </aside>
            </div>
          )}

          {pestana === "heroes" && (
            <Piso>
              <HeroPlacings placings={placings} />
              <DeadlockCareerHeroes stats={carrera} season={temporada === "all" ? null : temporada} />
              <DeadlockHeroFitCard stats={carrera} badge={rango?.badge ?? 0} />
              <DeadlockHeroVsBandCard state={heroVs} band={bandaNombre} />
              {/* Tus counters (2026-12-09): contra quién te va peor y mejor a vos. */}
              {id !== null && <DeadlockMyCountersCard accountId={id} pick={temporada} />}
              {/* El parche y tus héroes (2026-12-11): qué les cambió y cómo te fue antes y después. */}
              <DeadlockPatchHeroesCard rows={historialTodo} route={route} navigate={navigate} />
              <DeadlockBuildVsBandCard
                accountId={id}
                badge={rango?.badge ?? 0}
                band={bandaNombre}
                pick={temporada}
              />
            </Piso>
          )}

          {pestana === "performance" && (
            <Piso>
              <DeadlockPerformance state={vs} />
              {id != null && historial && (
                <Suspense fallback={null}>
                  <DeadlockImpactHistory
                    accountId={id}
                    history={historialTodo}
                    lang={lang}
                    matchLink={(matchId, label) => (
                      <button type="button" className="dl-imph-row" onClick={() => onOpenMatch(matchId)}>
                        {label}
                      </button>
                    )}
                  />
                  <DeadlockItemHistory accountId={id} history={historialTodo} lang={lang} />
                </Suspense>
              )}
            </Piso>
          )}

          {pestana === "rank" && (
            <Piso>
              <DeadlockRankTrail points={serieTemp} />
            {/* En una temporada cerrada no hay próximo rango: es una foto. */}
            {!temporadaCerrada && rango && rango.badge > 0 && rango.progress != null && (
              <div className="box dl-pcard dl-pcard-climb">
                <h2 className="box-title dl-pcard-title">{c.cards.climb}</h2>
                <DeadlockRankCalc
                  badge={rango.badge}
                  progress={rango.progress}
                  streak={rango.streak}
                  at={rango.lastRankedAt}
                />
              </div>
            )}
              <DeadlockRankLuckCard state={suerte} />
            </Piso>
          )}

          {pestana === "achievements" && <DeadlockAchievements seasons={logros.seasons} bySeason={logros.bySeason} />}
        </>
      )}
    </section>
  );
}
