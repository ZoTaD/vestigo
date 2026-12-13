import { describe, expect, it } from "vitest";
import { MIN_PAIR, MIN_PARTNER, marginalize } from "./laneMatchups";

const fila = (hero_ids: number[], enemy_hero_ids: number[], matches_played: number, wins: number, nw: number, kd = { k: 0, d: 0 }) => ({
  hero_ids,
  enemy_hero_ids,
  matches_played,
  wins,
  net_worth_diff: nw,
  sample_matches: matches_played,
  stats: { kills: { value: 0, diff: kd.k }, deaths: { value: 0, diff: kd.d } },
});

describe("marginalize", () => {
  it("suma las filas dúo contra dúo en cada rival y pesa las almas por partidas", () => {
    const out = marginalize(1, [
      fila([1, 2], [10, 11], 60, 30, 100, { k: 1, d: 0 }),
      fila([1, 3], [10, 12], 40, 30, 600, { k: 0, d: 1 }),
    ]);
    const vs10 = out.find((m) => m[0] === 10)!;
    expect(vs10[1]).toBe(100);
    expect(vs10[2]).toBe(60);
    expect(vs10[3]).toBe(300); // (100·60 + 600·40) / 100
    expect(vs10[4]).toBe(0.6);
    expect(vs10[5]).toBe(0.4);
  });

  it("descarta cruces con menos de MIN_PAIR partidas y compañeros con menos de MIN_PARTNER", () => {
    const out = marginalize(1, [fila([1, 2], [10, 11], MIN_PAIR - 1, 40, 0), fila([1, 2], [20, 21], MIN_PAIR, 40, 0), fila([1, 3], [20, 22], MIN_PARTNER - 1, 10, 0)]);
    expect(out.find((m) => m[0] === 10)).toBeUndefined();
    const vs20 = out.find((m) => m[0] === 20)!;
    expect(vs20[6].map((p) => p[0])).toEqual([2]);
  });

  it("ignora filas que no son del héroe y no se cuenta a sí mismo como rival", () => {
    const out = marginalize(1, [fila([5, 6], [1, 7], 200, 100, 0), fila([1, 2], [1, 8], 200, 100, 0)]);
    expect(out.map((m) => m[0]).sort()).toEqual([8]);
  });

  it("guarda los cuatro mejores y los tres peores compañeros", () => {
    const filas = Array.from({ length: 10 }, (_, i) => fila([1, 100 + i], [10, 11], 50, 10 + i * 3, 0));
    const vs10 = marginalize(1, filas).find((m) => m[0] === 10)!;
    expect(vs10[6].map((p) => p[0])).toEqual([109, 108, 107, 106, 102, 101, 100]);
  });
});
