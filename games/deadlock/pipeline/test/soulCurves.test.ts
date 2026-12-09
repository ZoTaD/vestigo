import { describe, expect, it } from "vitest";
import { MIN_SAMPLES, combine, heroCurves, type CurvePoint } from "../src/soulCurves";

const punto = (bucket: number, game_time: number, samples: number, nw: number, std: number): CurvePoint => ({
  bucket,
  game_time,
  samples,
  net_worth_avg: nw,
  net_worth_std: std,
  gold_lane_creep_avg: 100,
  gold_lane_creep_orbs_avg: 50,
  gold_neutral_creep_avg: 10,
  gold_neutral_creep_orbs_avg: 0,
  gold_player_avg: 20,
  gold_player_orbs_avg: 5,
});

describe("curvas de almas", () => {
  it("junta badges con la fórmula de la API", () => {
    // Dos grupos iguales en tamaño, 1000 ± 0 y 3000 ± 0: promedio 2000, desvío 1000.
    const [r] = combine([punto(91, 180, 500, 1000, 0), punto(101, 180, 500, 3000, 0)]);
    expect(r).toEqual([180, 1000, 2000, 1000, 150, 10, 25]);
  });

  it("saca los puntos flacos y deja el badge 0 sólo en todos", () => {
    const pts = [
      punto(0, 180, 5000, 1000, 100),
      ...[180, 360, 540, 720, 900, 1200].map((t) => punto(95, t, MIN_SAMPLES, t * 10, 100)),
      punto(95, 1500, MIN_SAMPLES - 1, 9, 9),
    ];
    const b = heroCurves(pts);
    expect(b["phantom-above"]?.map((r) => r[0])).toEqual([180, 360, 540, 720, 900, 1200]);
    expect(b["phantom-above"]?.[0][1]).toBe(MIN_SAMPLES);
    expect(b.all?.[0][1]).toBe(5000 + MIN_SAMPLES);
    expect(b["archon-oracle"]).toBeUndefined();
  });
});
