import { describe, expect, it } from "vitest";
import { MIN_PURCHASES, MIN_TIME_PURCHASES, heroItems, heroTime, type WpaRow } from "../src/itemWpa";

const fila = (item_id: number, bucket: number, wpa: number, purchases: number, grade: WpaRow["grade"] = "unclear"): WpaRow => ({
  item_id,
  bucket,
  wpa,
  wpa_low: wpa - 1,
  wpa_high: wpa + 1,
  grade,
  purchases,
});

describe("aporte por objeto", () => {
  it("se queda con las filas del héroe con muestra, de la que más suma a la que más resta", () => {
    const rows = [fila(1, 6, -2, MIN_PURCHASES, "clearly_worse"), fila(2, 6, 3.14, 5000, "clearly_better"), fila(3, 6, 9, MIN_PURCHASES - 1), fila(4, 7, 5, 9000)];
    expect(heroItems(rows, 6)).toEqual([
      [2, 31, 21, 41, 4, 5000],
      [1, -20, -30, -10, 0, MIN_PURCHASES],
    ]);
  });

  it("por minuto: sólo objetos mostrados, tramos con muestra y al menos dos", () => {
    const rows = [fila(1, 20, 1, 900), fila(1, 0, 2, 900), fila(2, 10, 1, 900), fila(1, 30, 1, MIN_TIME_PURCHASES - 1), fila(9, 10, 1, 900), fila(9, 20, 1, 900)];
    const t = heroTime(rows, new Set([1, 2]));
    expect(Object.keys(t)).toEqual(["1"]);
    expect(t["1"].map((r) => r[0])).toEqual([0, 20]);
  });
});
