/**
 * Deadlock entero: la barra de pestañas y la pestaña abierta (2026-09-25).
 *
 * Vivía adentro de `App.tsx`, que importaba cada pantalla de cada juego: quien
 * entraba a Valheim bajaba también el armador de Deadlock. Ahora `areas.ts`
 * carga este módulo aparte, con su CSS, y sólo cuando la ruta es de Deadlock.
 */
import { isChristmasDetail, isDuosDetail, isLaneDetail, isRecordsDetail, isWeekDetail } from "./areaFiles";
import { Suspense, useState } from "react";
import { useCopy } from "./deadlockCopy";
import RouteLink from "./RouteLink";
import Deadlock, { PatchHistory } from "./Deadlock";
import DeadlockBandPicker from "./DeadlockBandPicker";
import { lazyWithPreload } from "./lazyWithPreload";
import { PUBLISHED_BAND, type BandId } from "./deadlockData";
import { DEADLOCK_SECTIONS, type DeadlockSection, type Route } from "./route";
// Las hojas de Deadlock y de Vestigo News, en el mismo orden que tenían en
// `main.tsx`: viajan en el CSS de este chunk y no en el de todo el sitio.
import "./styles/deadlock.css";
import "./styles/deadlock-heroes.css";
import "./styles/deadlock-builder.css";
// El material del juego (papel, tiza, arte de héroes) sobre las hojas de Deadlock, 2026-09-23.
import "./styles/deadlock-game.css";
// City Never Sleeps (2026-09-29): la estética nueva, encima de todo lo de Deadlock.
import "./styles/deadlock-cns.css";
// El estilo "Cartel" (2026-09-30), el que eligió ZoTaD: papel crema, cartas con cinta.
import "./styles/deadlock-cartel.css";
import "./styles/deadlock-mixto.css";
import "./styles/deadlock-fondo.css";
import DeadlockFondo from "./DeadlockFondo";
// Vestigo News (2026-09-17): la única página con paleta y fuentes propias, todo bajo `.vn`.
import "./styles/news.css";

/**
 * Cada pestaña, salvo la tier list, en su propio chunk (2026-09-25).
 *
 * La tier list es la puerta de entrada de Deadlock y viaja con el área; el
 * resto (el perfil y el informe de partida, el armador, la ficha de héroe, las
 * noticias…) eran más de la mitad del JS de Deadlock y los bajaba cualquiera
 * que abriera la tier list. `preloadTab` la trae antes del primer render (lo
 * llaman `main.tsx` y el prerender por medio de `preloadRoute`), y `app.js` ya la
 * anuncia con `modulepreload` en cada página (`areaFiles.ts`).
 *
 * Una pestaña nueva se suma acá, en `TABS` y en `DEADLOCK_TAB_FILES`.
 */
const DeadlockItems = lazyWithPreload(() => import("./DeadlockItems"));
const DeadlockHeroes = lazyWithPreload(() => import("./DeadlockHeroes"));
const DeadlockBuilder = lazyWithPreload(() => import("./DeadlockBuilderPage"));
const DeadlockBuilds = lazyWithPreload(() => import("./DeadlockBuilds"));
const DeadlockTeamBuilder = lazyWithPreload(() => import("./DeadlockTeamBuilder"));
const DeadlockNews = lazyWithPreload(() => import("./DeadlockNews"));
const DeadlockRanks = lazyWithPreload(() => import("./DeadlockRanks"));
const DeadlockPlayerLadder = lazyWithPreload(() => import("./DeadlockPlayerLadder"));
const DeadlockComebacks = lazyWithPreload(() => import("./DeadlockComebacks"));
const DeadlockQuestions = lazyWithPreload(() => import("./DeadlockQuestions"));
const DeadlockLive = lazyWithPreload(() => import("./DeadlockLive"));
const DeadlockRecords = lazyWithPreload(() => import("./DeadlockRecords"));
const DeadlockDuos = lazyWithPreload(() => import("./DeadlockDuos"));
const DeadlockBroker = lazyWithPreload(() => import("./DeadlockBroker"));
const DeadlockWeek = lazyWithPreload(() => import("./DeadlockWeek"));
const DeadlockLane = lazyWithPreload(() => import("./DeadlockLane"));
const DeadlockMap = lazyWithPreload(() => import("./DeadlockMap"));
const DeadlockDle = lazyWithPreload(() => import("./DeadlockDle"));
const DeadlockPlayer = lazyWithPreload(() => import("./DeadlockPlayer"));
// `DeadlockReport` y no `DeadlockMatch`: el módulo de datos ya se llama
// `deadlockMatch.ts`, y en Windows dos archivos que sólo difieren en mayúsculas
// son el mismo archivo para el compilador.
const DeadlockReport = lazyWithPreload(() => import("./DeadlockReport"));

