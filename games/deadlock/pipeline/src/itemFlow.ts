import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

/**
 * Qué se compra en cada etapa de la partida y qué viene después (2026-12-09),
 * para la ficha del héroe.
 *
 *   npm run build:item-flow
 *
 * `item-flow-stats` agrupa las compras de un héroe en cuatro etapas (0–9,
 * 9–20, 20–30 y 30+ minutos) y da, por objeto y etapa, partidas, victorias y un
 * **winrate ajustado por almas**: el del objeto si sus compradores hubieran
 * tenido las almas de todos los que compraron algo en esa etapa. Es lo que
 * separa al objeto de quién ya va ganando. Los `edges` dicen qué se compró en
 * la etapa siguiente después de cada objeto.
 *
 * Se quedan los objetos que compra al menos el 4 % de quienes llegaron a la
 * etapa (hasta 10 por etapa) y, de cada uno, los 5 que más le siguen. Todos los
 * rangos, la ventana de la API (30 días). ~3 KB por héroe; un pedido por
 * héroe (~1,2 MB, ~3 s) con 2 s de respiro: con menos, la API corta por
 * límite de lectura cerca del héroe 37 (medido el 9/12).
 */

const API = "https://api.deadlock-api.com/v1/analytics/item-flow-stats";
const OUT = "../data/item-flow";
export const MIN_SHARE = 0.04;
export const TOP_PER_COLUMN = 10;
export const TOP_NEXT = 5;

export interface FlowNode {
  column: number;
  item_id: number;
  wins: number;
  matches: number;
  adjusted_win_rate: number;
}
export interface FlowEdge {
  from_column: number;
  from_item_id: number;
  to_item_id: number;
  matches: number;
}
export interface FlowResponse {
  nodes: FlowNode[];
  edges: FlowEdge[];
  reached_per_column: number[];
  reached_wins_per_column: number[];
}

/** `[item_id, partidas, winrate crudo ×1000, winrate ajustado ×1000, siguientes: [item_id, partidas][]]`. */
export type FlowItem = [number, number, number, number, [number, number][]];

export interface ItemFlowFile {
  generatedAt: string;
  heroId: number;
  /** Por etapa: cuántos llegaron a comprar algo y su winrate ×1000. */
  reached: [number, number][];
  /**
   * Por etapa, la vara: el winrate ajustado promedio de **todas** las compras de
   * la etapa (pesado por compras) ×1000. No es el de `reached`: quien va ganando
   * compra más objetos y pesa más en las compras que en las partidas, así que
   * contra `reached` casi todo salía arriba (medido el 9/12: +2 a +4 en Abrams).
   */
  ref: number[];
  columns: FlowItem[][];
}

export function packFlow(r: FlowResponse): Pick<ItemFlowFile, "reached" | "ref" | "columns"> {
  const reached = r.reached_per_column.map((n, i): [number, number] => [n, n ? Math.round((r.reached_wins_per_column[i] / n) * 1000) : 0]);
  const ref = reached.map((_, col) => {
    const ns = r.nodes.filter((x) => x.column === col);
    const n = ns.reduce((a, x) => a + x.matches, 0);
    return n ? Math.round((ns.reduce((a, x) => a + x.matches * x.adjusted_win_rate, 0) / n) * 1000) : 0;
  });
  const columns: FlowItem[][] = reached.map(([n], col) =>
    r.nodes
      .filter((x) => x.column === col && n > 0 && x.matches / n >= MIN_SHARE)
      .sort((a, b) => b.matches - a.matches)
      .slice(0, TOP_PER_COLUMN)
      .map((x): FlowItem => [x.item_id, x.matches, Math.round((x.wins / x.matches) * 1000), Math.round(x.adjusted_win_rate * 1000), []])
  );
  for (let col = 0; col < columns.length - 1; col++) {
    const siguientes = new Set(columns[col + 1].map((x) => x[0]));
    for (const it of columns[col]) {
      it[4] = r.edges
        .filter((e) => e.from_column === col && e.from_item_id === it[0] && siguientes.has(e.to_item_id))
        .sort((a, b) => b.matches - a.matches)
        .slice(0, TOP_NEXT)
        .map((e): [number, number] => [e.to_item_id, e.matches]);
    }
  }
  return { reached, ref, columns };
}

async function main() {
  const catalog = JSON.parse(readFileSync("../data/catalog.json", "utf8")) as { heroes: Record<string, unknown> };
  // `HEROES=85,86` repite sólo esos (para completar una corrida que la API cortó).
  const solo = process.env.HEROES?.split(",").map(Number);
  const heroIds = Object.keys(catalog.heroes).map(Number).filter((id) => !solo || solo.includes(id));
  const now = new Date();
  mkdirSync(OUT, { recursive: true });
  let ok = 0;
  for (const id of heroIds) {
    try {
      let res: Response | null = null;
      for (let intento = 0; intento < 4; intento++) {
        res = await fetch(`${API}?hero_ids=${id}&min_matches=500`, { headers: { "User-Agent": "vestigo.gg pipeline" } });
        if (res.ok || (res.status !== 429 && res.status < 500)) break;
        // El límite de la API es por minuto: esperar de a 20 s.
        await new Promise((r) => setTimeout(r, 20_000 * (intento + 1)));
      }
      if (!res?.ok) throw new Error(`HTTP ${res?.status}`);
      const packed = packFlow((await res.json()) as FlowResponse);
      if (packed.columns.some((c) => c.length < 3)) {
        console.log(`  héroe ${id}: alguna etapa sin muestra, lo salteo`);
        continue;
      }
      const file: ItemFlowFile = { generatedAt: now.toISOString(), heroId: id, ...packed };
      writeFileSync(`${OUT}/${id}.json`, JSON.stringify(file));
      ok++;
    } catch (e) {
      console.log(`  héroe ${id}: ${e instanceof Error ? e.message : e}; queda el archivo anterior`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  console.log(`  ${ok} de ${heroIds.length} héroes con recorrido de compras`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
