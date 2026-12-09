import { useEffect, useMemo, useState } from "react";
import { useCopy } from "./deadlockCopy";
import { useLocale } from "./i18n";
import GameImg from "./GameImg";
import type { KitAbility } from "./deadlockHeroKitData";
import "./styles/deadlock-abilitytree.css";

/**
 * El orden de habilidades como árbol (2026-12-09), en la ficha del héroe,
 * debajo de "Qué subir primero".
 *
 * Arriba, qué maxea primero la gente y cómo le va. Abajo, el camino punto por
 * punto: en cada paso las opciones que de verdad se juegan (las que pesan menos
 * del 8 % se podaron en `abilityTree.ts`), con qué parte eligió cada una y
 * cuánto ganó. Tocar otra opción cambia el camino desde ahí y sigue por lo más
 * jugado.
 *
 * **El winrate se compara sólo dentro de un paso**: más abajo gana más gente
 * porque llegar a 16 puntos es ir ganando. Por eso se marca la mejor opción de
 * cada paso y no hay un "camino que más gana".
 */

interface AbilityTreeFile {
  ids: number[];
  nodes: Record<string, [number, number]>;
  maxFirst: [number, number, number][];
}

const FILES = import.meta.glob<{ default: AbilityTreeFile }>("../../games/deadlock/data/ability-tree/*.json");

/** Diferencia de winrate mínima, en puntos, para marcar una opción como la que más gana del paso. */
const MARGEN = 1;
/** Partidas mínimas para que una opción compita por "la que más gana". */
const MIN_COMPARAR = 5000;

function useAbilityTree(heroId: number): AbilityTreeFile | null {
  const [file, setFile] = useState<AbilityTreeFile | null>(null);
  useEffect(() => {
    setFile(null);
    const load = FILES[`../../games/deadlock/data/ability-tree/${heroId}.json`];
    if (!load) return;
    let vivo = true;
    load().then(
      (m) => vivo && setFile(m.default),
      () => undefined
    );
    return () => {
      vivo = false;
    };
  }, [heroId]);
  return file;
}

/** Los hijos de un camino, del más jugado al menos. */
export function childrenOf(nodes: AbilityTreeFile["nodes"], path: string): { key: string; matches: number; wins: number }[] {
  const out: { key: string; matches: number; wins: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const k = path + i;
    const n = nodes[k];
    if (n) out.push({ key: k, matches: n[0], wins: n[1] });
  }
  return out.sort((a, b) => b.matches - a.matches);
}

/** Desde un camino, sigue siempre por lo más jugado hasta donde llegue el árbol. */
export function extend(nodes: AbilityTreeFile["nodes"], path: string): string {
  let p = path;
  for (;;) {
    const hijos = childrenOf(nodes, p);
    if (!hijos.length) return p;
    p = hijos[0].key;
  }
}

export default function DeadlockAbilityTree({ heroId, abilities }: { heroId: number; abilities: KitAbility[] }) {
  const t = useCopy().deadlock.hero.kit.tree;
  const locale = useLocale();
  const file = useAbilityTree(heroId);
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => setPath(null), [heroId]);
  const comun = useMemo(() => (file ? extend(file.nodes, "") : ""), [file]);
  if (!file) return null;

  const porId = new Map(abilities.map((a) => [a.id, a]));
  const hab = (i: number) => porId.get(file.ids[i]);
  if (file.ids.some((id) => !porId.has(id))) return null;

  const camino = path ?? comun;
  const pct = (v: number) => `${(v * 100).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`;
  const share = (v: number) => `${Math.round(v * 100)} %`;

  // Qué maxean primero: sin la fila de "ninguna" (partidas cortas, gana poco por eso).
  const maxRows = file.maxFirst.filter((r) => r[0] >= 0);
  const maxTotal = file.maxFirst.reduce((a, r) => a + r[1], 0);
  const maxMejor = maxRows.filter((r) => r[1] >= MIN_COMPARAR).sort((a, b) => b[2] / b[1] - a[2] / a[1])[0];

  // Los pasos del camino elegido, cada uno con sus opciones.
  const pasos = [...camino].map((_, i) => {
    const previo = camino.slice(0, i);
    const opciones = childrenOf(file.nodes, previo);
    const total = opciones.reduce((a, o) => a + o.matches, 0);
    const comparables = opciones.filter((o) => o.matches >= MIN_COMPARAR);
    const mejor = comparables.sort((a, b) => b.wins / b.matches - a.wins / a.matches)[0];
    const segundo = comparables[1];
    const destacada = mejor && segundo && (mejor.wins / mejor.matches - segundo.wins / segundo.matches) * 100 >= MARGEN ? mejor.key : null;
    return { n: i + 1, previo, opciones, total, destacada };
  });

  /** Cuántas veces ya se subió esta habilidad antes de este paso: 0 = la abre. */
  const vecesAntes = (previo: string, idx: number) => [...previo].filter((c) => Number(c) === idx).length;

  return (
    <section className="box dl-at">
      <div className="box-head">
        <h3 className="box-title">{t.title}</h3>
        <span className="dl-hp-kicker">{t.kicker}</span>
      </div>

      <p className="dl-at-sub">{t.maxTitle}</p>
      <ul className="dl-at-max">
        {maxRows.map(([i, m, w]) => {
          const a = hab(i)!;
          return (
            <li key={i} data-best={maxMejor && maxMejor[0] === i && maxRows.length > 1 ? "" : undefined}>
              <GameImg className="abi" src={a.img} alt="" width={32} height={32} loading="lazy" decoding="async" />
              <span className="dl-at-name">{a.name}</span>
              <span className="dl-at-bar">
                <span style={{ width: `${(m / maxTotal) * 100}%` }} />
              </span>
              <span className="dl-at-share">{share(m / maxTotal)}</span>
              <span className="dl-at-wr">{pct(w / m)}</span>
            </li>
          );
        })}
      </ul>

      <div className="dl-at-pathhead">
        <p className="dl-at-sub">{t.pathTitle}</p>
        {path !== null && path !== comun && (
          <button type="button" className="dl-at-reset" onClick={() => setPath(null)}>
            {t.reset}
          </button>
        )}
      </div>
      <p className="detail-note">{t.pathLead}</p>
      <ol className="dl-at-steps">
        {pasos.map((p) => (
          <li key={p.n} data-choice={p.opciones.length > 1 ? "" : undefined}>
            <span className="dl-at-n">{p.n}</span>
            <div className="dl-at-opts">
              {p.opciones.map((o) => {
                const idx = Number(o.key[o.key.length - 1]);
                const a = hab(idx)!;
                const antes = vecesAntes(p.previo, idx);
                const activa = camino.startsWith(o.key);
                return (
                  <button
                    key={o.key}
                    type="button"
                    className="dl-at-opt"
                    aria-pressed={activa}
                    data-best={p.destacada === o.key ? "" : undefined}
                    onClick={() => setPath(extend(file.nodes, o.key))}
                    title={a.name}
                  >
                    <GameImg className="abi" src={a.img} alt="" width={28} height={28} loading="lazy" decoding="async" />
                    <span className="dl-at-opt-text">
                      <b>{antes === 0 ? t.unlock(a.name) : t.upgrade(a.name, antes)}</b>
                      <span>
                        {p.opciones.length > 1 ? `${share(o.matches / p.total)} · ` : ""}
                        {t.wins(pct(o.wins / o.matches))}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      <p className="dl-hp-note">{t.note}</p>
    </section>
  );
}
