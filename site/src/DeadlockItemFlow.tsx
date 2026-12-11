import { useEffect, useState } from "react";
import { useCopy } from "./deadlockCopy";
import { useLang, useLocale } from "./i18n";
import { catalogItem } from "./deadlockItemsData";
import { ItemIcon } from "./DeadlockItemTip";
import "./styles/deadlock-itemflow.css";

/**
 * Recorrido de compras (2026-12-09), en la ficha del héroe: qué se compra en
 * cada etapa de la partida (0–9, 9–20, 20–30 y 30+ minutos), cuánto gana
 * ajustado por almas, y qué se compra después.
 *
 * El winrate de cada objeto es el **ajustado** de la API: el que tendría con
 * las almas de todos los que compraron algo en esa etapa. Se muestra contra el
 * promedio de todas las compras de la etapa, así "+2,1" es "gana 2,1 puntos
 * más que lo normal de esa etapa".
 * Tocar un objeto marca, en la etapa siguiente, qué compró después la gente que
 * lo compró. Los datos salen de `itemFlow.ts` (~3 KB por héroe).
 */

/** `[item_id, partidas, winrate crudo ×1000, winrate ajustado ×1000, siguientes: [item_id, partidas][]]`. */
type FlowItem = [number, number, number, number, [number, number][]];
interface ItemFlowFile {
  reached: [number, number][];
  /** La vara de cada etapa: el winrate ajustado promedio de todas sus compras ×1000. */
  ref: number[];
  columns: FlowItem[][];
}

const FILES = import.meta.glob<{ default: ItemFlowFile }>("../../games/deadlock/data/item-flow/*.json");

function useItemFlow(heroId: number): ItemFlowFile | null {
  const [file, setFile] = useState<ItemFlowFile | null>(null);
  useEffect(() => {
    setFile(null);
    const load = FILES[`../../games/deadlock/data/item-flow/${heroId}.json`];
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

/** Desde cuántos puntos (×10) contra la etapa una cifra va en verde o en rojo: 1,5. */
const MARGEN = 15;

export default function DeadlockItemFlow({ heroId, heroName }: { heroId: number; heroName: string }) {
  const t = useCopy().deadlock.hero.flow;
  const { lang } = useLang();
  const locale = useLocale();
  const file = useItemFlow(heroId);
  const [sel, setSel] = useState<{ col: number; id: number } | null>(null);
  useEffect(() => setSel(null), [heroId]);
  if (!file) return null;

  const share = (v: number) => `${Math.round(v * 100)} %`;
  const pts = (d: number) =>
    `${d > 0 ? "+" : d < 0 ? "−" : ""}${(Math.abs(d) / 10).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  const elegido = sel ? file.columns[sel.col].find((x) => x[0] === sel.id) : null;
  const despues = new Map((elegido?.[4] ?? []).map(([id, n]) => [id, n / elegido![1]]));

  return (
    <div className="dl-flow">
      <h3 className="dl-hp-lane-title">{t.title}</h3>
      <p className="detail-note">{t.lead(heroName)}</p>
      <div className="dl-flow-cols">
        {file.columns.map((col, c) => {
          const [llegan] = file.reached[c];
          const wr = file.ref[c];
          const siguiente = sel && sel.col === c - 1;
          return (
            <section key={c} className="dl-flow-col" data-next={siguiente ? "" : undefined}>
              <header>
                <h4>{t.stages[c]}</h4>
                <span>{c > 0 ? t.reached(share(llegan / file.reached[0][0])) : t.everyone}</span>
              </header>
              <ol>
                {col.map(([id, n, , adj]) => {
                  const d = adj - wr;
                  const sigue = siguiente ? despues.get(id) : undefined;
                  const activo = sel?.col === c && sel.id === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        className="dl-flow-item"
                        aria-pressed={activo}
                        data-dim={siguiente && sigue === undefined ? "" : undefined}
                        onClick={() => setSel(activo ? null : { col: c, id })}
                      >
                        <ItemIcon itemId={id} size={34} focusable={false} />
                        <span className="dl-flow-name">
                          {catalogItem(id)?.name[lang] ?? id}
                          <span>{sigue !== undefined ? t.after(share(sigue)) : t.buy(share(n / llegan))}</span>
                        </span>
                        <span className="dl-flow-d" data-dir={d >= MARGEN ? "up" : d <= -MARGEN ? "down" : undefined}>
                          {pts(d)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
      <p className="dl-hp-note">{sel ? t.selected(catalogItem(sel.id)?.name[lang] ?? "") : t.tap}</p>
      <p className="dl-hp-note">{t.method}</p>
    </div>
  );
}
