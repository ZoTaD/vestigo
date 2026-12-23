import { describe, expect, it } from "vitest";
import broker from "@deadlock/broker-xmas-2026.json";
import { drawbacksOf, textOf, type BrokerItem, type Penalty } from "../src/DeadlockBroker";
import { BROKER_COPY } from "../src/deadlockBrokerCopy";
import { filesFor } from "../src/areaFiles";
import { parseRoute, routePath } from "../src/route";
import { items as itemSlugs } from "../src/deadlockSlugs";
import { metaFor } from "../src/prerender";

const { items, penalties } = broker as unknown as { items: BrokerItem[]; penalties: Penalty[] };

describe("objetos navideños del Broker", () => {
  it("la dirección carga su propio archivo y no la tienda", () => {
    const r = parseRoute("/en/deadlock/items/christmas");
    expect(routePath(r)).toBe("/en/deadlock/items/christmas");
    expect(filesFor(r)).toContain("src/DeadlockBroker.tsx");
    expect(filesFor(parseRoute("/en/deadlock/items"))).not.toContain("src/DeadlockBroker.tsx");
    // Si un objeto de la tienda se llamara así, su ficha quedaría tapada.
    expect(itemSlugs.toId.get("christmas")).toBeUndefined();
    expect(metaFor(r, "en", null).title).toContain("Christmas Items");
    expect(metaFor(r, "es", null).title).toContain("Objetos navideños");
  });

  it("las contras: saca las excluidas y las chances suman 1", () => {
    for (const i of items) {
      const d = drawbacksOf(i, penalties);
      expect(d).toHaveLength(11 - i.excluded.length);
      expect(d.reduce((a, x) => a + x.chance, 0)).toBeCloseTo(1);
      for (const x of d) {
        expect(BROKER_COPY.en.pen[x.key]).toBeTruthy();
        expect(BROKER_COPY.es.pen[x.key]).toBeTruthy();
      }
    }
  });

  it("se busca por nombre en los dos idiomas y por efecto, sin acentos", () => {
    const yule = items.find((i) => i.slug === "yule-log")!;
    expect(textOf(yule, "es")).toContain("yule log");
    expect(textOf(yule, "es")).toContain("tronco navideno");
    expect(textOf(yule, "en")).toContain("fire rate");
  });
});
