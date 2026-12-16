import { describe, it, expect } from "vitest";
import { nextVisit, visitSince } from "../src/lastProfile";
import { bestOf } from "../src/DeadlockSinceLast";
import type { HistoryRow } from "../src/deadlockMatch";

/**
 * "Desde tu última visita" (2026-12-16). Lo que no puede pasar: que la caja
 * desaparezca al recargar (la visita de ahora pisando a la anterior), ni que
 * aparezca la primera vez que se abre un perfil.
 */

const H = 3600;
const p = (seenAt?: number, prevAt?: number) => ({ accountId: 1, name: "x", seenAt, prevAt });

describe("visitSince", () => {
  it("no hay 'desde' la primera vez", () => {
    expect(visitSince(null, 1000)).toBeNull();
    expect(visitSince(p(), 1000)).toBeNull();
  });
  it("pasada la hora, cuenta desde la última visita", () => {
    expect(visitSince(p(10_000, 5_000), 10_000 + 2 * H)).toBe(10_000);
  });
  it("dentro de la visita de ahora, cuenta desde la anterior (una recarga no la borra)", () => {
    expect(visitSince(p(10_000, 5_000), 10_000 + 60)).toBe(5_000);
    expect(visitSince(p(10_000), 10_000 + 60)).toBeNull();
  });
});

describe("nextVisit", () => {
  it("abre una visita nueva pasada la hora", () => {
    expect(nextVisit(p(10_000, 5_000), 20_000)).toEqual({ seenAt: 20_000, prevAt: 10_000 });
    expect(nextVisit(null, 20_000)).toEqual({ seenAt: 20_000, prevAt: undefined });
  });
  it("dentro de la hora deja todo como estaba", () => {
    expect(nextVisit(p(10_000, 5_000), 10_000 + 60)).toEqual({ seenAt: 10_000, prevAt: 5_000 });
  });
  it("recargar no cambia lo que se muestra", () => {
    const ahora = 50_000;
    const antes = p(10_000, 5_000);
    const desde1 = visitSince(antes, ahora);
    const guardado = { ...antes, ...nextVisit(antes, ahora) };
    expect(visitSince(guardado, ahora + 120)).toBe(desde1);
  });
});

describe("bestOf", () => {
  const row = (won: boolean, k: number, d: number, a: number) => ({ matchId: k * 100 + d, won, kills: k, deaths: d, assists: a }) as HistoryRow;
  it("elige la ganada con mejor KDA, aunque una perdida tenga más", () => {
    expect(bestOf([row(false, 20, 0, 10), row(true, 5, 2, 5), row(true, 8, 1, 2)])?.matchId).toBe(801);
  });
  it("sin ganadas, la de mejor KDA", () => {
    expect(bestOf([row(false, 1, 5, 1), row(false, 6, 2, 3)])?.matchId).toBe(602);
  });
});
