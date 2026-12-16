import { useState } from "react";
import SectionHead from "./SectionHead";
import { useLang, useLocale, type Lang } from "./i18n";
import { useCopy } from "./deadlockCopy";
import { text } from "./localized";
import { catalog } from "./deadlockData";
import GameImg from "./GameImg";
import DeadlockRankPoints from "./DeadlockRankPoints";
import DeadlockRankCalc from "./DeadlockRankCalcCard";
import {
  dayRows,
  chalkBadge,
  histogram,
  leansTo,
  showsCalibrationNotice,
  useRanks,
  useSeasonPlayers,
  withSeasonPlayers,
  type RankView,
} from "./deadlockRanksData";
import { SEASONS, currentSeason } from "./deadlockSeasons";

/** Temporada de la vista por jugador: una de `SEASONS` o "desde el reset" (el archivo). */
type SeasonView = number | "all";
const SEASON_COPY = {
  en: { label: "Season", season: (n: number) => `Season ${n}`, all: "Since the reset", failed: "Couldn't load that season; showing every season." },
  es: { label: "Temporada", season: (n: number) => `Temporada ${n}`, all: "Desde el reset", failed: "No se pudo cargar esa temporada; se muestran todas." },
};

/**
 * La escalera de rangos de Deadlock.
 *
 * **No recibe el selector de banda y eso es a propósito**: la escalera es el eje
 * sobre el que se definen las bandas, así que filtrarla por una no significaría
 * nada. Es la única pestaña de Deadlock sin ese control.
 *
 * **Los gráficos son HTML y CSS, no SVG.** La regla del proyecto —adentro de un
 * SVG no va ni una palabra— existe porque el texto ahí se pisa, no se selecciona
 * y no lo agranda el zoom del navegador. Con barras de CSS el problema no existe:
 * cada número es texto real, la barra es un `div` con un ancho, y el conjunto se
 * adapta solo al ancho de la pantalla.
 */

