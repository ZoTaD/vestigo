import { describe, expect, it } from "vitest";
import { damageCurve, itemImpact, SPIRIT_K } from "./deadlockItemImpact";

const pareja = [
  { time_stamp_s: 600, player_damage: 5000 },
  { time_stamp_s: 1200, player_damage: 10000 },
];

describe("damageCurve", () => {
  it("interpola el daño acumulado", () => {
    const f = damageCurve(pareja, 1200);
    expect(f(0)).toBe(0);
    expect(f(300)).toBeCloseTo(0.25);
    expect(f(900)).toBeCloseTo(0.75);
    expect(f(5000)).toBe(1);
  });
  it("sin muestras reparte parejo", () => {
    expect(damageCurve([], 1000)(250)).toBeCloseTo(0.25);
  });
});

describe("itemImpact", () => {
  const base = { samples: pareja, durationS: 1200, direct: new Map<number, number>() };

  it("un objeto de arma toma su parte de las balas desde que se compró", () => {
    // Comprado a los 600 s: le toca la mitad del daño, con un solo objeto de 20 %.
    const r = itemImpact({ ...base, gun: 12000, ability: 0, purchases: [{ itemId: 1, buyS: 600, soldS: 0 }] }, () => ({ weapon: 20 }));
    expect(r[0].bonus).toBeCloseTo((6000 * 20) / 120);
    expect(r[0].via).toBe("weapon");
  });

  it("dos objetos de arma se reparten el bonus según su %", () => {
    const mods = (id: number) => (id === 1 ? { weapon: 10 } : { weapon: 30 });
    const r = itemImpact(
      { ...base, gun: 14000, ability: 0, purchases: [{ itemId: 1, buyS: 0, soldS: 0 }, { itemId: 2, buyS: 0, soldS: 0 }] },
      mods
    );
    const de = (id: number) => r.find((x) => x.itemId === id)!.bonus;
    expect(de(1)).toBeCloseTo((14000 * 10) / 140);
    expect(de(2)).toBeCloseTo((14000 * 30) / 140);
  });

  it("deja de contar cuando se vende", () => {
    const r = itemImpact({ ...base, gun: 10000, ability: 0, purchases: [{ itemId: 1, buyS: 0, soldS: 600 }] }, () => ({ weapon: 25 }));
    expect(r[0].bonus).toBeCloseTo((5000 * 25) / 125);
  });

  it("el espíritu sale del daño de habilidades", () => {
    const r = itemImpact({ ...base, gun: 0, ability: 10000, purchases: [{ itemId: 1, buyS: 0, soldS: 0 }] }, () => ({ spirit: 20 }));
    expect(r[0].bonus).toBeCloseTo((10000 * SPIRIT_K * 20) / (1 + SPIRIT_K * 20));
    expect(r[0].via).toBe("spirit");
  });

  it("Berserker usa la media carga supuesta", () => {
    const r = itemImpact({ ...base, gun: 10000, ability: 0, purchases: [{ itemId: 1414319208, buyS: 0, soldS: 0 }] }, () => undefined);
    expect(r[0].bonus).toBeCloseTo((10000 * 35) / 135);
    expect(r[0].assumed).toBe(true);
  });

  it("suma lo directo y descarta lo que no aportó nada", () => {
    const r = itemImpact(
      {
        ...base,
        gun: 0,
        ability: 0,
        direct: new Map([[7, 900]]),
        purchases: [{ itemId: 7, buyS: 0, soldS: 0 }, { itemId: 8, buyS: 0, soldS: 0 }],
      },
      () => ({})
    );
    expect(r).toEqual([{ itemId: 7, direct: 900, bonus: 0, via: null, assumed: false, total: 900 }]);
  });
});
