import { describe, expect, it } from "vitest";
import { MIN_SHARE, packFlow, type FlowResponse } from "../src/itemFlow";

const nodo = (column: number, item_id: number, matches: number, adjusted_win_rate = 0.5) => ({
  column,
  item_id,
  matches,
  wins: Math.round(matches / 2),
  adjusted_win_rate,
});

describe("recorrido de compras", () => {
  const r: FlowResponse = {
    reached_per_column: [1000, 800],
    reached_wins_per_column: [500, 420],
    nodes: [nodo(0, 1, 600, 0.52), nodo(0, 2, 400, 0.48), nodo(0, 3, Math.floor(1000 * MIN_SHARE) - 1, 0.6), nodo(1, 4, 500, 0.55), nodo(1, 5, 300, 0.5)],
    edges: [
      { from_column: 0, from_item_id: 1, to_item_id: 5, matches: 200 },
      { from_column: 0, from_item_id: 1, to_item_id: 4, matches: 300 },
      { from_column: 0, from_item_id: 1, to_item_id: 3, matches: 900 },
    ],
  };
  const f = packFlow(r);

  it("deja los objetos con peso en su etapa, de más a menos comprados", () => {
    expect(f.columns[0].map((x) => x[0])).toEqual([1, 2]);
    expect(f.columns[1].map((x) => x[0])).toEqual([4, 5]);
  });

  it("la vara es el ajustado promedio de todas las compras de la etapa", () => {
    // (600·0,52 + 400·0,48 + 39·0,6) / 1039
    expect(f.ref[0]).toBe(Math.round(((600 * 0.52 + 400 * 0.48 + 39 * 0.6) / 1039) * 1000));
    expect(f.reached).toEqual([
      [1000, 500],
      [800, 525],
    ]);
  });

  it("lo que sigue sólo apunta a objetos de la etapa siguiente que quedaron", () => {
    expect(f.columns[0][0][4]).toEqual([
      [4, 300],
      [5, 200],
    ]);
  });
});
