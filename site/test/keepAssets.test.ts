import { describe, expect, it } from "vitest";
import { buildManifest, planKeep, readManifest } from "../scripts/keepAssets.mjs";

/** Qué archivos de publicaciones anteriores siguen publicados (2026-12-26): las cuentas de `scripts/keep-assets.mjs`. */
const now = Date.parse("2026-12-26T12:00:00Z");
const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

describe("qué se conserva de las publicaciones anteriores", () => {
  it("lo que la publicación nueva no trae y se usó hace poco", () => {
    const { keep, dropped } = planKeep({
      current: ["index-NEW.js", "vendor-A.js"],
      previous: { "index-OLD.js": daysAgo(1), "vendor-A.js": daysAgo(1), "data-OLD.js": daysAgo(13) },
      now,
    });
    expect(keep.map((f) => f.name)).toEqual(["index-OLD.js", "data-OLD.js"]);
    expect(dropped).toEqual({ old: 0, noRoom: 0, invalid: 0 });
  });

  it("lo que nadie usa hace más de 14 días se va", () => {
    const { keep, dropped } = planKeep({ current: [], previous: { "a-1.js": daysAgo(15), "b-1.js": daysAgo(14) }, now });
    expect(keep.map((f) => f.name)).toEqual(["b-1.js"]);
    expect(dropped.old).toBe(1);
  });

  it("si no entra todo, se queda lo más reciente", () => {
    const { keep, dropped } = planKeep({
      current: [],
      previous: { "viejo.js": daysAgo(9), "nuevo.js": daysAgo(1), "medio.js": daysAgo(4) },
      now,
      room: 2,
    });
    expect(keep.map((f) => f.name)).toEqual(["nuevo.js", "medio.js"]);
    expect(dropped.noRoom).toBe(1);
    expect(planKeep({ current: [], previous: { "a.js": daysAgo(1) }, now, room: -50 }).keep).toEqual([]);
  });

  it("un nombre que saldría de assets/ o una fecha rota no se bajan", () => {
    const { keep, dropped } = planKeep({
      current: [],
      previous: { "../worker.js": daysAgo(1), "sub/a.js": daysAgo(1), ".oculto": daysAgo(1), "a.js": "ayer", "b.js": 5 as never, "ok-1.css": daysAgo(1) },
      now,
    });
    expect(keep.map((f) => f.name)).toEqual(["ok-1.css"]);
    expect(dropped.invalid).toBe(5);
  });
});

describe("el manifiesto que se publica", () => {
  it("lo de esta publicación lleva la fecha de hoy y lo conservado, la que traía", () => {
    const m = buildManifest({ current: ["b.js", "a.js"], kept: [{ name: "viejo.js", date: daysAgo(3) }], now });
    expect(m).toEqual({ v: 1, files: { "a.js": daysAgo(0), "b.js": daysAgo(0), "viejo.js": daysAgo(3) } });
  });

  it("vuelve a entrar entero en la publicación siguiente", () => {
    const first = buildManifest({ current: ["a-1.js", "fijo.js"], kept: [], now: now - 86_400_000 });
    const { keep } = planKeep({ current: ["a-2.js", "fijo.js"], previous: readManifest(JSON.parse(JSON.stringify(first))), now });
    expect(keep).toEqual([{ name: "a-1.js", date: daysAgo(1) }]);
  });

  it("uno con otra forma se lee como vacío", () => {
    for (const bad of [null, [], "x", { v: 2, files: { "a.js": daysAgo(1) } }, { v: 1, files: ["a.js"] }]) expect(readManifest(bad)).toEqual({});
  });
});
