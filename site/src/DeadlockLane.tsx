import { useMemo, type ReactNode } from "react";
import DeadlockHeroesTabs from "./DeadlockHeroesTabs";
import DeadlockHeroLinks from "./DeadlockHeroLinks";
import GameImg from "./GameImg";
import RouteLink from "./RouteLink";
import SectionHead from "./SectionHead";
import { useLang, useLocale } from "./i18n";
import { useCopy } from "./deadlockCopy";
import { ALL, BANDS, useHeroes, type BandId, type Hero } from "./deadlockData";
import { heroes as heroSlugs } from "./deadlockSlugs";
import { LANE_COPY } from "./deadlockLaneCopy";
import { laneDetail, laneRouteOf, matchupsOf, useLane, windowOf, type LaneBand, type Matchup, type Partner } from "./deadlockLaneData";
import type { Route } from "./route";
import "./styles/deadlock-lane.css";

/**
 * Cruces de línea (2026-12-13), sub-pestaña de Héroes:
 *
 * - `/deadlock/heroes/lane`: elegir un héroe.
 * - `/deadlock/heroes/lane/<x>`: todos los rivales de línea de X, del más difícil al más fácil.
 * - `/deadlock/heroes/lane/<x>-vs-<y>`: un cruce, con quién gana la línea, por
 *   cuánto, el % de victoria y con qué compañero conviene ir.
 *
 * La ficha del héroe ya tenía "difíciles/fáciles en línea" (almas al minuto 10,
 * `hero-insights`); esto es el detalle de cada cruce, que es lo que se busca.
 */

/** Debajo de esta diferencia de almas al minuto 15 la línea se lee pareja. */
const EVEN_SOULS = 150;
/** Cuántos compañeros se muestran en cada lista. */
const PARTNERS = 4;
/** Debajo de esto un compañero no se muestra: un 58 % sobre 40 partidas es ruido. */
const MIN_PARTNER_SHOWN = 60;

/**
 * Los compañeros que rinden más (o menos) que el cruce en general.
 *
 * "Mejor compañero" es el que gana más que el promedio del cruce, no el primero
 * de la lista: si todos ganan menos que el promedio, la lista de mejores queda
 * vacía en vez de recomendar a uno que pierde.
 */
function splitPartners(m: Matchup): { best: Partner[]; worst: Partner[] } {
  const base = m.w / m.n;
  const ok = m.partners.filter((p) => p.n >= MIN_PARTNER_SHOWN);
  return {
    best: ok.filter((p) => p.w / p.n > base).slice(0, PARTNERS),
    worst: ok.filter((p) => p.w / p.n < base).reverse().slice(0, 3),
  };
}

