import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildBroker, conSigno, slugDe, type BrokerData, type RawBroker } from "../src/broker";

const data = JSON.parse(readFileSync("../data/broker-xmas-2026.json", "utf8")) as BrokerData;
const catalogo = JSON.parse(readFileSync("../data/catalog.json", "utf8")) as { icons: Record<string, string>; items: Record<string, { name: { en: string } }> };

const crudo = (extra = {}): RawBroker["items"][number] => {
  const i = {
    id: 1, name: "Old Man's Gift", class_name: "x", image: "a/b/gift.png", item_slot_type: "spirit" as const, is_active_item: true,
    properties: {
      AbilityCooldown: { value: "20", label: "Cooldown", postfix: "s", css_class: "cooldown", icon: "c" },
      Corte: { value: "60", label: "Ultimate Cooldown Cut", postfix: "%", prefix: "-", css_class: "cooldown", icon: "c" },
      Fuego: { value: "25", label: "Fire Rate", postfix: "%", prefix: "{s:sign}" },
      Nada: { value: "0", label: "Nothing" },
    },
    tooltip_sections: [{ section_type: "active", section_attributes: [{ loc_string: "One.<br><br>Two.", properties: ["AbilityCooldown", "Corte", "Fuego", "Nada"] }] }],
  };
  return { en: i, es: i, tier: 2, excluded: [], noBrawl: false, onePerTeam: false, trailingOnly: false, weight: 1, disabledHeroes: ["hero_necro"], brawl: { AbilityCooldown: "40" }, ...extra };
};

describe("objetos del Broker", () => {
  it("arma la ficha: párrafos, signos y sólo la recarga propia en la pastilla", () => {
    const [i] = buildBroker({ items: [crudo()], penalties: [] }).items;
    const b = i.detail.en.sections[0].blocks[0];
    expect(b.text.map((s) => s.t).join("")).toBe("One.\n\nTwo.");
    expect(b.cooldown?.value).toBe("20");
    expect(b.stats.map((s) => s.value)).toEqual(["−60", "+25"]);
    expect(i).toMatchObject({ slug: "old-mans-gift", img: "/deadlock/game/broker-xmas-2026/gift.webp", disabledHeroes: [76] });
    expect(i.brawl).toEqual([{ en: "Cooldown", es: "Cooldown", from: "20s", to: "40s" }]);
  });

  it("un héroe que no conocemos frena la corrida", () => {
    expect(() => buildBroker({ items: [crudo({ disabledHeroes: ["hero_x"] })], penalties: [] })).toThrow();
  });

  it("la lentitud queda sin signo, que lo pone la página", () => {
    expect(conSigno({ value: "25", prefix: "-", css_class: "slow" })).toBe("25");
    expect(slugDe("Scrooge's Ledger")).toBe("scrooges-ledger");
  });

  it("lo publicado: 67 objetos, completos y fuera del catálogo de la tienda", () => {
    expect(data.items).toHaveLength(67);
    expect([1, 2, 3, 4].map((t) => data.items.filter((i) => i.tier === t).length)).toEqual([14, 16, 19, 18]);
    const claves = new Set(data.penalties.map((p) => p.key));
    const tienda = new Set(Object.values(catalogo.items).map((i) => i.name.en));
    for (const i of data.items) {
      expect(tienda.has(i.name.en), i.name.en).toBe(false);
      for (const e of i.excluded) expect(claves.has(e)).toBe(true);
      for (const l of ["en", "es"] as const) {
        const bloques = i.detail[l].sections.flatMap((s) => s.blocks);
        expect(bloques.some((b) => b.text.length), i.name[l]).toBe(true);
        for (const s of bloques.flatMap((b) => [...b.text, ...b.stats, ...b.boxed])) {
          if (s.icon) expect(catalogo.icons[s.icon], `${i.name.en}: ${s.icon}`).toBeTruthy();
        }
        expect(JSON.stringify(i.detail[l])).not.toMatch(/[{}]s:|undefined|null|¶/);
      }
    }
  });
});
