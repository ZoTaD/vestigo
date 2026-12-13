import { describe, expect, it } from "vitest";
import { readCurve, THIN } from "../src/DeadlockHeroMoments";

const D: [number, number | null][] = [[0, 1200], [1200, 1500], [1500, 1800], [1800, 2100], [2100, 2400], [2400, 2700], [2700, null]];

describe("readCurve", () => {
  it("de partida larga si gana 3 puntos más pasados los 35 que antes de los 25", () => {
    const r = readCurve(D, [[400, 180], [1500, 700], [5000, 2500], [7000, 3600], [4000, 2120], [1500, 800], [500, 255]]);
    expect(r.kind).toBe("late");
    expect(r.best).toBe(5);
  });
  it("parejo con poca diferencia o poca muestra", () => {
    expect(readCurve(D, [[400, 200], [1500, 760], [5000, 2500], [7000, 3500], [4000, 2050], [1500, 760], [500, 250]]).kind).toBe("even");
    expect(readCurve(D, [[100, 90], [100, 90], [5000, 2500], [7000, 3500], [100, 10], [100, 10], [100, 10]]).kind).toBe("even");
  });
  it("el mejor tramo ignora los de poca muestra", () => {
    const r = readCurve(D, [[THIN - 1, THIN - 1], [1500, 800], [5000, 2500], [7000, 3500], [4000, 2000], [1500, 700], [500, 200]]);
    expect(r.kind).toBe("early");
    expect(r.best).toBe(1);
  });
});