const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`;

/** El nombre de un rango suelto, para la tabla de lados. */
const rankName = (tier: number, lang: Lang): string =>
  text(catalog.ranks.find((r) => r.tier === tier)?.name, lang, String(tier));

/** El número grande de un lado, ya con su margen de error. */
function SideNumber({ label, value, se }: { label: string; value: number; se: number }) {
  return (
    <div className="dl-side-big">
      <span className="dl-side-label">{label}</span>
      <b className="dl-side-pct">{pct(value, 2)}</b>
      <span className="dl-side-err">± {(se * 100).toFixed(2)}</span>
    </div>
  );
}

export default function DeadlockRanks() {
  const copy = useCopy();
  const { lang } = useLang();
  const locale = useLocale();
  const archivo = useRanks();
  const [view, setView] = useState<RankView>("players");
  const [temporada, setTemporada] = useState<SeasonView>(() => currentSeason().id);
  const sc = SEASON_COPY[lang === "es" ? "es" : "en"];
  const elegida = view === "players" && temporada !== "all" ? SEASONS.find((x) => x.id === temporada) ?? null : null;
  const delTramo = useSeasonPlayers(elegida);
  const file = archivo && delTramo instanceof Map ? withSeasonPlayers(archivo, delTramo) : archivo;
  /** El rango del visitante (badge = rango×10 + subrango), si lo eligió. */
  const [mine, setMine] = useState<number | null>(null);

  const n = (v: number) => v.toLocaleString(locale);

  if (!file) return <main className="deadlock" aria-busy="true" />;
  const cargando = elegida != null && delTramo === null;

  const hist = histogram(file, view, lang);
  const dias = dayRows(file, view, lang);
  const t = copy.deadlock.ladder;

  return (
    <main className="deadlock deadlock-ranks">
      {/* Mismo reparto que el resto de las pestañas: lo que explica la página a
          la izquierda, lo que la controla a la derecha. */}
      <SectionHead
        eyebrow={copy.deadlock.eyebrow}
        title={t.title}
        accent={t.titleBreak}
        lead={t.lead}
        controls={
          <>
            <div className="seg" role="group" aria-label={t.view.players}>
              {(["players", "matches"] as RankView[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={view === id}
                  onClick={() => setView(id)}
                >
                  {t.view[id]}
                </button>
              ))}
            </div>
            {view === "players" && (
              <div className="seg" role="group" aria-label={sc.label}>
                {[...SEASONS.filter((x) => x.start * 1000 <= Date.now())].reverse().map((x) => (
                  <button key={x.id} type="button" aria-pressed={temporada === x.id} onClick={() => setTemporada(x.id)}>
                    {sc.season(x.id)}
                  </button>
                ))}
                <button type="button" aria-pressed={temporada === "all"} onClick={() => setTemporada("all")}>
                  {sc.all}
                </button>
              </div>
            )}
          </>
        }
        meta={
          <span>
            {elegida && delTramo instanceof Map
              ? `${new Date(elegida.start * 1000).toISOString().slice(0, 10)} → ${file.to}`
              : `${file.from} → ${file.to}`}
          </span>
        }
      />

      {/**
       * "¿Dónde estás vos?": la pregunta que trae a la gente a una página de
       * rangos, y la que convierte la distribución en algo para compartir. El
       * porcentaje sale de los mismos `bins` que dibujan el histograma: cuántos
       * jugadores clasificados hay por debajo del rango elegido.
       */}
      <div className="page dl-ranks" aria-busy={cargando || undefined}>
      {elegida && delTramo === "failed" && <p className="dl-notice">{sc.failed}</p>}
      <section className="box dl-mine">
        <div className="box-head">
          <h2 className="box-title">{t.mine.title}</h2>
        </div>
        <div className="dl-mine-row">
          <label className="field is-select">
            <span className="field-label">{t.mine.pick}</span>
            <select
              aria-label={t.mine.pick}
              value={mine ?? ""}
              onChange={(e) => setMine(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">—</option>
              {catalog.ranks
                .filter((r) => r.tier > 0)
                .flatMap((r) =>
                  [1, 2, 3, 4, 5, 6].map((sub) => (
                    <option key={r.tier * 10 + sub} value={r.tier * 10 + sub}>
                      {t.mine.sub(text(r.name, lang, String(r.tier)), sub)}
                    </option>
                  ))
                )}
            </select>
          </label>
          {mine === null ? (
            <p className="dl-mine-answer is-empty">{t.mine.none}</p>
          ) : (
            (() => {
              const total = file.bins.reduce((s, b) => s + b.players, 0);
              const below = file.bins.filter((b) => b.badge < mine).reduce((s, b) => s + b.players, 0);
              return (
                <p className="dl-mine-answer">
                  <b>{pct(total ? below / total : 0)}</b> {t.mine.above(n(total))}
                </p>
              );
            })()
          )}
        </div>
        {/* Con el rango elegido, la otra pregunta del que lo elige: cuánto falta
            para el próximo. Va en la misma tarjeta y no en otra: es el mismo
            rango, leído hacia adelante. */}
        {mine !== null && (
          <>
            <h3 className="dl-calc-title">{t.calc.title}</h3>
            <DeadlockRankCalc badge={mine} />
          </>
        )}
      </section>

      {/* El cartel sólo aplica a la vista por jugador: las partidas traen el
          promedio de la sala, que cubre el 100% de la muestra. */}
      {view === "players" && showsCalibrationNotice(file.coverage) && (
        <p className="dl-notice">
          {t.calibrating(pct(file.coverage, 1), n(file.accounts.ranked), n(file.accounts.seen))}
        </p>
      )}

      {/* La pizarra del escondite del juego, donde Deadlock muestra el rango. */}
      <section className="box dl-ladder-wrap dl-chalkboard">
        <div className="box-head">
          <h2 className="box-title">{t.byRank}</h2>
          <p className="box-lead">{t.viewNote[view]}</p>
        </div>
        {hist.columns.length === 0 ? (
          <p className="box-empty">{t.empty}</p>
        ) : (
          <figure className="dl-hist">
            {/* Las columnas y el eje son dos filas flex con el mismo peso total,
                así que cada insignia cae debajo de sus escalones sin que nada
                mida píxeles. */}
            <div className="dl-hist-plot" role="img" aria-label={t.viewNote[view]}>
              <span className="dl-hist-max">{n(hist.max)}</span>
              {hist.columns.map((c) => (
                <span key={c.badge} className="dl-hist-slot" title={`${c.label} — ${n(c.value)} ${t[view]}`}>
                  <span
                    className="dl-hist-col"
                    style={{ height: `${(c.share * 100).toFixed(2)}%`, background: c.color || undefined }}
                  >
                    {/* El numeral del subrango, montado en el borde de arriba de
                        la barra: sube y baja con ella en vez de flotar en una
                        fila suelta.

                        **Es texto, no una imagen.** Hasta hoy acá se dibujaba la
                        insignia compuesta del juego a 19 px: 61 imágenes de 45 KB
                        —2,7 MB— para marcas en las que no se distinguía nada. Ver
                        `HistColumn.mark`. */}
                    {c.mark && (
                      <b className="dl-hist-mark" aria-hidden="true">
                        {c.mark}
                      </b>
                    )}
                  </span>
                </span>
              ))}
            </div>

            <figcaption className="dl-hist-axis">
              {hist.groups.map((g) => (
                <span key={g.tier} className="dl-hist-group" style={{ flexGrow: g.span }}>
                  {g.img && <GameImg className="dl-hist-badge" src={chalkBadge(g.img)} alt="" width={22} height={22} loading="lazy" decoding="async" drawn={30} />}
                  <span className="dl-hist-name">{g.name}</span>
                  <span className="dl-hist-n">{n(g.value)}</span>
                </span>
              ))}
            </figcaption>
          </figure>
        )}
      </section>

      {/* Cuántos puntos da cada partida: la fórmula que Valve no publicó. */}
      <DeadlockRankPoints />

      <div className="dl-ranks-pair">
      {dias.length > 0 && (
        <section className="box dl-days-wrap">
          <div className="box-head">
            <h2 className="box-title">{t.day}</h2>
          </div>
          {/* La más nueva arriba: lo que se viene a mirar es el día de hoy (ZoTaD, 2026-09-30). */}
          <ol className="dl-days">
            {[...dias].reverse().map((d) => (
              <li key={d.day} className="dl-day">
                <span className="dl-day-label">{d.day.slice(5)}</span>
                <span className="dl-day-track">
                  <span className="dl-day-bar" style={{ width: `${(d.scale * 100).toFixed(2)}%` }}>
                    {d.segments.map((s) => (
                      <span
                        key={s.tier}
                        className="dl-day-seg"
                        style={{ width: `${(s.share * 100).toFixed(2)}%`, background: s.color || undefined }}
                        title={`${s.name}: ${n(s.value)}`}
                      />
                    ))}
                  </span>
                </span>
                <span className="dl-day-n">{n(d.total)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="box dl-sides">
        <div className="box-head">
          <h2 className="box-title">{t.sides.title}</h2>
          <p className="box-lead">{t.sides.lead}</p>
        </div>

        <div className="dl-sides-overall">
          <SideNumber label={t.sides.team0} value={file.sidesOverall.team0} se={file.sidesOverall.se} />
          <SideNumber label={t.sides.team1} value={1 - file.sidesOverall.team0} se={file.sidesOverall.se} />
          <span className="dl-sides-n">
            {n(file.sidesOverall.matches)} {t.matches}
          </span>
        </div>

        {/* Un rango que no llega a la muestra mínima no se dibuja: la ausencia
            dice "no sé", y un punto sobre el 50% diría "aquí no pasa nada". */}
        {file.sides.length === 0 ? (
          <p className="box-empty">{t.sides.thin(n(20000))}</p>
        ) : (
          <ol className="dl-sides-list">
            {[...file.sides].reverse().map((s) => {
              const lado = leansTo(s);
              const nombre = rankName(s.tier, lang);
              return (
                <li key={s.tier} className="dl-side-row">
                  <span className="dl-rung-name">{nombre}</span>
                  <span className="dl-side-val" data-leans={lado ?? "even"}>
                    {pct(s.team0, 2)} <span className="dl-side-err">± {(s.se * 100).toFixed(2)}</span>
                  </span>
                  <span className="dl-side-n">{n(s.matches)}</span>
                </li>
              );
            })}
          </ol>
        )}
      </section>
      </div>

      {/* La misma nota que cierra las otras pestañas de Deadlock. Esta página
          nació después y se quedó sin ella, que es justo donde el pie de página
          atribuía todo a Riot. */}
      <p className="dl-tier-note" lang={lang}>
        {copy.deadlock.footnote}
      </p>
      </div>
    </main>
  );
}
