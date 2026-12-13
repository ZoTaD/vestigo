import { describe, expect, it } from "vitest";
import { binOf, HIST_BINS, letterIndex, mergeTop, type Perf } from "./weeklyBest";

const p = (m: number, a: number, c: number, t = 1000): Perf => ({
  m, a, h: 1, c, g: 0, z: [0, 0, 0], q: [0, 0, 0], n: [0, 0, 0], k: [0, 0, 0], t, d: 1800, w: true, b: 0,
});

describe("mejores de la semana", () => {
  it("deja las mejores, sin repetir jugador en la misma partida", () => {
    const out = mergeTop([p(1, 1, 2), p(2, 2, 1)], [p(1, 1, 2), p(3, 3, 3)], 2, 0);
    expect(out.map((x) => x.m)).toEqual([3, 1]);
  });
  it("tira las de antes de la semana", () => {
    expect(mergeTop([p(1, 1, 5, 10)], [p(2, 2, 1, 500)], 5, 100).map((x) => x.m)).toEqual([2]);
  });
  it("la letra sale de los cortes como en gradeOf", () => {
    const cuts = [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5];
    expect(letterIndex(-2, cuts)).toBe(0);
    expect(letterIndex(0, cuts)).toBe(3);
    expect(letterIndex(3, cuts)).toBe(8);
    expect(letterIndex(0, undefined)).toBe(-1);
  });
  it("el casillero del histograma no se sale", () => {
    expect(binOf(-99)).toBe(0);
    expect(binOf(99)).toBe(HIST_BINS - 1);
  });
});
