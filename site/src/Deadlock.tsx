import DeadlockHeroFaq from "./DeadlockHeroFaq";
import { useState, type CSSProperties } from "react";
import RouteLink from "./RouteLink";
import DeadlockHeroLinks from "./DeadlockHeroLinks";
import type { Route } from "./route";
import SectionHead from "./SectionHead";
import { useLocale, useLang } from "./i18n";
import { useCopy } from "./deadlockCopy";
import DeadlockBuildShop from "./DeadlockBuildShop";
import DeadlockMastery from "./DeadlockMastery";
import DeadlockModePicker from "./DeadlockModePicker";
import { usePatches } from "./deadlockPatchesData";
import {
  useHeroes,
  bandBadge,
  BRAWL,
  PUBLISHED_BAND,
  ON_FALLBACK_BAND,
  patchMovers,
  tierRange,
  type BandId,
  type Hero,
} from "./deadlockData";
import { heroes as heroSlugs } from "./deadlockSlugs";
import GameImg from "./GameImg";
import { safeHref } from "./safeHref";
import { CANDIDATES, CANDIDATES_EDITION, candidatesVisible, stickerOf } from "./deadlockCandidates";
import gameArt from "@deadlock/game-art.json";

/** El arte de fondo de cada héroe y quiénes traen caras de ánimo. */
const FONDOS: Record<string, string> = gameArt.backgrounds;
const CARAS = new Set<string>(gameArt.moods);

/**
 * La cara de ánimo del juego según la letra. Los de S festejan (la
 * cara de la racha) y los de D están golpeados (la de poca vida); el resto
 * queda con el retrato de siempre.
 */
function caraDe(card: string, tier: string | undefined): string {
  const m = card.match(/\/(\w+)_card\.webp$/);
  if (!m || !CARAS.has(m[1])) return card;
  if (tier === "S") return card.replace(/_card\.webp$/, "_card_gloat.webp");
  if (tier === "D") return card.replace(/_card\.webp$/, "_card_critical.webp");
  return card;
}

/** La cara de festejo, para cuando se pasa el mouse: cualquier héroe se agranda. */
const festejo = (card: string): string => caraDe(card, "S");

/**
 * La tier list de héroes de Deadlock.
 *
 * Comparte el tema del sitio (`codex.css`) y el esqueleto de la página de meta de
 * TFT a propósito: es el mismo producto contestando la misma pregunta sobre otro
 * juego, y dos lenguajes visuales lo harían leer como dos sitios pegados.
 *
 * Lo que NO comparte es el orden de lectura. En TFT la unidad es la comp, que se
 * abre para ver su plan; acá la unidad es el héroe y no hay nada que abrir
 * todavía, así que la fila entera cabe de un vistazo y la lista se lee de
 * corrido.
 */

const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;

/**
 * El número con su signo, para el tooltip que respalda cada etiqueta.
 *
 * La etiqueta dice "Difícil" y el tooltip dice por qué y cuánto. Sin el número
 * atrás, la etiqueta sería una opinión — es la misma regla que las etiquetas de
 * comp de TFT, que siempre imprimen el dato que las respalda.
 */
const signed = (n: number | undefined): string =>
  n === undefined ? "—" : `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(1)}`;

const TIER_ORDER = ["S", "A", "B", "C", "D"];

/**
 * Las marcas de la esquina del retrato, dibujadas y no escritas: un glifo
 * (◆ ▲) cambia de tamaño y de peso según la fuente que lo resuelva, y en la
 * dirección A todas las marcas son el mismo cuadrado de 16 px.
 */
