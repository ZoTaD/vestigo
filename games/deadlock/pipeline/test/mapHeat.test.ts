import { describe, expect, it } from "vitest";
import { badgeFilter, buildHeat } from "../src/mapHeat";
import { cellOf } from "../src/killMap";

describe("calor de la pestaña Mapa", () => {
  it("la muerte es del equipo que no mata y no se gira", () => {
    const h = buildHeat([
      { position_x: 3000, position_y: -5000, killer_team: 1, kills: 4, deaths: 4 },
      { position_x: 3000, position_y: -5000, killer_team: 0, kills: 1, deaths: 1 },
    ]);
    expect(h.totals).toEqual({ dead0: 4, dead1: 1 });
    const c = cellOf(3000, -5000, false)!;
    // Las dos capas comparten escala: la más caliente es 255, la otra la mitad (raíz de 1/4).
    expect(h.dead0[c]).toBe(255);
    expect(h.dead1[c]).toBe(128);
  });

  it("filtra la sala por los badges de la banda", () => {
    expect(badgeFilter("all")).toBe("");
    expect(badgeFilter("phantom-above")).toBe("&min_average_badge=90&max_average_badge=116");
    expect(badgeFilter("arcanist-below")).toBe("&min_average_badge=0&max_average_badge=46");
  });
});
