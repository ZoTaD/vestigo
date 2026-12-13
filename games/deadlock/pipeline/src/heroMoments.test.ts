import { describe, expect, it } from "vitest";
import { DURATIONS, curves } from "./heroMoments";

describe("curves", () => {
  it("arma una curva por héroe con un lugar por tramo, en cero si falta", () => {
    const out = curves([
      [{ hero_id: 1, wins: 5, losses: 5, matches: 10 }],
      [],
      [
        { hero_id: 1, wins: 3, losses: 1, matches: 4 },
        { hero_id: 2, wins: 1, losses: 1, matches: 2 },
      ],
    ]);
    expect(out["1"]).toEqual([[10, 5], [0, 0], [4, 3]]);
    expect(out["2"]).toEqual([[0, 0], [0, 0], [2, 1]]);
  });

  it("los tramos son contiguos y el último no tiene techo", () => {
    for (let i = 1; i < DURATIONS.length; i++) expect(DURATIONS[i][0]).toBe(DURATIONS[i - 1][1]);
    expect(DURATIONS.at(-1)![1]).toBeNull();
  });
});
