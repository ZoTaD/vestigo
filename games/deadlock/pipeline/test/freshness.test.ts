import { describe, it, expect } from "vitest";
import { stale } from "../src/freshness";

describe("la alarma de datos congelados", () => {
  const ahora = Date.parse("2026-12-25T07:00:00Z");
  const limites = { "builds.json": 48, "mastery.json": 72 };

  it("avisa de lo que pasó su plazo y calla lo demás", () => {
    const fechas: Record<string, string> = { "builds.json": "2026-12-20T05:55:13Z", "mastery.json": "2026-12-22T08:00:00Z" };
    expect(stale((f) => fechas[f], ahora, limites)).toEqual([{ file: "builds.json", hours: 121 }]);
  });

  it("un archivo que falta o no trae fecha también es un aviso", () => {
    expect(stale(() => undefined, ahora, { "builds.json": 48 })).toEqual([{ file: "builds.json", hours: null }]);
  });
});