const TABS: Partial<Record<DeadlockSection, { preload: () => Promise<void> }>> = {
  items: DeadlockItems,
  heroes: DeadlockHeroes,
  builder: DeadlockBuilder,
  builds: DeadlockBuilds,
  draft: DeadlockTeamBuilder,
  patches: DeadlockNews,
  ranks: DeadlockRanks,
  ladder: DeadlockPlayerLadder,
  comebacks: DeadlockComebacks,
  questions: DeadlockQuestions,
  live: DeadlockLive,
  map: DeadlockMap,
  dle: DeadlockDle,
  player: DeadlockPlayer,
  match: DeadlockReport,
};

/** Baja el chunk de la pestaña de una ruta de Deadlock (la tier list ya viene con el área). */
export const preloadTab = (route: Route): Promise<void> =>
  (isRecordsDetail(route) ? DeadlockRecords.preload() : isWeekDetail(route) ? DeadlockWeek.preload() : isLaneDetail(route) ? DeadlockLane.preload() : isDuosDetail(route) ? DeadlockDuos.preload() : isChristmasDetail(route) ? DeadlockBroker.preload() : TABS[route.dlSection]?.preload()) ?? Promise.resolve();

export default function DeadlockArea({
  route,
  navigate,
  band: chosen,
  onBand,
}: {
  route: Route;
  navigate: (next: Route) => void;
  /**
   * La banda elegida, o `undefined` si todavía no se eligió ninguna.
   *
   * El estado vive en `App` y no acá: con un `useState` por página, elegir
   * Arconte en la tier list de héroes y pasar a objetos volvía sola a
   * Fantasma+. `App` no puede importar `PUBLISHED_BAND` sin arrastrar los datos
   * de Deadlock al JS de entrada, así que la banda por defecto se resuelve acá.
   */
  band: BandId | undefined;
  onBand: (band: BandId) => void;
}) {
  const copy = useCopy();
  const band = chosen ?? PUBLISHED_BAND;

  const picker = <DeadlockBandPicker band={band} onChange={onBand} />;

  // "Todos los rangos" existe sólo en la tabla de Héroes, así que no viaja con
  // la banda a las otras pestañas: elegir una banda lo apaga.
  const [allRanks, setAllRanks] = useState(false);
  const heroesPicker = (
    <DeadlockBandPicker
      band={band}
      all={allRanks}
      onChange={(b) => {
        setAllRanks(false);
        onBand(b);
      }}
      onAll={() => setAllRanks(true)}
    />
  );

  /** Opening or closing a detail is a navigation, so it gets its own URL. */
  const goDetail = (next: DeadlockSection, slug?: string) =>
    navigate({ ...route, view: "deadlock", dlSection: next, detail: slug });

  return (
    <>
      {/* La misma barra que TFT, con las pestañas de este juego. Que sea el
          mismo control y no uno propio es deliberado: quien viene de la otra
          pestaña no tiene que aprender nada nuevo. */}
      <div className="subnav-wrap">
        <nav className="subnav" aria-label={copy.games.deadlock}>
          {DEADLOCK_SECTIONS.map((id) => (
            <RouteLink
              className="subnav-item"
              key={id}
              to={{ ...route, view: "deadlock", dlSection: id, detail: undefined }}
              // Street Brawl es la Tier list en otro modo, y el Armador vive dentro de Builds: la pestaña sigue encendida.
              active={route.dlSection === id || (id === "meta" && route.dlSection === "street-brawl") || (id === "builds" && route.dlSection === "builder") || (id === "questions" && route.dlSection === "comebacks")}
              onNavigate={navigate}
            >
              {copy.deadlock.tabs[id]}
              {/* La etiqueta "Beta" del perfil salió el 2026-11-05, con las
                  pestañas y los logros: la pestaña dejó de ser un borrador. */}
            </RouteLink>
          ))}
        </nav>
      </div>
      {/* La capa de fondo va justo debajo de las pestañas: las barras quedan negras. */}
      <DeadlockFondo route={route} />
      {/* Saltar a una pestaña que todavía no se bajó muestra esto medio segundo;
          la barra de pestañas de arriba queda donde está. */}
      <Suspense fallback={<div className="area-loading" aria-busy="true" />}>
      {route.dlSection === "player" ? (
        <DeadlockPlayer
          accountId={route.detail?.split("/")[0]}
          tab={route.detail?.split("/")[1]}
          route={route}
          navigate={navigate}
          onOpenAccount={(id) => goDetail("player", String(id))}
          onOpenMatch={(id) => goDetail("match", String(id))}
        />
      ) : route.dlSection === "match" ? (
        <DeadlockReport
          matchId={route.detail?.split("/")[0]}
          tab={route.detail?.split("/")[1]}
          route={route}
          navigate={navigate}
          onBack={(accountId) => goDetail("player", accountId === null ? undefined : String(accountId))}
        />
      ) : isChristmasDetail(route) ? (
        <DeadlockBroker route={route} navigate={navigate} />
      ) : route.dlSection === "items" ? (
        <DeadlockItems route={route} navigate={navigate} band={band} picker={picker} open={route.detail} onOpen={(slug) => goDetail("items", slug)} />
      ) : isRecordsDetail(route) ? (
        <DeadlockRecords route={route} navigate={navigate} />
      ) : isWeekDetail(route) ? (
        <DeadlockWeek route={route} navigate={navigate} />
      ) : isLaneDetail(route) ? (
        <DeadlockLane route={route} navigate={navigate} band={band} all={allRanks} picker={heroesPicker} />
      ) : isDuosDetail(route) ? (
        <DeadlockDuos route={route} navigate={navigate} band={band} all={allRanks} picker={heroesPicker} />
      ) : route.dlSection === "heroes" ? (
        <DeadlockHeroes route={route} navigate={navigate} band={band} all={allRanks} picker={picker} tablePicker={heroesPicker} open={route.detail} />
      ) : route.dlSection === "builder" ? (
        <DeadlockBuilder route={route} navigate={navigate} />
      ) : route.dlSection === "builds" ? (
        <DeadlockBuilds route={route} navigate={navigate} />
      ) : route.dlSection === "draft" ? (
        <DeadlockTeamBuilder band={band} picker={picker} />
      ) : route.dlSection === "ranks" ? (
        /* Sin `picker`: la escalera es el eje sobre el que se definen las
           bandas, así que filtrarla por una no significaría nada. */
        <DeadlockRanks />
      ) : route.dlSection === "ladder" ? (
        /* Sin `band` ni `picker`: la escalera dejó de filtrar por banda el
           2026-08-13. Mide a los mejores del mundo en clasificatorias, y el
           filtro que tenía era por promedio del lobby, no por rango del
           jugador — ver el comentario de `DeadlockPlayerLadder`. */
        <DeadlockPlayerLadder route={route} navigate={navigate} />
      ) : route.dlSection === "live" ? (
        <DeadlockLive route={route} navigate={navigate} />
      ) : route.dlSection === "comebacks" ? (
        <DeadlockComebacks band={band} picker={picker} />
      ) : route.dlSection === "questions" ? (
        <DeadlockQuestions route={route} navigate={navigate} />
      ) : route.dlSection === "dle" ? (
        <DeadlockDle route={route} navigate={navigate} />
      ) : route.dlSection === "map" ? (
        <DeadlockMap />
      ) : route.dlSection === "patches" ? (
        /* Vestigo News: una edición por parche, y debajo el historial del
           foro para los parches que no tienen edición. */
        <DeadlockNews route={route} navigate={navigate} archive={<PatchHistory boxed />} />
      ) : (
        <Deadlock
          route={route}
          navigate={navigate}
          band={band}
          picker={picker}
          open={route.detail}
          onOpen={(slug) => goDetail("meta", slug)}
          brawl={route.dlSection === "street-brawl"}
        />
      )}
      </Suspense>
      {/* El skyline que cierra la página: va siempre. */}
      <div className="dl-horizonte" aria-hidden="true" />
    </>
  );
}
