import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

/**
 * Cuánto suma cada objeto a ganar, por héroe (2026-12-09).
 *
 *   npm run build:item-wpa
 *
 * `item-wpa-stats` de deadlock-api (experimental) da la **probabilidad de
 * victoria añadida** de cada compra: el equipo del comprador contra las otras
 * compras del mismo nivel de objeto, mismo héroe, mismo minuto (de a 10) y
 * misma probabilidad de ganar en ese momento (almas, objetivos, muertos). Es lo
 * que el winrate crudo no puede: un objeto caro "gana" porque lo compra quien
 * ya va ganando, acá se compara con quien iba igual.
 *
 * Un pedido para **todos los héroes juntos** con `bucket=hero` (los
 * pares raros vienen achicados hacia el valor del objeto en todos los héroes,
 * `hero_weight` dice cuánto es del héroe), y uno por héroe con
 * `bucket=game_time_min` para "según cuándo lo comprás". Todos los rangos: por
 * banda la muestra no alcanza (medido el 9/12: en Phantom+ el 95 % de las filas
 * sale "unclear").
 *
 * Ventana: la de la API, 30 días con más peso a los recientes (vida media
 * calibrada por ellos), así un parche se nota en días.
 *
 * Sale un archivo por héroe (`item-wpa/<id>.json`, ~5 KB) que la ficha baja
 * sola. Si falla el pedido grande no se escribe nada; si falla el de un héroe,
 * ese héroe sale sin la parte por minuto.
 */

const API = "https://api.deadlock-api.com/v1/analytics/item-wpa-stats";
const DATA = "../data";
const UA = { "User-Agent": "vestigo.gg pipeline" };
/** Compras mínimas por fila. Con menos, el intervalo es una sábana. */
export const MIN_PURCHASES = 300;
/** Compras mínimas de un tramo de minutos para dibujarlo. */
export const MIN_TIME_PURCHASES = 200;

export type Grade = "clearly_better" | "better" | "unclear" | "worse" | "clearly_worse";
export const GRADES: Grade[] = ["clearly_worse", "worse", "unclear", "better", "clearly_better"];

export interface WpaRow {
  item_id: number;
  bucket: number;
  wpa: number;
  wpa_low: number;
  wpa_high: number;
  grade: Grade;
  purchases: number;
  hero_weight?: number | null;
}

/** `[item_id, wpa ×10, bajo ×10, alto ×10, nota (0–4, de "clearly_worse" a "clearly_better"), compras]`. */
export type ItemRow = [number, number, number, number, number, number];
/** `[minuto desde, wpa ×10, bajo ×10, alto ×10, compras]`. */
export type TimeRow = [number, number, number, number, number];

export interface ItemWpaFile {
  generatedAt: string;
  heroId: number;
  from: string;
  to: string;
  /** Ordenadas de la que más suma a la que más resta. */
  items: ItemRow[];
  /** Por objeto, sus tramos de 10 minutos con muestra. */
  time: Record<string, TimeRow[]>;
}

const d10 = (v: number) => Math.round(v * 10);

export function toItemRow(r: WpaRow): ItemRow {
  return [r.item_id, d10(r.wpa), d10(r.wpa_low), d10(r.wpa_high), GRADES.indexOf(r.grade), r.purchases];
}

/** Las filas de un héroe, sin las flacas, de la que más suma a la que más resta. */
export function heroItems(rows: WpaRow[], heroId: number): ItemRow[] {
  return rows
    .filter((r) => r.bucket === heroId && r.purchases >= MIN_PURCHASES)
    .sort((a, b) => b.wpa - a.wpa)
    .map(toItemRow);
}

/** Los tramos por minuto, sólo de los objetos que la ficha muestra y con muestra. */
export function heroTime(rows: WpaRow[], keep: Set<number>): Record<string, TimeRow[]> {
  const out: Record<string, TimeRow[]> = {};
  for (const r of rows) {
    if (!keep.has(r.item_id) || r.purchases < MIN_TIME_PURCHASES) continue;
    (out[r.item_id] ??= []).push([r.bucket, d10(r.wpa), d10(r.wpa_low), d10(r.wpa_high), r.purchases]);
  }
  for (const k of Object.keys(out)) {
    out[k].sort((a, b) => a[0] - b[0]);
    // Un solo tramo no dice "cuándo": es el mismo número de arriba.
    if (out[k].length < 2) delete out[k];
  }
  return out;
}

async function get(q: string): Promise<WpaRow[]> {
  for (let intento = 0; ; intento++) {
    const res = await fetch(`${API}?${q}`, { headers: UA });
    if (res.ok) return (await res.json()) as WpaRow[];
    if ((res.status === 429 || res.status >= 500) && intento < 3) {
      await new Promise((r) => setTimeout(r, 5000 * (intento + 1)));
      continue;
    }
    throw new Error(`HTTP ${res.status}`);
  }
}

async function main() {
  const catalog = JSON.parse(readFileSync(`${DATA}/catalog.json`, "utf8")) as { heroes: Record<string, unknown> };
  const heroIds = Object.keys(catalog.heroes).map(Number);
  const now = new Date();
  const dia = (d: Date) => d.toISOString().slice(0, 10);
  const from = dia(new Date(now.getTime() - 30 * 86_400_000));
  mkdirSync(`${DATA}/item-wpa`, { recursive: true });

  const all = await get(`bucket=hero&min_purchases=${MIN_PURCHASES}`);
  console.log(`  ${all.length} filas héroe × objeto`);

  let ok = 0;
  for (const id of heroIds) {
    const items = heroItems(all, id);
    if (items.length < 10) {
      console.log(`  héroe ${id}: ${items.length} objetos con muestra, lo salteo`);
      continue;
    }
    let time: Record<string, TimeRow[]> = {};
    try {
      const rows = await get(`bucket=game_time_min&hero_ids=${id}&min_purchases=${MIN_TIME_PURCHASES}`);
      time = heroTime(rows, new Set(items.map((r) => r[0])));
    } catch (e) {
      console.log(`  héroe ${id}: por minuto ${e instanceof Error ? e.message : e}; sale sin esa parte`);
    }
    const file: ItemWpaFile = { generatedAt: now.toISOString(), heroId: id, from, to: dia(now), items, time };
    writeFileSync(`${DATA}/item-wpa/${id}.json`, JSON.stringify(file));
    ok++;
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log(`  ${ok} de ${heroIds.length} héroes con aporte por objeto`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
