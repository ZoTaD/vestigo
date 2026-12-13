import { describe, expect, it } from "vitest";
import { newHeroStats, newSince, NEW_DAYS } from "../src/DeadlockNewHero";
import { movers } from "../src/DeadlockPatchMovers";

const DAY = 86400;
const NOW = 2_000_000_000;

describe("héroe nuevo", () => {
  const weeks = Array.from({ length: 8 }, (_, i) => NOW - (8 - i) * 7 * DAY);
  it("es nuevo si aparece en las dos últimas semanas de la tendencia", () => {
    expect(newSince(weeks, [null, null, null, null, null, null, null, 1], NOW)).toBe(weeks[7]);
    expect(newSince(weeks, [null, null, null, null, null, null, 1, 1], NOW)).toBe(weeks[6]);
    expect(newSince(weeks, [null, null, null, null, null, 1, 1, 1], NOW)).toBeNull();
    expect(newSince(weeks, [1, 1, 1, 1, 1, 1, 1, 1], NOW)).toBeNull();
    expect(newSince(weeks, undefined, NOW)).toBeNull();
  });

  it("cuenta desde el primer día con partidas, con % de partidas y puesto", () => {
    const d0 = NOW - 3 * DAY;
    const fila = (hero_id: number, bucket: number, wins: number, matches: number) => ({ hero_id, bucket, wins, matches, matches_per_bucket: 12_000 });
    const rows = [fila(1, d0 - DAY, 400, 1000), fila(1, d0, 600, 1000), fila(2, d0, 0, 0), fila(2, d0 + DAY, 300, 500), fila(1, d0 + DAY, 500, 1000)];
    const s = newHeroStats(rows, 2, NOW)!;
    expect(s.release).toBe(d0 + DAY);
    expect(s.days).toBe(3);
    expect(s.wr).toBe(0.6);
    expect(s.pick).toBe(0.5);
    expect(s.rank).toBe(1);
    expect(s.of).toBe(2);
    expect(NEW_DAYS).toBe(14);
  });
});

describe("quién se movió en vivo", () => {
  it("ordena por cuánto subió o bajó y respeta el mínimo de partidas", () => {
    const antes = [
      { id: 1, wins: 50, matches: 100 },
      { id: 2, wins: 50, matches: 100 },
      { id: 3, wins: 50, matches: 100 },
      { id: 4, wins: 5, matches: 10 },
    ];
    const despues = [
      { id: 1, wins: 60, matches: 100 },
      { id: 2, wins: 40, matches: 100 },
      { id: 3, wins: 55, matches: 100 },
      { id: 4, wins: 10, matches: 10 },
    ];
    const m = movers(antes, despues, (r) => r.id, 50);
    expect(m.up.map((x) => x[0])).toEqual([1, 3]);
    expect(m.down.map((x) => x[0])).toEqual([2]);
  });
});