function MarkIcon({ kind }: { kind: "hard" | "easy" | "up" | "down" }) {
  if (kind === "up" || kind === "down") {
    return (
      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
        <path d={kind === "up" ? "M4 1 7.5 7h-7Z" : "M4 7 .5 1h7Z"} fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
      <path
        d="M4 .7 7.3 4 4 7.3.7 4Z"
        fill={kind === "hard" ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/**
 * Un héroe dentro de su banda.
 *
 * **Sólo el retrato, el nombre y los dos números.** Todo lo demás —el puesto,
 * las etiquetas con su texto, la build— vive en el panel que se abre debajo de
 * la banda: en 66px de ancho no entra una palabra como "Subiendo".
 *
 * Las etiquetas se conservan como glifo en la esquina, con el mismo `title` y
 * el mismo número atrás que tenían de fila, que es la regla del proyecto — una
 * etiqueta sin el dato que la respalda es una opinión.
 */
function HeroTile({
  hero,
  tier,
  to,
  onNavigate,
}: {
  hero: Hero;
  /** La letra de la banda: elige la cara de ánimo. */
  tier?: string;
  /** La página del héroe: el tile es un enlace de verdad, no un botón. */
  to: Route;
  onNavigate: (route: Route) => void;
}) {
  const copy = useCopy();
  const fondo = FONDOS[String(hero.heroId)];
  const [encima, setEncima] = useState(false);
  const retrato = hero.card ? (encima ? festejo(hero.card) : caraDe(hero.card, tier)) : hero.card;

  return (
    <li
      className="dl-tile"
      data-thin={hero.thinData === true}
      /**
       * El color propio del héroe, el que usa el juego en su pantalla de
       * selección. Tiñe el filo de arriba y el resplandor al abrirlo.
       *
       * **Va como variable y no como estilo directo** para que el CSS decida
       * cuánto de ese color usa en cada lugar; y sin color declarado cae al oro
       * del tema, que es el comportamiento que teníamos antes de esto.
       */
      style={
        hero.color || fondo
          ? ({
              ...(hero.color ? { "--dl-hero": hero.color } : {}),
              ...(fondo ? { "--dl-hero-bg": `url(${fondo})` } : {}),
            } as CSSProperties)
          : undefined
      }
    >
      <RouteLink
        className="dl-tile-btn"
        to={to}
        onNavigate={onNavigate}
        aria-label={copy.deadlock.buildCard.toggle(hero.name)}
        onMouseEnter={() => setEncima(true)}
        onMouseLeave={() => setEncima(false)}
      >
        <span className="dl-tile-face">
          {/* El retrato pintado de la tarjeta del juego (`*_card`, el de la
              pantalla de selección), no el ícono chico con contorno del HUD:
              pedido de ZoTaD el 2026-09-23 para que la tier list se vea como el
              juego. Sin tarjeta cae al ícono. */}
          {retrato || hero.img ? (
            <GameImg src={retrato || hero.img} alt="" loading="lazy" decoding="async" width={58} height={72} />
          ) : (
            <span className="dl-portrait-fallback">{hero.name.slice(0, 2)}</span>
          )}

          {hero.difficulty && (
            <span
              className="dl-tile-mark"
              data-kind={hero.difficulty}
              title={`${copy.deadlock.difficulty[hero.difficulty]} — ${copy.deadlock.why.skillGap(
                signed(hero.skillGap),
              )}`}
            >
              <MarkIcon kind={hero.difficulty} />
            </span>
          )}

          {hero.momentum && (
            <span
              className="dl-tile-trend"
              data-kind={hero.momentum}
              title={`${copy.deadlock.momentum[hero.momentum]} — ${copy.deadlock.why.trend(signed(hero.trend))}`}
            >
              <MarkIcon kind={hero.momentum} />
            </span>
          )}
        </span>

        <span className="dl-tile-name" title={hero.name}>
          {hero.name}
        </span>
        <span className="dl-tile-wr">{pct(hero.winRate)}</span>
        <span className="dl-tile-pr">{pct(hero.pickRate)}</span>
      </RouteLink>
    </li>
  );
}

/**
 * El historial de parches del juego.
 *
 * **Los ordena y encabeza por la fecha de publicación, no por el título.** Valve
 * nombra cada parche por la fecha de su build: el que llegó a los jugadores el
 * 2026-07-28 se llama "06-30-2026 Update". Poner el título adelante haría que la
 * lista pareciera desordenada, así que la fecha manda y el nombre va al lado —
 * con una nota que lo explica, porque es raro y no es culpa nuestra.
 *
 * El enlace sale del propio feed y va al foro oficial. Es la única salida a otro
 * sitio que tiene la página, y es a la fuente.
 */
export function PatchHistory({ limit, boxed = false }: { limit?: number; boxed?: boolean } = {}) {
  const copy = useCopy();
  const locale = useLocale();
  const file = usePatches();
  if (!file || file.patches.length === 0) return null;

  const fecha = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });

  return (
    <section className={boxed ? "box dl-history" : "dl-history"}>
      {/* En el rail la caja que lo contiene ya tiene título: este encabezado se
          apaga ahí desde `views.css`. */}
      <div className="box-head dl-history-head">
        <h2 className="box-title">{copy.deadlock.patch.history}</h2>
        <p className="box-lead dl-history-note">{copy.deadlock.patch.nameNote}</p>
      </div>

      <ol className="dl-history-list">
        {file.patches.slice(0, limit ?? file.patches.length).map((p, i) => (
          <li key={p.date} className="dl-history-row" data-current={i === 0 ? "" : undefined}>
            <span className="dl-history-date">{fecha(p.date)}</span>
            <span className="dl-history-name">
              {p.title}
              {i === 0 && <span className="dl-history-tag">{copy.deadlock.patch.current}</span>}
            </span>
            {safeHref(p.link) && (
              <a className="dl-history-link" href={safeHref(p.link)} target="_blank" rel="noopener noreferrer">
                {copy.deadlock.patch.read}
              </a>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** La ruta de la página de un héroe, desde cualquier pestaña. */
const toHero = (route: Route, h: Hero): Route => ({
  ...route,
  view: "deadlock",
  dlSection: "meta",
  detail: heroSlugs.toSlug.get(String(h.heroId)),
});

/**
 * Desde Street Brawl, el héroe abre su ficha de la pestaña Héroes y no la
 * build: la build se mide en clasificatorias, y en un modo de 13 minutos con
 * objetos propios no es la que conviene.
 */
const toHeroSheet = (route: Route, h: Hero): Route => ({
  ...route,
  view: "deadlock",
  dlSection: "heroes",
  detail: heroSlugs.toSlug.get(String(h.heroId)),
});

/** Las cuatro cifras de un héroe, en una fila (Cowan 2001: cuatro, no más). */
function HeroKpis({ hero }: { hero: Hero }) {
  const copy = useCopy();
  const k = copy.deadlock.heroPage.kpis;
  const trendKind = hero.trend === undefined ? "" : hero.trend > 0 ? "is-good" : "is-bad";
  return (
    <div className="kpis dl-hero-kpis">
      <div className="kpi is-accent">
        <span className="kpi-value">{pct(hero.winRate)}</span>
        <span className="kpi-label">{k.winRate}</span>
      </div>
      <div className="kpi">
        <span className="kpi-value">{pct(hero.pickRate)}</span>
        <span className="kpi-label">{k.pickRate}</span>
      </div>
      <div
        className="kpi"
        title={hero.skillGap === undefined ? undefined : copy.deadlock.why.skillGap(signed(hero.skillGap))}
      >
        <span className="kpi-value">{hero.skillGap === undefined ? "—" : signed(hero.skillGap)}</span>
        <span className="kpi-label">{k.skillGap}</span>
      </div>
      <div
        className={`kpi ${trendKind}`}
        title={hero.trend === undefined ? undefined : copy.deadlock.why.trend(signed(hero.trend))}
      >
        <span className="kpi-value">{hero.trend === undefined ? "—" : signed(hero.trend)}</span>
        <span className="kpi-label">{k.trend}</span>
      </div>
    </div>
  );
}

/**
 * La página de un héroe, propia desde el rediseño del 2026-09-06.
 *
 * Antes el detalle se desplegaba debajo de su fila y `/deadlock/viscous`
 * empezaba con la tier list de los otros 37: quien llegaba desde Google veía
 * la tier list, no a Viscoso. Ahora: cabecera con cuatro cifras, sub-pestañas
 * ancladas a las secciones de la build, y al pie el anterior y el siguiente
 * de la tier list.
 */
function HeroPage({
  hero,
  heroes,
  route,
  navigate,
  picker,
  metaLine,
  bandName,
}: {
  hero: Hero;
  heroes: Hero[];
  route: Route;
  navigate: (route: Route) => void;
  picker: React.ReactNode;
  metaLine: React.ReactNode;
  bandName: string;
}) {
  const copy = useCopy();
  const hp = copy.deadlock.heroPage;
  const idx = heroes.indexOf(hero);
  const prev = idx > 0 ? heroes[idx - 1] : null;
  const next = idx >= 0 && idx < heroes.length - 1 ? heroes[idx + 1] : null;
  const back: Route = { ...route, view: "deadlock", dlSection: "meta", detail: undefined };

  return (
    <main className="deadlock deadlock-hero">
      <SectionHead
        eyebrow={
          <RouteLink className="sechead-back" to={back} onNavigate={navigate}>
            ← {copy.deadlock.title}
            {copy.deadlock.titleBreak}
          </RouteLink>
        }
        title={copy.deadlock.buildOf(hero.name)}
        accent={hero.tier}
        controls={picker}
        meta={metaLine}
      />

      <div className="page">
        <DeadlockHeroLinks route={route} navigate={navigate} slug={heroSlugs.toSlug.get(String(hero.heroId))} name={hero.name} current="build" />
        <header className="box dl-hero-head">
          {/* La foto de su carta sobre su arte, con la cara de ánimo de su letra,
              como en la tier list. Sin carta, el ícono de siempre. */}
          {hero.card ? (
            <span
              className="dl-hero-photo"
              style={
                {
                  ...(FONDOS[String(hero.heroId)] ? { "--dl-hero-bg": `url(${FONDOS[String(hero.heroId)]})` } : {}),
                  ...(hero.color ? { "--dl-hero": hero.color } : {}),
                } as CSSProperties
              }
            >
              <GameImg src={caraDe(hero.card, hero.tier)} alt="" width={112} height={132} />
            </span>
          ) : (
            hero.img && <GameImg className="dl-hero-face" src={hero.img} alt="" width={96} height={96} />
          )}
          <div className="dl-hero-id">
            <span className="dl-hero-rank">{hp.rank(String(idx + 1), String(heroes.length))}</span>
            <span className="dl-chips">
              {hero.difficulty && (
                <span
                  className="dl-chip"
                  data-kind={hero.difficulty}
                  title={copy.deadlock.why.skillGap(signed(hero.skillGap))}
                >
                  {copy.deadlock.difficulty[hero.difficulty]}
                </span>
              )}
              {hero.momentum && (
                <span className="dl-chip" data-kind={hero.momentum} title={copy.deadlock.why.trend(signed(hero.trend))}>
                  <span aria-hidden="true">{hero.momentum === "up" ? "▲" : "▼"}</span>{" "}
                  {copy.deadlock.momentum[hero.momentum]}
                </span>
              )}
              {hero.thinData && (
                <span className="dl-chip" data-kind="thin" title={copy.deadlock.thinWhy}>
                  {copy.deadlock.thin}
                </span>
              )}
            </span>
          </div>
          <HeroKpis hero={hero} />
        </header>

        {/* Cinco anclas, fijas al scrollear. Apuntan a las partes del tablero
            de build (DeadlockBuildShop) y a la maestría; no reordenan nada. */}
        <nav className="seg dl-hero-tabs" aria-label={hero.name}>
          <a href="#dl-build">{hp.tabs.build}</a>
          <a href="#dl-buy">{hp.tabs.buy}</a>
          <a href="#dl-skills">{hp.tabs.skills}</a>
          <a href="#dl-counters">{hp.tabs.counters}</a>
          <a href="#dl-mastery">{hp.tabs.mastery}</a>
        </nav>

        <div className="dl-band-panel dl-hero-body">
          <DeadlockBuildShop heroId={hero.heroId} heroName={hero.name} heroWinRate={hero.winRate} />
          <DeadlockMastery heroId={hero.heroId} />
          {bandName && <DeadlockHeroFaq
            hero={hero}
            rank={idx + 1}
            of={heroes.length}
            bandName={bandName}
            buildName={(d, t) => copy.deadlock.buildCard.name(copy.deadlock.buildCard.damage[d as "weapon"], copy.deadlock.buildCard.trait[t as "dps"])}
          />}
        </div>

        <nav className="next-steps" aria-label={copy.deadlock.next.label}>
          {prev && (
            <RouteLink className="next-step" to={toHero(route, prev)} onNavigate={navigate}>
              <span className="next-step-label">
                ← {hp.prev} · {prev.tier}
              </span>
              <span className="next-step-title">{prev.name}</span>
            </RouteLink>
          )}
          <RouteLink className="next-step" to={back} onNavigate={navigate}>
            <span className="next-step-label">{copy.deadlock.next.label}</span>
            <span className="next-step-title">{hp.back}</span>
          </RouteLink>
          {/* La página de la tier list es la build y nada más; kit, números e
              historia viven en la ficha de la pestaña Héroes. */}
          <RouteLink
            className="next-step"
            to={{ ...route, view: "deadlock", dlSection: "heroes", detail: heroSlugs.toSlug.get(String(hero.heroId)) }}
            onNavigate={navigate}
          >
            <span className="next-step-label">{copy.deadlock.tabs.heroes}</span>
            <span className="next-step-title">{hp.full(hero.name)}</span>
          </RouteLink>
          {next && (
            <RouteLink className="next-step" to={toHero(route, next)} onNavigate={navigate}>
              <span className="next-step-label">
                {hp.next} · {next.tier} →
              </span>
              <span className="next-step-title">{next.name}</span>
            </RouteLink>
          )}
        </nav>
      </div>
    </main>
  );
}

/**
 * Una banda de tier, dirección A del rediseño (2026-09-16): la letra en un
 * bloque rectangular a la izquierda, con cuántos héroes tiene y el rango de
 * winrate que la define; los héroes fluyen a la derecha. Cada tile es un
 * enlace a la página del héroe.
 *
 * La insignia de la banda ya no se repite en cada fila: el selector de arriba
 * la muestra una vez, y cinco copias de la misma insignia no decían nada nuevo.
 */
function TierBand({
  tier,
  heroes,
  route,
  navigate,
  linkTo = toHero,
}: {
  tier: string;
  heroes: Hero[];
  route: Route;
  navigate: (route: Route) => void;
  linkTo?: (route: Route, h: Hero) => Route;
}) {
  const copy = useCopy();
  const locale = useLocale();
  const { min, max } = tierRange(tier);
  const n = (x: number) => (x * 100).toLocaleString(locale, { maximumFractionDigits: 1 });
  const p = (x: number) => `${n(x)}%`;
  const range =
    min !== undefined && max !== undefined
      ? `${n(min)}–${p(max)}`
      : min !== undefined
        ? `≥ ${p(min)}`
        : max !== undefined
          ? `< ${p(max)}`
          : "";

  return (
    <section className="dl-tier" data-tier={tier} aria-label={`${tier} · ${copy.deadlock.tierCount(heroes.length)}`}>
      <div className="dl-tier-mark">
        <span className="dl-tier-letter">{tier}</span>
        <span className="dl-tier-sub">{copy.deadlock.tierCount(heroes.length)}</span>
        {range && <span className="dl-tier-sub">{range}</span>}
      </div>

      <ol className="dl-tiles">
        {heroes.map((h) => (
          <HeroTile key={h.heroId} hero={h} tier={tier} to={linkTo(route, h)} onNavigate={navigate} />
        ))}
      </ol>
    </section>
  );
}

/** Una fila del rail: retrato, nombre y una cifra. */
function RailRow({
  hero,
  figure,
  route,
  navigate,
  linkTo = toHero,
}: {
  hero: Hero;
  figure: React.ReactNode;
  route: Route;
  navigate: (route: Route) => void;
  linkTo?: (route: Route, h: Hero) => Route;
}) {
  return (
    <li>
      <RouteLink className="dl-rail-row" to={linkTo(route, hero)} onNavigate={navigate}>
        {hero.img && <GameImg src={hero.img} alt="" width={32} height={32} loading="lazy" decoding="async" />}
        <span className="dl-rail-name">{hero.name}</span>
        <span className="dl-rail-figure">{figure}</span>
      </RouteLink>
    </li>
  );
}

export default function Deadlock({
  route,
  navigate,
  band,
  picker,
  open,
  brawl = false,
}: {
  route: Route;
  navigate: (route: Route) => void;
  band: BandId;
  picker: React.ReactNode;
  /** El slug del héroe abierto, si la URL trae uno. */
  open?: string;
  onOpen?: (slug?: string) => void;
  /**
   * La tier list de Street Brawl (`/deadlock/street-brawl`, 2026-09-24): la
   * misma página sobre otra lista, sin bandas y sin página de build propia.
   */
  brawl?: boolean;
}) {
  const copy = useCopy();
  const locale = useLocale();
  const { lang } = useLang();
  const meta = useHeroes(brawl ? BRAWL : band);
  const linkTo = brawl ? toHeroSheet : toHero;
  const modes = <DeadlockModePicker route={route} navigate={navigate} brawl={brawl} />;

  const insignia = bandBadge(band);
  const movers = patchMovers(meta?.heroes ?? []);

  const metaLine = meta && (
    <span className="dl-meta-line">
      {!brawl && insignia.img && <GameImg src={insignia.img} alt="" width={18} height={18} />}
      {meta.file.matches === 0
        ? copy.deadlock.emptyBand
        : `${copy.deadlock.sample(meta.file.matches.toLocaleString(locale), meta.file.from, meta.file.to)} · ${
            meta.file.crossesPatch
              ? copy.deadlock.patch.blend(meta.file.patch.title, Math.round((meta.file.patchShare ?? 0) * 100))
              : copy.deadlock.patch.since(meta.file.patch.title)
          }${
            meta.file.postSource === "live"
              ? ` · ${copy.deadlock.patch.live(
                  meta.file.snapshotUntil
                    ? new Date(meta.file.snapshotUntil).toLocaleDateString(locale, { day: "numeric", month: "short" })
                    : null,
                )}`
              : ""
          }`}
    </span>
  );

  /**
   * `heroSlugs` sale de la banda PUBLICADA: un héroe que falta en ella no tiene
   * slug y `toSlug.get` da `undefined`; el `!!slug` evita que
   * `undefined === undefined` abra un héroe sin que nadie lo pida.
   */
  const abierto =
    meta && open && !brawl
      ? meta.heroes.find((h) => {
          const slug = heroSlugs.toSlug.get(String(h.heroId));
          return !!slug && slug === open;
        })
      : undefined;

  if (meta && abierto) {
    return (
      <HeroPage
        hero={abierto}
        heroes={meta.heroes}
        route={route}
        navigate={navigate}
        picker={picker}
        metaLine={metaLine}
        bandName={brawl ? "" : copy.deadlock.bands[band]}
      />
    );
  }

  const masJugados = meta ? [...meta.heroes].sort((a, b) => b.pickRate - a.pickRate).slice(0, 5) : [];
  const topS = meta?.heroes[0];
  // Los baneos sólo existen en clasificatorias, y sólo si la banda llegó al
  // piso de muestra (ver `bans.ts` en la pipeline).
  const bans = !brawl ? meta?.file.bans : undefined;
  const masBaneados =
    meta && bans
      ? [...meta.heroes]
          .filter((h) => (h.banRate ?? 0) > 0)
          .sort((a, b) => (b.banRate ?? 0) - (a.banRate ?? 0))
          .slice(0, 5)
      : [];

  return (
    <main className="deadlock deadlock-meta">
      {/* Una línea: título a la izquierda, selector de banda a la derecha, la
          ficha técnica de la medición debajo. El selector no va en Parches: el
          historial es el mismo para todas las bandas. */}
      <SectionHead
        eyebrow={copy.deadlock.eyebrow}
        title={brawl ? copy.deadlock.brawl.title : copy.deadlock.title}
        accent={brawl ? copy.deadlock.brawl.titleBreak : copy.deadlock.titleBreak}
        lead={
          brawl
            ? [copy.deadlock.brawl.lead, copy.deadlock.brawl.note]
            : [
                copy.deadlock.lead,
                copy.deadlock.note,
                meta && ON_FALLBACK_BAND ? copy.deadlock.fallback(copy.deadlock.bands[PUBLISHED_BAND]) : null,
              ]
        }
        controls={
          brawl ? (
            modes
          ) : (
            // Uno arriba del otro: en fila le comen el ancho al título.
            <div className="dl-controls">
              {modes}
              {picker}
            </div>
          )
        }
        meta={metaLine}
      />

      {!meta ? (
        <p className="detail-note dl-loading">{copy.deadlock.loading}</p>
      ) : (
        <div className="page has-rail">
          <div className="page-main">
            <>
              <div className="dl-bands">
                {TIER_ORDER.map((tier) => {
                  const heroes = meta.heroes.filter((h) => h.tier === tier);
                  if (heroes.length === 0) return null;
                  return (
                    <TierBand
                      key={tier}
                      tier={tier}
                      heroes={heroes}
                      route={route}
                      navigate={navigate}
                      linkTo={linkTo}
                    />
                  );
                })}
              </div>

              <p className="dl-tier-note">{brawl ? copy.deadlock.brawl.legend : copy.deadlock.rail.legend}</p>
              <p className="dl-tier-note" lang={lang}>
                {brawl ? copy.deadlock.brawl.footnote : copy.deadlock.footnote}
              </p>

              {/* La página termina con un siguiente paso, no con el pie legal. */}
              <nav className="next-steps" aria-label={copy.deadlock.next.label}>
                {topS && !brawl && (
                  <RouteLink className="next-step" to={toHero(route, topS)} onNavigate={navigate}>
                    <span className="next-step-label">{copy.deadlock.next.label}</span>
                    <span className="next-step-title">{copy.deadlock.next.topHero(topS.name)}</span>
                  </RouteLink>
                )}
                {/* La otra lista: de Street Brawl a clasificatorias y al revés. */}
                <RouteLink
                  className="next-step"
                  to={{ ...route, view: "deadlock", dlSection: brawl ? "meta" : "street-brawl", detail: undefined }}
                  onNavigate={navigate}
                >
                  <span className="next-step-label">{copy.deadlock.mode.label}</span>
                  <span className="next-step-title">
                    {brawl ? copy.deadlock.next.ranked : copy.deadlock.next.brawl}
                  </span>
                </RouteLink>
                <RouteLink
                  className="next-step"
                  to={{ ...route, view: "deadlock", dlSection: "items", detail: undefined }}
                  onNavigate={navigate}
                >
                  <span className="next-step-label">{copy.deadlock.tabs.items}</span>
                  <span className="next-step-title">{copy.deadlock.next.items}</span>
                </RouteLink>
                <RouteLink
                  className="next-step"
                  to={{ ...route, view: "deadlock", dlSection: "comebacks", detail: undefined }}
                  onNavigate={navigate}
                >
                  <span className="next-step-label">{copy.deadlock.tabs.comebacks}</span>
                  <span className="next-step-title">{copy.deadlock.next.comebacks}</span>
                </RouteLink>
                <RouteLink
                  className="next-step"
                  to={{ ...route, view: "deadlock", dlSection: "player", detail: undefined }}
                  onNavigate={navigate}
                >
                  <span className="next-step-label">{copy.deadlock.tabs.player}</span>
                  <span className="next-step-title">{copy.deadlock.next.profile}</span>
                </RouteLink>
              </nav>
            </>
          </div>

          <aside className="page-rail">
            {/* Los seis en votación (City Never Sleeps): hasta que salga el último. */}
            {candidatesVisible() && (
              <section className="box dl-vote-box">
                <div className="box-head">
                  <h2 className="box-title">{copy.deadlock.rail.vote.title}</h2>
                  <p className="box-lead">{copy.deadlock.rail.vote.lead}</p>
                </div>
                <ul className="dl-vote-faces">
                  {CANDIDATES.map((c) => (
                    <li key={c.code} title={lang === "es" ? c.name.es : c.name.en}>
                      <img src={stickerOf(c.code)} alt={lang === "es" ? c.name.es : c.name.en} width={64} height={64} />
                    </li>
                  ))}
                </ul>
                <RouteLink
                  className="dl-vote-cta"
                  to={{ ...route, view: "deadlock", dlSection: "patches", detail: CANDIDATES_EDITION }}
                  onNavigate={navigate}
                >
                  {copy.deadlock.rail.vote.cta} →
                </RouteLink>
              </section>
            )}

            <section className="box">
              <div className="box-head">
                <h2 className="box-title">{copy.deadlock.rail.movers}</h2>
                <p className="box-lead">{copy.deadlock.rail.moversLead}</p>
              </div>
              {movers.up.length + movers.down.length === 0 ? (
                <p className="box-empty">{copy.deadlock.rail.moversNone}</p>
              ) : (
                <ol className="dl-rail-list">
                  {movers.up.map((h) => (
                    <RailRow
                      key={h.heroId}
                      hero={h}
                      route={route}
                      navigate={navigate}
                      linkTo={linkTo}
                      figure={<span className="delta is-up">▲ {signed(h.trend)}</span>}
                    />
                  ))}
                  {movers.down.map((h) => (
                    <RailRow
                      key={h.heroId}
                      hero={h}
                      route={route}
                      navigate={navigate}
                      linkTo={linkTo}
                      figure={<span className="delta is-down">▼ {signed(h.trend)}</span>}
                    />
                  ))}
                </ol>
              )}
            </section>

            <section className="box">
              <div className="box-head">
                <h2 className="box-title">{copy.deadlock.rail.mostPlayed}</h2>
              </div>
              <ol className="dl-rail-list">
                {masJugados.map((h) => (
                  <RailRow
                    key={h.heroId}
                    hero={h}
                    route={route}
                    navigate={navigate}
                    linkTo={linkTo}
                    figure={pct(h.pickRate)}
                  />
                ))}
              </ol>
            </section>

            {bans && masBaneados.length > 0 && (
              <section className="box">
                <div className="box-head">
                  <h2 className="box-title">{copy.deadlock.rail.banned}</h2>
                  <p className="box-lead">{copy.deadlock.rail.bannedLead(bans.matches.toLocaleString(locale))}</p>
                </div>
                <ol className="dl-rail-list">
                  {/* Sin decimales: con la muestra que hay, 12% y 13% no se distinguen. */}
                  {masBaneados.map((h) => (
                    <RailRow
                      key={h.heroId}
                      hero={h}
                      route={route}
                      navigate={navigate}
                      figure={pct(h.banRate ?? 0, 0)}
                    />
                  ))}
                </ol>
              </section>
            )}

            <section className="box dl-rail-log">
              <div className="box-head">
                <h2 className="box-title">{copy.deadlock.rail.changelog}</h2>
              </div>
              <PatchHistory limit={5} />
              <RouteLink
                className="dl-rail-more"
                to={{ ...route, view: "deadlock", dlSection: "patches", detail: undefined }}
                onNavigate={navigate}
              >
                {copy.deadlock.rail.allPatches} →
              </RouteLink>
            </section>
          </aside>
        </div>
      )}
    </main>
  );
}
