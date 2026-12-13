import { describe, expect, it } from "vitest";
import { myWeek, statsOf } from "../src/deadlockMyWeekStats";
import { RANKED_MODE, type HistoryRow } from "../src/deadlockMatch";

const NOW = 2_000_000_000;
const DAY = 86400;
let id = 0;
const row = (daysAgo: number, o: Partial<HistoryRow> = {}): HistoryRow =>
  ({
    matchId: ++id,
    heroId: 1,
    won: true,
    kills: 5,
    deaths: 5,
    assists: 5,
    netWorth: 30000,
    durationS: 1800,
    startTime: NOW - daysAgo * DAY,
    badge: 0,
    lastHits: 0,
    denies: 0,
    mode: RANKED_MODE,
    ...o,
  }) as HistoryRow;

describe("myWeek", () => {
  it("parte en los últimos 7 días y los 7 anteriores", () => {
    const w = myWeek([row(1), row(6.9), row(7.1), row(13), row(15)], NOW);
    expect(w.cur.n).toBe(2);
    expect(w.prev.n).toBe(2);
  });

  it("KDA y almas por minuto sobre los totales", () => {
    const s = statsOf([row(1, { kills: 10, deaths: 0, assists: 2 }), row(1, { kills: 0, deaths: 4, assists: 0 })]);
    expect(s.kda).toBe(3);
    expect(s.spm).toBeCloseTo(1000);
  });

  it("la mejor partida es una ganada con el KDA más alto", () => {
    const w = myWeek([row(1, { won: false, kills: 30, deaths: 0 }), row(2, { kills: 12, deaths: 1 }), row(3, { kills: 6, deaths: 1 })], NOW);
    expect(w.best?.kills).toBe(12);
  });

  it("rango: primera y última clasificatoria con rango de la semana", () => {
    const w = myWeek([row(5, { badge: 81 }), row(3, { badge: 0 }), row(1, { badge: 83 }), row(2, { badge: 90, mode: 1 })], NOW);
    expect(w.rank).toEqual({ from: 81, to: 83 });
  });

  it("la meta apunta a lo que más cayó, y no hay meta con pocas partidas", () => {
    const prev = Array.from({ length: 6 }, () => row(10, { deaths: 4 }));
    const cur = Array.from({ length: 6 }, () => row(2, { deaths: 8 }));
    expect(myWeek([...prev, ...cur], NOW).focus).toBe("deaths");
    expect(myWeek([...prev, ...cur.slice(0, 3)], NOW).focus).toBeNull();
  });
});
