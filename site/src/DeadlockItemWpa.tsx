import { useEffect, useState } from "react";
import { useCopy } from "./deadlockCopy";
import { useLang, useLocale } from "./i18n";
import { catalogItem } from "./deadlockItemsData";
import { ItemIcon } from "./DeadlockItemTip";
import { LazyRows } from "./LazyRows";
import "./styles/deadlock-wpa.css";

/**
 * Qué objetos lo hacen ganar (2026-12-09): cuántos puntos de probabilidad de
 * victoria suma cada compra del héroe contra las otras compras hechas en la
 * misma situación (minuto, nivel de objeto, ventaja). El archivo del héroe
 * (~20 KB, `itemWpa.ts` en el pipeline) se baja solo y sin archivo no dibuja.
 *
 * Arriba las seis que más suman y las seis que más restan, sólo con nota firme
 * ("better" o mejor, "worse" o peor). Cada fila se abre en "según cuándo lo
 * comprás", los tramos de 10 minutos con muestra.
 */

/** `[item_id, wpa ×10, bajo ×10, alto ×10, nota 0–4, compras]`. */
export type WpaItem = [number, number, number, number, number, number];
/** `[minuto desde, wpa ×10, bajo ×10, alto ×10, compras]`. */
export type WpaTime = [number, number, number, number, number];
export interface ItemWpaFile {
  from: string;
  to: string;
  items: WpaItem[];
  time: Record<string, WpaTime[]>;
}

const FILES = import.meta.glob<{ default: ItemWpaFile }>("../../games/deadlock/data/item-wpa/*.json");

const memo = new Map<number, Promise<ItemWpaFile | null>>();
export function loadItemWpa(heroId: number): Promise<ItemWpaFile | null> {
  let p = memo.get(heroId);
  if (!p) {
    const load = FILES[`../../games/deadlock/data/item-wpa/${heroId}.json`];
    p = load ? load().then((m) => m.default) : Promise.resolve(null);
    p.catch(() => memo.delete(heroId));
    memo.set(heroId, p);
  }
  return p;
}

export function useItemWpa(heroId: number): ItemWpaFile | null | undefined {
  const [file, setFile] = useState<ItemWpaFile | null | undefined>(undefined);
  useEffect(() => {
    setFile(undefined);
    let vivo = true;
    loadItemWpa(heroId).then(
      (f) => vivo && setFile(f),
      () => vivo && setFile(null)
    );
    return () => {
      vivo = false;
    };
  }, [heroId]);
  return file;
}

/** Cuántas filas por lado. */
const TOP = 6;
/** El eje de las barras, en puntos: más allá se recorta (y se dice con la punta). */
const AXIS = 5;

/** Puntos con signo y una decimal: "+1,6" / "−0,4". */
export function useSignedPts() {
  const locale = useLocale();
  return (v10: number) =>
    `${v10 > 0 ? "+" : v10 < 0 ? "−" : ""}${(Math.abs(v10) / 10).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
}

/** De un valor en puntos a la posición en la barra (0–100 %), recortado al eje. */
const pos = (v10: number) => 50 + (Math.max(-AXIS, Math.min(AXIS, v10 / 10)) / AXIS) * 50;

function Bar({ row }: { row: [number, number, number] }) {
  const [v, lo, hi] = row;
  const dir = v >= 0 ? "up" : "down";
  return (
    <span className="dl-wpa-bar" aria-hidden="true" data-dir={dir}>
      <span className="dl-wpa-bar-range" style={{ left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%` }} />
      <span className="dl-wpa-bar-dot" style={{ left: `${pos(v)}%` }} />
    </span>
  );
}

function TimeRows({ rows }: { rows: WpaTime[] }) {
  const t = useCopy().deadlock.hero.itemWpa;
  const pts = useSignedPts();
  return (
    <div className="dl-wpa-time">
      <p className="dl-wpa-time-title">{t.whenTitle}</p>
      <ol>
        {rows.map((r) => (
          <li key={r[0]} data-unsure={r[2] < 0 && r[3] > 0 ? "" : undefined}>
            <span className="dl-wpa-time-min">{t.minutes(r[0])}</span>
            <Bar row={[r[1], r[2], r[3]]} />
            <span className="dl-wpa-time-val" data-dir={r[1] >= 0 ? "up" : "down"}>
              {pts(r[1])}
            </span>
          </li>
        ))}
      </ol>
      <p className="dl-hp-note">{t.whenNote}</p>
    </div>
  );
}

function Row({ row, time, open, onToggle }: { row: WpaItem; time?: WpaTime[]; open: boolean; onToggle: () => void }) {
  const t = useCopy().deadlock.hero.itemWpa;
  const { lang } = useLang();
  const pts = useSignedPts();
  const name = catalogItem(row[0])?.name[lang] ?? String(row[0]);
  const sure = row[4] === 0 || row[4] === 4;
  return (
    <>
      <button type="button" className="dl-wpa-row" aria-expanded={time ? open : undefined} disabled={!time} onClick={onToggle}>
        <ItemIcon itemId={row[0]} size={40} focusable={false} />
        <span className="dl-wpa-name">
          {name}
          <span className="dl-wpa-grade">{t.grade[row[4]]}</span>
        </span>
        <Bar row={[row[1], row[2], row[3]]} />
        <span className="dl-wpa-val" data-dir={row[1] >= 0 ? "up" : "down"} data-sure={sure || undefined}>
          {pts(row[1])}
        </span>
        {time && <span className="dl-wpa-caret" aria-hidden="true" />}
      </button>
      {open && time && <TimeRows rows={time} />}
    </>
  );
}

