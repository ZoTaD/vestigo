import { useLocale } from "./i18n";
import { useCopy } from "./deadlockCopy";
import { peerImpact, peersInScope, useSteamNames, type PeerImpact, type PeerRaw } from "./deadlockPeers";
import type { HistoryRow } from "./deadlockMatch";

/**
 * Con quién jugás y contra quién te cruzás.
 *
 * **Una sola tarjeta para las dos preguntas**, porque los dos endpoints tienen
 * la misma forma y la lectura es la misma: una persona, cuántas veces, y cómo
 * salió. Duplicar el componente sería duplicar la grilla y el manejo de nombres
 * para cambiar un título.
 *
 * **Sigue al filtro de modo como el resto de la ficha** y no cuesta un pedido
 * por click: el crudo trae los `match_id` compartidos y el cruce contra las
 * filas del modo se hace en memoria (ver `peersInScope`).
 */

/** Cuántas filas se dibujan. */
const TOP = 5;

export default function DeadlockPeers({
  kind,
  peers,
  rows,
  onOpenAccount,
}: {
  kind: "mates" | "enemies";
  /** El crudo del endpoint, sin filtrar por modo. */
  peers: PeerRaw[];
  /** Las filas del historial **ya filtradas al modo elegido**. */
  rows: HistoryRow[];
  onOpenAccount: (id: number) => void;
}) {
  const copy = useCopy();
  const locale = useLocale();
  const c = copy.deadlock.report.peers;

  const lista = peersInScope(peers, rows).slice(0, TOP);
  // Quién te suma y quién te resta: sólo en la de compañeros (contra un rival
  // "ganás menos" es lo esperable y no dice nada de él).
  const impacto = kind === "mates" ? peerImpact(peers, rows) : null;
  // Los nombres se piden sólo de los que se dibujan, y quedan cacheados: cambiar
  // de modo no vuelve a pedirlos.
  const nombres = useSteamNames([...lista, ...(impacto?.up ?? []), ...(impacto?.down ?? [])].map((p) => p.accountId));
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const fila = (p: PeerImpact) => {
    const cuenta = nombres.get(p.accountId);
    const nombre = cuenta?.name ?? String(p.accountId);
    return (
      <li key={p.accountId}>
        <button
          type="button"
          className="dl-peer dl-peer-impact"
          onClick={() => onOpenAccount(p.accountId)}
          title={c.impactTip(nombre, pct(p.wins / p.matches), pct(impacto!.base))}
        >
          {cuenta?.avatar ? (
            <img src={cuenta.avatar} alt="" width={28} height={28} loading="lazy" decoding="async" />
          ) : (
            <span className="dl-peer-face" aria-hidden="true" />
          )}
          <span className="dl-peer-name">{nombre}</span>
          <span className="dl-peer-record">
            <em className="is-win">{p.wins}</em>
            <span aria-hidden="true">–</span>
            <em className="is-loss">{p.losses}</em>
          </span>
          <span className={`dl-peer-delta ${p.delta > 0 ? "is-win" : "is-loss"}`}>{c.pts(p.delta)}</span>
        </button>
      </li>
    );
  };

  /**
   * **Sin filas no hay tarjeta.** Un cartel de "todavía no jugaste con nadie
   * dos veces" sería ocupar la columna para decir que no hay nada — y en el
   * modo clasificatorias, donde la cola abrió hace semanas, sería lo normal.
   */
  if (lista.length === 0) return null;

  return (
    <div className="box dl-pcard">
      <h2 className="box-title dl-pcard-title">{kind === "mates" ? c.matesTitle : c.enemiesTitle}</h2>
      <p className="detail-note dl-peers-note">
        {kind === "mates" ? c.matesLead : c.enemiesLead}
      </p>
      <ul className="dl-peers">
        {lista.map((p) => {
          const cuenta = nombres.get(p.accountId);
          const nombre = cuenta?.name ?? String(p.accountId);
          return (
            <li key={p.accountId}>
              <button
                type="button"
                className="dl-peer"
                onClick={() => onOpenAccount(p.accountId)}
                title={c.rowTitle(nombre, p.matches, p.wins, p.losses)}
              >
                {cuenta?.avatar ? (
                  <img src={cuenta.avatar} alt="" width={28} height={28} loading="lazy" decoding="async" />
                ) : (
                  <span className="dl-peer-face" aria-hidden="true" />
                )}
                <span className="dl-peer-name">{nombre}</span>
                {/* **Cuántas antes de cómo salió**: primero la muestra y después
                    el resultado, que es el orden en que hay que leerlos para no
                    tomarse en serio un 2-0. Y deja el récord contra el borde
                    derecho, alineado entre filas, que es donde se lo busca. */}
                <span className="dl-peer-matches">
                  {(kind === "mates" ? c.matches : c.against)(p.matches.toLocaleString(locale))}
                </span>
                {/* El récord y no el porcentaje: "1-1" dice a la vez cómo salió y
                    sobre cuántas partidas, y a estas muestras el porcentaje solo
                    convertiría dos partidas en un "50%" que suena medido. */}
                <span className="dl-peer-record">
                  <em className="is-win">{p.wins}</em>
                  <span aria-hidden="true">–</span>
                  <em className="is-loss">{p.losses}</em>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {impacto && (impacto.up.length > 0 || impacto.down.length > 0) && (
        <div className="dl-peer-impacts">
          <h3 className="dl-peer-impact-title">{c.impactTitle}</h3>
          <p className="detail-note dl-peers-note">{c.impactLead(pct(impacto.base))}</p>
          {impacto.up.length > 0 && (
            <>
              <h4 className="dl-peer-impact-h">{c.up}</h4>
              <ul className="dl-peers">{impacto.up.map(fila)}</ul>
            </>
          )}
          {impacto.down.length > 0 && (
            <>
              <h4 className="dl-peer-impact-h">{c.down}</h4>
              <ul className="dl-peers">{impacto.down.map(fila)}</ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
