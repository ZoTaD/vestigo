import { describe, expect, it } from "vitest";
import { weekBandOfBadge, weekStanding, type WeekFile } from "../src/deadlockWeekData";

const file = (bins: number[]): WeekFile => ({
  generatedAt: "", readTo: 0, from: 86400, bands: ["phantom-above", "archon-oracle", "ritualist-emissary", "arcanist-below"],
  hist: { min: 0, step: 1, bins: bins.length }, top: [[], [], [], []], heroes: {},
  days: { "86400": [bins, [], [], []], "0": [bins.map(() => 1000), [], [], []] }, names: {},
});

describe("dónde cae una nota en la semana", () => {
  it("cuenta las de abajo y reparte el casillero parejo", () => {
    const s = weekStanding(file([10, 10, 10, 10]), 0, 2.5);
    expect(s.total).toBe(40);
    expect(s.better).toBeCloseTo(25 / 40);
    expect(s.position).toBe(15);
  });
  it("no cuenta días de antes de la semana", () => {
    expect(weekStanding(file([1, 1]), 0, 0).total).toBe(2);
  });
  it("la banda sale del rango", () => {
    expect(weekBandOfBadge(116)).toBe(0);
    expect(weekBandOfBadge(85)).toBe(1);
    expect(weekBandOfBadge(61)).toBe(2);
    expect(weekBandOfBadge(31)).toBe(3);
    expect(weekBandOfBadge(0)).toBe(-1);
  });
});
