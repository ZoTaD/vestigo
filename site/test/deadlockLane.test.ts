import { describe, expect, it } from "vitest";
import { heroes as heroSlugs } from "../src/deadlockSlugs";
import { laneDetail, laneRouteOf, matchupsOf, type LaneFile } from "../src/deadlockLaneData";
import { parseRoute, routePath } from "../src/route";

const id = (slug: string) => Number(heroSlugs.toId.get(slug));

describe("cruces de línea: direcciones", () => {
  it("parte por -vs- aunque el slug tenga guiones", () => {
    const d = laneDetail(id("lady-geist"), id("infernus"));
    expect(d).toBe("lane/lady-geist-vs-infernus");
    expect(laneRouteOf(d)).toEqual({ x: id("lady-geist"), y: id("infernus") });
    expect(laneRouteOf("lane/infernus")).toEqual({ x: id("infernus"), y: null });
    expect(laneRouteOf("lane")).toEqual({ x: null, y: null });
    expect(laneRouteOf("records")).toBeNull();
  });

  it("la ruta va y vuelve", () => {
    const r = parseRoute("/es/deadlock/heroes/lane/lady-geist-vs-infernus");
    expect(r.detail).toBe("lane/lady-geist-vs-infernus");
    expect(routePath(r)).toBe("/es/deadlock/heroes/lane/lady-geist-vs-infernus");
  });
});

describe("cruces de línea: sumar rangos", () => {
  it("suma partidas y promedia almas pesadas por partidas", () => {
    const f: LaneFile = {
      generatedAt: "",
      hero: 1,
      sampleS: 900,
      bands: {
        "phantom-above": { from: "2026-12-01", to: "2026-12-10", vs: [[2, 100, 60, 400, 1, 0, [[3, 50, 30, 200]]]] },
        "archon-oracle": { from: "2026-11-30", to: "2026-12-12", vs: [[2, 300, 150, 0, 0, 1, [[3, 50, 20, 0]]]] },
      },
    };
    const [m] = matchupsOf(f, ["phantom-above", "archon-oracle"]);
    expect(m).toMatchObject({ enemy: 2, n: 400, w: 210, souls: 100, kills: 0.25, deaths: 0.75 });
    expect(m.partners).toEqual([{ id: 3, n: 100, w: 50, souls: 100 }]);
  });
});