export default function DeadlockLane({
  route,
  navigate,
  band,
  all,
  picker,
}: {
  route: Route;
  navigate: (r: Route) => void;
  band: BandId;
  all: boolean;
  picker: ReactNode;
}) {
  const copy = useCopy();
  const { lang } = useLang();
  const locale = useLocale();
  const t = LANE_COPY[lang];
  const meta = useHeroes(all ? ALL : band);
  const sel = laneRouteOf(route.detail) ?? { x: null, y: null };
  const bands: LaneBand[] = all ? BANDS.map((b) => b.id as LaneBand) : [band as LaneBand];
  const fileX = useLane(sel.x);
  const fileY = useLane(sel.y);

  const porId = useMemo(() => new Map((meta?.heroes ?? []).map((h) => [h.heroId, h])), [meta]);
  const heroOf = (id: number | null): Hero | undefined => (id == null ? undefined : porId.get(id));
  const x = heroOf(sel.x);
  const y = heroOf(sel.y);

  // Los rivales con datos en algún rango: son los que tienen página propia (ver el sitemap).
  const conDatos = useMemo(
    () => new Set(Object.values(fileX?.bands ?? {}).flatMap((b) => b?.vs.map((m) => m[0]) ?? [])),
    [fileX]
  );
  const cruces = useMemo(() => (fileX ? matchupsOf(fileX, bands) : []), [fileX, bands.join()]);
  const crucesY = useMemo(() => (fileY ? matchupsOf(fileY, bands) : []), [fileY, bands.join()]);
  const cruce = sel.y != null ? cruces.find((m) => m.enemy === sel.y) : undefined;
  const espejo = sel.x != null ? crucesY.find((m) => m.enemy === sel.x) : undefined;
  const ventana = fileX ? windowOf(fileX, bands) : null;
  const pX = cruce ? splitPartners(cruce) : { best: [], worst: [] };
  const pY = espejo ? splitPartners(espejo) : { best: [], worst: [] };

  const num = (v: number) => v.toLocaleString(locale);
  const pct = (w: number, n: number) => `${((w / n) * 100).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
  const signo = (v: number, dec = 0) =>
    `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString(locale, { maximumFractionDigits: dec, minimumFractionDigits: dec })}`;
  const fecha = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "long" });
  const aLane = (detail: string): Route => ({ ...route, view: "deadlock", dlSection: "heroes", detail });
  const aGuia = (id: number): Route => ({ ...route, view: "deadlock", dlSection: "heroes", detail: heroSlugs.toSlug.get(String(id)) });

  const titulo = x && y ? t.vsTitle(x.name, y.name) : x ? t.heroTitle(x.name) : t.indexTitle;
  const acento = x && y ? t.vsAccent : x ? undefined : t.indexAccent;
  const lead = x && y ? t.vsLead(x.name, y.name) : x ? t.heroLead(x.name) : t.indexLead;

  // El selector de héroe: en el índice elige X; con X elegido, elige el rival.
  const caras = (meta?.heroes ?? []).slice().sort((a, b) => a.name.localeCompare(b.name, lang));

  const filaPartner = (p: Partner) => {
    const h = heroOf(p.id);
    if (!h) return null;
    return (
      <li key={p.id} className="dl-lx-partner">
        <GameImg src={h.img} alt="" width={36} height={36} loading="lazy" decoding="async" />
        <span className="dl-lx-partner-name">{h.name}</span>
        <span className="dl-lx-partner-n">{t.partnerRow(pct(p.w, p.n), num(p.n))}</span>
        <span className="dl-lx-souls" data-sign={p.souls >= 0 ? "up" : "down"} title={t.stats.soulsTip}>
          {signo(p.souls)}
        </span>
      </li>
    );
  };

  const listaCruces = (lista: Matchup[], xid: number) => (
    <ol className="dl-lx-table">
      <li className="dl-lx-head" aria-hidden="true">
        <span>{t.colOpponent}</span>
        <span>{t.colWin}</span>
        <span>{t.colSouls}</span>
        <span>{t.colGames}</span>
      </li>
      {lista
        .slice()
        .sort((a, b) => a.w / a.n - b.w / b.n)
        .map((m) => {
          const h = heroOf(m.enemy);
          if (!h) return null;
          const wr = m.w / m.n;
          return (
            <li key={m.enemy}>
              <RouteLink className="dl-lx-rowlink" to={aLane(laneDetail(xid, m.enemy))} onNavigate={navigate} active={m.enemy === sel.y}>
                <span className="dl-lx-who">
                  <GameImg src={h.img} alt="" width={32} height={32} loading="lazy" decoding="async" />
                  <span>{h.name}</span>
                </span>
                <span className="dl-lx-wr" data-sign={wr >= 0.5 ? "up" : "down"}>{pct(m.w, m.n)}</span>
                <span className="dl-lx-souls" data-sign={m.souls >= 0 ? "up" : "down"}>{signo(m.souls)}</span>
                <span className="dl-lx-n">{num(m.n)}</span>
              </RouteLink>
            </li>
          );
        })}
    </ol>
  );

  const veredicto = (m: Matchup, a: Hero, b: Hero) =>
    m.souls > EVEN_SOULS ? t.verdict.wins(a.name, b.name) : m.souls < -EVEN_SOULS ? t.verdict.loses(a.name, b.name) : t.verdict.even(a.name, b.name);

  return (
    <main className="deadlock deadlock-heroes">
      <SectionHead
        eyebrow={copy.deadlock.eyebrow}
        title={titulo}
        accent={acento}
        lead={lead}
        meta={
          <>
            {ventana && <span className="dl-meta-line">{t.window(fecha(ventana.from), fecha(ventana.to))}</span>}
            {picker}
          </>
        }
      />
      <DeadlockHeroesTabs route={route} navigate={navigate} active="lane" />
      <div className="page dl-lane">
        {x && (
          <DeadlockHeroLinks
            route={route}
            navigate={navigate}
            slug={heroSlugs.toSlug.get(String(x.heroId))}
            name={x.name}
            current="lane"
          />
        )}

        <p className="dl-lx-hint">{x ? t.pickRival(x.name) : t.pickHint}</p>
        <nav className="dl-lx-pick" aria-label={t.pickHero}>
          {x && (
            <RouteLink className="dl-lx-all" to={aLane(laneDetail(x.heroId))} onNavigate={navigate} active={!y}>
              {x.name}
            </RouteLink>
          )}
          <div className="dl-lx-faces">
            {caras
              // Con un héroe elegido, sólo los rivales que tienen página (mientras carga, todos).
              .filter((h) => h.heroId !== sel.x && (!x || fileX === undefined || conDatos.has(h.heroId)))
              .map((h) => (
                <RouteLink
                  key={h.heroId}
                  className="dl-lx-face"
                  to={aLane(x ? laneDetail(x.heroId, h.heroId) : laneDetail(h.heroId))}
                  onNavigate={navigate}
                  active={h.heroId === sel.y}
                  title={x ? t.vsTitle(x.name, h.name) : h.name}
                  aria-label={x ? t.vsTitle(x.name, h.name) : h.name}
                >
                  <GameImg src={h.img} alt="" width={34} height={34} loading="lazy" decoding="async" />
                </RouteLink>
              ))}
          </div>
        </nav>

        {x && y && fileX !== undefined && (
          cruce ? (
            <>
              <section className="box dl-lx-verdict">
                <div className="dl-lx-faceoff">
                  <RouteLink to={aGuia(x.heroId)} onNavigate={navigate} className="dl-lx-big" title={t.seeHero(x.name)}>
                    <GameImg src={x.card || x.img} alt={x.name} width={120} height={160} decoding="async" />
                  </RouteLink>
                  <span className="dl-lx-vs" aria-hidden="true">vs</span>
                  <RouteLink to={aGuia(y.heroId)} onNavigate={navigate} className="dl-lx-big" title={t.seeHero(y.name)}>
                    <GameImg src={y.card || y.img} alt={y.name} width={120} height={160} decoding="async" />
                  </RouteLink>
                </div>
                <div className="dl-lx-verdict-body">
                  <h2 className="dl-lx-verdict-title" data-sign={cruce.souls > EVEN_SOULS ? "up" : cruce.souls < -EVEN_SOULS ? "down" : "even"}>
                    {veredicto(cruce, x, y)}
                  </h2>
                  <p className="dl-lx-verdict-line">
                    {t.verdict.souls(signo(cruce.souls))}{" "}
                    {/* Si la línea y la partida van para lados distintos, se dice: "gana la línea y gana el 46 %" se lee como un error. */}
                    {(cruce.souls > EVEN_SOULS && cruce.w / cruce.n < 0.5) || (cruce.souls < -EVEN_SOULS && cruce.w / cruce.n > 0.5)
                      ? t.verdict.gameBut(pct(cruce.w, cruce.n), num(cruce.n))
                      : t.verdict.game(pct(cruce.w, cruce.n), num(cruce.n))}
                  </p>
                  <dl className="dl-lx-stats">
                    <div>
                      <dt>{t.stats.winRate(x.name)}</dt>
                      <dd data-sign={cruce.w / cruce.n >= 0.5 ? "up" : "down"}>{pct(cruce.w, cruce.n)}</dd>
                    </div>
                    <div title={t.stats.soulsTip}>
                      <dt>{t.stats.souls}</dt>
                      <dd data-sign={cruce.souls >= 0 ? "up" : "down"}>{signo(cruce.souls)}</dd>
                    </div>
                    <div>
                      <dt>{t.stats.kills}</dt>
                      <dd data-sign={cruce.kills >= 0 ? "up" : "down"}>{signo(cruce.kills, 1)}</dd>
                    </div>
                    <div>
                      <dt>{t.stats.deaths}</dt>
                      <dd data-sign={cruce.deaths <= 0 ? "up" : "down"}>{signo(cruce.deaths, 1)}</dd>
                    </div>
                    <div>
                      <dt>{t.stats.games}</dt>
                      <dd>{num(cruce.n)}</dd>
                    </div>
                  </dl>
                  <RouteLink className="dl-lx-flip" to={aLane(laneDetail(y.heroId, x.heroId))} onNavigate={navigate}>
                    {t.flip(y.name, x.name)} →
                  </RouteLink>
                </div>
              </section>

              {/* Sólo las listas con algo: con poca muestra, tres cajas vacías seguidas no dicen nada. */}
              {pX.best.length + pX.worst.length + pY.best.length > 0 ? (
                <div className="dl-lx-grid">
                  {(
                    [
                      [t.partnersTitle(x.name, y.name), pX.best],
                      [t.partnersWorst(x.name, y.name), pX.worst],
                      [t.enemyPartners(y.name, x.name), pY.best],
                    ] as [string, Partner[]][]
                  )
                    .filter(([, ps]) => ps.length > 0)
                    .map(([titulo, ps]) => (
                      <section className="box dl-lx-box" key={titulo}>
                        <h2 className="box-title">{titulo}</h2>
                        <ol className="dl-lx-partners">{ps.map(filaPartner)}</ol>
                      </section>
                    ))}
                </div>
              ) : (
                <p className="detail-note">{t.partnersNone}</p>
              )}
            </>
          ) : (
            <p className="detail-note">{t.noData}</p>
          )
        )}

        {x && cruces.length > 0 && (
          <section className="box dl-lx-box">
            <h2 className="box-title">{t.otherTitle(x.name)}</h2>
            <p className="dl-lx-note">{t.hardest}</p>
            {listaCruces(cruces, x.heroId)}
          </section>
        )}
      </div>
    </main>
  );
}