export default function DeadlockItemWpa({ heroId, heroName }: { heroId: number; heroName: string }) {
  const copy = useCopy();
  const t = copy.deadlock.hero.itemWpa;
  const locale = useLocale();
  const file = useItemWpa(heroId);
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);

  useEffect(() => {
    setOpen(null);
    setAll(false);
  }, [heroId]);

  if (!file) return null;
  const good = file.items.filter((r) => r[4] >= 3).slice(0, TOP);
  const bad = file.items.filter((r) => r[4] <= 1).reverse().slice(0, TOP);
  const nGood = file.items.filter((r) => r[4] >= 3).length;
  const nBad = file.items.filter((r) => r[4] <= 1).length;
  const dia = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const toggle = (id: number) => setOpen((o) => (o === id ? null : id));

  const lista = (rows: WpaItem[]) => (
    <ol className="dl-wpa-list">
      {rows.map((r) => (
        <li key={r[0]}>
          <Row row={r} time={file.time[r[0]]} open={open === r[0]} onToggle={() => toggle(r[0])} />
        </li>
      ))}
    </ol>
  );

  return (
    <div className="dl-wpa">
      <h3 className="dl-hp-lane-title">{t.title}</h3>
      <p className="detail-note">{t.lead(heroName, dia(file.from), dia(file.to))}</p>
      <div className="dl-wpa-grid">
        <section className="box dl-wpa-box" data-kind="good">
          <div className="box-head">
            <h4 className="box-title">{t.good}</h4>
            <span className="dl-hp-kicker">{t.count(nGood)}</span>
          </div>
          {good.length ? lista(good) : <p className="detail-note">{t.noneGood}</p>}
        </section>
        <section className="box dl-wpa-box" data-kind="bad">
          <div className="box-head">
            <h4 className="box-title">{t.bad}</h4>
            <span className="dl-hp-kicker">{t.count(nBad)}</span>
          </div>
          {bad.length ? lista(bad) : <p className="detail-note">{t.noneBad}</p>}
        </section>
      </div>
      <p className="dl-wpa-legend">
        <Bar row={[16, 8, 24]} />
        <span>{t.legend}</span>
      </p>
      <button type="button" className="dl-wpa-more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
        {all ? t.hideAll : t.showAll(file.items.length)}
      </button>
      {all && (
        <ul className="dl-wpa-list dl-wpa-all">
          <LazyRows
            items={file.items}
            rowHeight={52}
            tag="li"
            render={(r) => (
              <li key={r[0]}>
                <Row row={r} time={file.time[r[0]]} open={open === r[0]} onToggle={() => toggle(r[0])} />
              </li>
            )}
          />
        </ul>
      )}
      <p className="dl-hp-note">{t.method}</p>
    </div>
  );
}

/** Lo que suele sumar un objeto comprado en tal segundo: el tramo de su minuto si hay, si no el general. */
export function wpaAt(file: ItemWpaFile, itemId: number, buyS: number): [number, number, number] | null {
  const tramo = Math.min(60, Math.floor(buyS / 600) * 10);
  const t = file.time[itemId]?.find((r) => r[0] === tramo);
  if (t) return [t[1], t[2], t[3]];
  const r = file.items.find((x) => x[0] === itemId);
  return r ? [r[1], r[2], r[3]] : null;
}

/**
 * En la ficha de partida, debajo del orden de compra: de lo que compró este
 * jugador, lo que más suele sumar y lo que más suele restar con su héroe, en el
 * minuto en que lo compró. No mide su partida: dice cómo les fue a los demás.
 */
export function DeadlockMatchWpa({ heroId, purchases }: { heroId: number; purchases: { itemId: number; buyS: number }[] }) {
  const t = useCopy().deadlock.hero.itemWpa;
  const { lang } = useLang();
  const pts = useSignedPts();
  const file = useItemWpa(heroId);
  if (!file) return null;

  const vistos = new Set<number>();
  const filas: { itemId: number; buyS: number; v: [number, number, number] }[] = [];
  for (const p of purchases) {
    if (vistos.has(p.itemId)) continue;
    vistos.add(p.itemId);
    const v = wpaAt(file, p.itemId, p.buyS);
    if (v) filas.push({ itemId: p.itemId, buyS: p.buyS, v });
  }
  if (filas.length < 4) return null;
  filas.sort((a, b) => b.v[0] - a.v[0]);
  const mejores = filas.filter((f) => f.v[0] > 0).slice(0, 3);
  const peores = filas.filter((f) => f.v[0] < 0).reverse().slice(0, 3);

  const lista = (rows: typeof filas) => (
    <ol className="dl-wpa-list">
      {rows.map((f) => (
        <li key={f.itemId}>
          <div className="dl-wpa-row is-static">
            <ItemIcon itemId={f.itemId} size={40} />
            <span className="dl-wpa-name">
              {catalogItem(f.itemId)?.name[lang] ?? f.itemId}
              <span className="dl-wpa-grade">{t.boughtAt(Math.floor(f.buyS / 60))}</span>
            </span>
            <Bar row={f.v} />
            <span className="dl-wpa-val" data-dir={f.v[0] >= 0 ? "up" : "down"}>
              {pts(f.v[0])}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="dl-wpa dl-wpa-match">
      <p className="detail-note">{t.matchLead}</p>
      <div className="dl-wpa-grid">
        <section className="box dl-wpa-box">
          <h4 className="box-title">{t.matchBest}</h4>
          {mejores.length ? lista(mejores) : <p className="detail-note">{t.matchNoneBest}</p>}
        </section>
        <section className="box dl-wpa-box">
          <h4 className="box-title">{t.matchWorst}</h4>
          {peores.length ? lista(peores) : <p className="detail-note">{t.matchNoneWorst}</p>}
        </section>
      </div>
    </div>
  );
}
