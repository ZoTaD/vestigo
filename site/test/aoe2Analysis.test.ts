import { describe, expect, it } from "vitest";
import { analizar } from "../src/aoe2/api/analysis";
import type { Accion } from "../src/aoe2/api/replay";

const q = (t: number, id: number, player: number, amount = 1): Accion => ({ t, kind: "queue", id, player, amount });
const r = (t: number, id: number, player: number): Accion => ({ t, kind: "research", id, player });
const b = (t: number, id: number, player: number): Accion => ({ t, kind: "build", id, player });

describe("análisis de una grabación de AoE2", () => {
  it("APM por minuto de juego, último clic de cada edad y unidades con cantidad", () => {
    const acciones = [q(10, 83, 1), q(40, 83, 1, 5), r(500, 101, 1), r(520, 101, 1), r(1100, 102, 1), q(600, 4, 1), q(620, 4, 1), q(30, 83, 2)];
    const a = analizar({ acciones, cuenta: { 1: 1200, 2: 600 }, porMinuto: {}, fin: 1200 });
    expect(a[1].apm).toBe(60);
    expect(a[2].apm).toBe(30);
    expect(a[1].ages).toEqual([520, 1100, null]);
    expect(a[1].units).toEqual([[83, 6], [4, 2]]);
    expect(a[2].ages).toEqual([null, null, null]);
  });
  it("una partida de menos de 2 minutos no da APM", () => {
    expect(analizar({ acciones: [], cuenta: { 1: 50 }, porMinuto: {}, fin: 90 })[1].apm).toBeNull();
  });
  it("ritmo por minuto completo, tecnologías con su último clic (sin edades) y edificios contados", () => {
    const acciones = [r(100, 22, 1), r(130, 22, 1), r(90, 101, 1), r(200, 202, 1), b(5, 70, 1), b(6, 70, 1), b(300, 12, 1)];
    const a = analizar({ acciones, cuenta: { 1: 90 }, porMinuto: { 1: [10, 20, 30, 40, 5] }, fin: 250 });
    // 250 s = 4 minutos completos: el quinto (incompleto) queda afuera.
    expect(a[1].apmMin).toEqual([10, 20, 30, 40]);
    expect(a[1].techs).toEqual([[22, 130], [202, 200]]);
    expect(a[1].buildings).toEqual([[70, 2], [12, 1]]);
    expect(a[1].slot).toBe(1);
  });
});
