import { describe, expect, it } from "vitest";
import { MIN_MATCHES, packMaxFirst, pruneTree, type TreeNode } from "../src/abilityTree";

const nodo = (abilities: number[], matches: number, wins = Math.round(matches / 2)): TreeNode => ({ abilities, matches, wins });

describe("árbol de habilidades", () => {
  it("indexa desde la raíz más abierta y poda lo que pesa poco o se queda sin padre", () => {
    const m = MIN_MATCHES * 100;
    const { ids, nodes } = pruneTree([
      nodo([7], m),
      nodo([9], m * 3),
      nodo([9, 9], m * 2),
      nodo([9, 7], m),
      nodo([9, 5], Math.round(m * 0.05)), // menos del 8 % de su paso
      nodo([7, 5], MIN_MATCHES - 1), // muy pocas partidas
      nodo([7, 5, 5], m), // su padre se podó
    ]);
    expect(ids.slice(0, 2)).toEqual([9, 7]);
    expect(Object.keys(nodes).sort()).toEqual(["0", "00", "01", "1"]);
  });

  it("maxear primero: ninguna va como -1 y una habilidad nueva se suma a los índices", () => {
    const ids = [9, 7];
    const rows = packMaxFirst(
      [
        { ability_id: 7, matches: 10, wins: 5 },
        { ability_id: null, matches: 3, wins: 1 },
        { ability_id: 4, matches: 20, wins: 9 },
      ],
      ids
    );
    expect(ids).toEqual([9, 7, 4]);
    expect(rows).toEqual([
      [2, 20, 9],
      [1, 10, 5],
      [-1, 3, 1],
    ]);
  });
});
