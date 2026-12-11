import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

/**
 * El orden de habilidades como árbol (2026-12-09), para la ficha del héroe.
 *
 *   npm run build:ability-tree
 *
 * `ability-order-tree` da un nodo por cada comienzo de orden ("primero A, después
 * A otra vez, después B…") con las partidas y victorias de todos los que
 * empezaron así; `ability-max-first-stats`, qué habilidad maxea primero cada
 * jugador. Todos los rangos, 30 días (la ventana de la API).
 *
 * **El winrate sólo se compara entre hermanos.** Más abajo en el árbol gana más
 * gente porque llegar a 16 puntos es haber ido ganando: medido el 9/12 en
 * Abrams, del 52 % en el paso 1 al 67 % en el 16. Dos opciones del mismo paso
 * sí se pueden comparar: vienen del mismo punto de la partida.
 *
 * Se poda lo que casi nadie hace (menos del 8 % de su paso o menos de 2.000
 * partidas) y se corta en 16 puntos: ~3 KB por héroe. Las habilidades van como
 * índice (0–3) en `ids` y cada nodo como la tira de índices de su camino.
 */

const API = "https://api.deadlock-api.com/v1/analytics";
const OUT = "../data/ability-tree";
export const MAX_DEPTH = 16;
export const MIN_SHARE = 0.08;
export const MIN_MATCHES = 2000;

export interface TreeNode {
  abilities: number[];
  wins: number;
  matches: number;
}
export interface MaxFirstRow {
  ability_id: number | null;
  wins: number;
  matches: number;
}

export interface AbilityTreeFile {
  generatedAt: string;
  heroId: number;
  /** Las habilidades, en el orden de los índices de `nodes`. */
  ids: number[];
  /** Camino como tira de índices ("0012") → `[partidas, victorias]`. */
  nodes: Record<string, [number, number]>;
  /** Qué maxean primero: `[índice o -1 si ninguna, partidas, victorias]`. */
  maxFirst: [number, number, number][];
}

/** El árbol podado: sólo los nodos cuyo padre quedó y que pesan en su paso. */
export function pruneTree(nodes: TreeNode[]): { ids: number[]; nodes: AbilityTreeFile["nodes"] } {
  const raices = nodes.filter((n) => n.abilities.length === 1).sort((a, b) => b.matches - a.matches);
  const ids: number[] = [];
  const idx = (id: number) => {
    let i = ids.indexOf(id);
    if (i < 0) {
      ids.push(id);
      i = ids.length - 1;
    }
    return i;
  };
  // Primero las raíces, así el índice 0 es la habilidad que más se abre primero.
  for (const r of raices) idx(r.abilities[0]);
  const porPadre = new Map<string, TreeNode[]>();
  for (const n of nodes) {
    if (n.abilities.length > MAX_DEPTH) continue;
    const padre = n.abilities.slice(0, -1).join(",");
    const l = porPadre.get(padre) ?? [];
    l.push(n);
    porPadre.set(padre, l);
  }
  const out: AbilityTreeFile["nodes"] = {};
  const visitar = (padre: string, clavePadre: string) => {
    const hijos = porPadre.get(padre) ?? [];
    const total = hijos.reduce((a, h) => a + h.matches, 0);
    for (const h of hijos) {
      if (h.matches < MIN_MATCHES || h.matches / total < MIN_SHARE) continue;
      const clave = clavePadre + idx(h.abilities[h.abilities.length - 1]).toString();
      out[clave] = [h.matches, h.wins];
      visitar(h.abilities.join(","), clave);
    }
  };
  visitar("", "");
  return { ids, nodes: out };
}

/** Qué maxean primero, con los índices de `ids` (suma al final la que no estuviera). */
export function packMaxFirst(rows: MaxFirstRow[], ids: number[]): AbilityTreeFile["maxFirst"] {
  return rows
    .map((r): [number, number, number] => {
      if (r.ability_id === null) return [-1, r.matches, r.wins];
      if (!ids.includes(r.ability_id)) ids.push(r.ability_id);
      return [ids.indexOf(r.ability_id), r.matches, r.wins];
    })
    .sort((a, b) => b[1] - a[1]);
}

async function get<T>(path: string): Promise<T> {
  for (let intento = 0; ; intento++) {
    const res = await fetch(`${API}/${path}`, { headers: { "User-Agent": "vestigo.gg pipeline" } });
    if (res.ok) return (await res.json()) as T;
    if ((res.status === 429 || res.status >= 500) && intento < 3) {
      await new Promise((r) => setTimeout(r, 5000 * (intento + 1)));
      continue;
    }
    throw new Error(`HTTP ${res.status}`);
  }
}

async function main() {
  const catalog = JSON.parse(readFileSync("../data/catalog.json", "utf8")) as { heroes: Record<string, unknown> };
  const heroIds = Object.keys(catalog.heroes).map(Number);
  const now = new Date();
  mkdirSync(OUT, { recursive: true });
  let ok = 0;
  for (const id of heroIds) {
    try {
      const tree = await get<TreeNode[]>(`ability-order-tree?hero_id=${id}&min_matches=${MIN_MATCHES}`);
      const { ids, nodes } = pruneTree(tree);
      if (Object.keys(nodes).length < 8) {
        console.log(`  héroe ${id}: árbol flaco, lo salteo`);
        continue;
      }
      const max = await get<MaxFirstRow[]>(`ability-max-first-stats?hero_id=${id}`);
      const file: AbilityTreeFile = { generatedAt: now.toISOString(), heroId: id, ids, nodes, maxFirst: packMaxFirst(max, ids) };
      writeFileSync(`${OUT}/${id}.json`, JSON.stringify(file));
      ok++;
    } catch (e) {
      console.log(`  héroe ${id}: ${e instanceof Error ? e.message : e}; queda el archivo anterior`);
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  console.log(`  ${ok} de ${heroIds.length} héroes con árbol de habilidades`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
