import { describe, expect, it } from "vitest";
import fixture from "./fixtures/recap-zotad-2026.json";
import baselines from "../../games/deadlock/data/recap-2026-baselines.json";
import type { HistoryRow } from "../src/deadlockMatch";
import {
  computeRecap,
  periodWindow,
  pickNamed,
  recapSlides,
  trendOf,
  visibleName,
  STYLE_MIN_Z,
  type Baselines,
  type FinalStats,
  type MatchFinal,
  type RecapInput,
} from "../src/deadlockYearRecapData";

/** Las filas crudas de la API, leídas igual que `fetchHistory`. */
const rows: HistoryRow[] = (fixture.history as Record<string, number | null>[]).map((r) => ({
  matchId: r.match_id!,
  heroId: r.hero_id!,
  won: r.match_result === r.player_team,
  kills: r.player_kills!,
  deaths: r.player_deaths!,
  assists: r.player_assists!,
  netWorth: r.net_worth!,
  durationS: r.match_duration_s!,
  startTime: r.start_time!,
  badge: r.ranked_display_badge ?? 0,
  lastHits: r.last_hits ?? 0,
  denies: r.denies ?? 0,
  mode: r.match_mode!,
  gameMode: r.game_mode!,
  team: r.player_team!,
  brawlScore: r.brawl_score_team0 != null && r.brawl_score_team1 != null ? [r.brawl_score_team0, r.brawl_score_team1] : undefined,
  abandoned: (r.abandoned_time_s ?? 0) > 0,
}));

const finals = new Map<number, MatchFinal>(
  (fixture.finals as [number, number, number[]][]).map(([id, dur, vals]) => [
    id,
    { durationS: dur, f: Object.fromEntries(fixture.finalKeys.map((k, i) => [k, vals[i]])) as FinalStats },
  ])
);

const input: RecapInput = {
  rows,
  finals,
  mates: (fixture.mates as [number, number[]][]).map(([accountId, matches]) => ({ accountId, matches })),
  enemies: (fixture.enemies as [number, number[]][]).map(([accountId, matches]) => ({ accountId, matches })),
  party: new Set(fixture.party as number[]),
  baselines: baselines.heroes as unknown as Baselines,
  badge: 66,
};

// Argentina, UTC−3: los números del prototipo en canvas se calcularon en esa hora.
const ART = -180;

describe("Recap 2026", () => {
  const y = computeRecap(input, "year", ART)!;

  it("cuenta el año de enero a noviembre, partido en modos que suman el total", () => {
    expect(y.total).toBe(350);
    expect(y.normal + y.ranked + y.brawlN).toBe(y.total);
    expect([y.normal, y.ranked, y.brawlN]).toEqual([174, 38, 138]);
    expect(y.wins).toBe(156);
    expect(y.heroes).toHaveLength(42);
    expect(y.months.map((m) => m.month)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(y.bestMonth).toMatchObject({ month: 0, n: 75 });
  });

  it("deja diciembre afuera aunque haya partidas", () => {
    const dic = { ...rows[0], matchId: 1, startTime: Date.UTC(2026, 11, 5) / 1000 };
    expect(computeRecap({ ...input, rows: [...rows, dic] }, "year", ART)!.total).toBe(350);
    const w = periodWindow("year", ART);
    expect(w.to).toBe(Date.UTC(2026, 11, 1, 3) / 1000);
  });

  it("el main, el horario y las rachas", () => {
    expect(y.main).toMatchObject({ heroId: 14, n: 44 });
    expect(y.peakHour).toBe(17);
    expect(y.clock).toBe("afternoon");
    expect(y.winStreak).toBe(8);
    expect(y.busiest).toMatchObject({ y: 2026, m: 0, d: 24, n: 12 });
  });

  it("combate: suma las estadísticas finales de cada partida", () => {
    expect(y.combat!.matches).toBe(350);
    expect(Math.round(y.combat!.heal)).toBe(3003973);
    expect(Math.round(y.combat!.dmg)).toBe(10148014);
    expect(y.combat!.abilityKills).toBe(777);
  });

  it("el estilo sólo nombra un rasgo que sobresale de verdad contra la gente de sus héroes", () => {
    const st = y.style!;
    if (st.key === "allround") {
      expect(st.traits.every((t) => t.z < STYLE_MIN_Z)).toBe(true);
    } else {
      expect(st.traits[0]).toMatchObject({ key: st.key });
      expect(st.traits[0].z).toBeGreaterThanOrEqual(STYLE_MIN_Z);
      expect(st.traits.every((t) => t.z >= STYLE_MIN_Z / 2)).toBe(true);
    }
  });

  it("si con sus héroes todos hacen lo mismo que él, es todoterreno", () => {
    // Desvíos enormes: ninguna partida se aleja de lo normal.
    const plano = Object.fromEntries(
      Object.entries(input.baselines!).map(([h, ks]) => [h, Object.fromEntries(Object.entries(ks).map(([k, [avg]]) => [k, [avg, 1e9] as [number, number]]))])
    );
    expect(computeRecap({ ...input, baselines: plano }, "year", ART)!.style!.key).toBe("allround");
  });

  it("un rasgo muy por encima de lo normal de sus héroes le da nombre (y en muertes, menos es mejor)", () => {
    const con = (k: string, v: [number, number]) =>
      Object.fromEntries(Object.entries(input.baselines!).map(([h, ks]) => [h, { ...ks, [k]: v }]));
    expect(computeRecap({ ...input, baselines: con("denies", [0.1, 0.5]) }, "year", ART)!.style!.key).toBe("denies");
    expect(computeRecap({ ...input, baselines: con("deaths", [30, 2]) }, "year", ART)!.style!.key).toBe("deaths");
  });

  it("ranked: del primer rango al pico, sin contar el modo 4 de antes del reset", () => {
    expect(y.rank).toMatchObject({ n: 38, start: 71, peak: 73 });
  });

  it("amuleto y némesis salen del historial del período", () => {
    expect(y.social.solo).toBe(349);
    expect(y.social.amulets[0]).toMatchObject({ id: 293766037, n: 4, w: 4 });
    expect(y.social.nemeses[0]).toMatchObject({ id: 132915965, n: 3, w: 0 });
  });

  it("la temporada 1 es un recorte del mismo historial", () => {
    const s = computeRecap(input, "s1", ART)!;
    expect(s.total).toBe(103);
    expect([s.normal, s.ranked, s.brawlN]).toEqual([50, 33, 20]);
    expect(s.months.map((m) => m.month)).toEqual([6, 7, 8, 9, 10]);
  });

  it("una némesis sin nombre visible no se muestra, y no se la reemplaza por la segunda", () => {
    expect(visibleName("᲼")).toBe(false);
    expect(visibleName("Porfi")).toBe(true);
    const cands = [
      { id: 1, n: 3, w: 0 },
      { id: 2, n: 3, w: 1 },
    ];
    expect(pickNamed(cands, new Map([[1, { name: "᲼" }], [2, { name: "Clappy" }]]))).toBeNull();
    expect(pickNamed(cands, new Map([[1, { name: " Porfi " }]]))).toMatchObject({ id: 1, name: "Porfi" });
    expect(pickNamed(cands, new Map([[1, { name: " " }]]))).toBeNull();
  });

  it("las pantallas dependen de cada jugador", () => {
    expect(recapSlides(y, { amulet: {}, nemesis: null })).toContain("social");
    expect(recapSlides(y, { amulet: null, nemesis: null })).not.toContain("social");
    const sinRanked = computeRecap({ ...input, rows: rows.filter((r) => r.mode !== 4) }, "year", ART)!;
    expect(recapSlides(sinRanked, { amulet: null, nemesis: null })).not.toContain("ranked");
    expect(computeRecap({ ...input, rows: [] }, "year", ART)).toBeNull();
  });

  // Situaciones distintas a la de ZoTaD: armadas tocando su propio historial.
  describe("casos de cada jugador", () => {
    // En orden de fecha: el historial de la API viene de la más nueva a la más vieja.
    const rkRows = rows.filter((r) => r.mode === 4 && r.badge > 0).sort((a, b) => a.startTime - b.startTime);
    const conBadges = (bs: number[]) =>
      rows.map((r) => {
        const i = rkRows.indexOf(r);
        return i < 0 ? r : { ...r, badge: bs[Math.min(i, bs.length - 1)] };
      });

    it("subir, bajar, quedar igual o no tener rango todavía", () => {
      expect(trendOf([])).toBe("none");
      expect(trendOf([41, 55, 63])).toBe("up");
      expect(trendOf([63, 71, 52])).toBe("down");
      expect(trendOf([55, 72, 55])).toBe("flat");
    });

    it("si bajó, el título es de bajada aunque el pico haya sido más alto que el arranque", () => {
      const baja = computeRecap({ ...input, rows: conBadges([63, 75, 71, 52]) }, "year", ART)!;
      expect(baja.rank).toMatchObject({ trend: "down", start: 63, peak: 75, last: 52 });
    });

    it("ranked sin ningún rango (calibrando) igual tiene su pantalla, sin medallas", () => {
      const cal = computeRecap({ ...input, rows: rows.map((r) => ({ ...r, badge: 0 })) }, "year", ART)!;
      expect(cal.rank).toMatchObject({ trend: "none", start: 0, peak: 0, last: 0 });
      expect(cal.rank!.n).toBeGreaterThan(0);
      expect(recapSlides(cal, { amulet: null, nemesis: null })).toContain("ranked");
    });

    it("con una sola partida no se rompe: sólo las pantallas que tienen sentido", () => {
      const una = computeRecap({ ...input, rows: rows.slice(0, 1) }, "year", ART)!;
      expect(una.total).toBe(1);
      const sl = recapSlides(una, { amulet: null, nemesis: null });
      expect(sl).not.toContain("months");
      expect(sl).not.toContain("clock");
      expect(sl).not.toContain("gem");
      expect(sl[0]).toBe("intro");
      expect(sl[sl.length - 1]).toBe("bye");
    });

    it("sin estadísticas finales (la API no las dio) se saltean aguante y daño", () => {
      const sin = computeRecap({ ...input, finals: new Map() }, "year", ART)!;
      expect(sin.combat).toBeNull();
      const sl = recapSlides(sin, { amulet: null, nemesis: null });
      expect(sl).not.toContain("survive");
      expect(sl).not.toContain("damage");
    });

    it("sólo Street Brawl: sin ranked ni récords de ranked", () => {
      const br = computeRecap({ ...input, rows: rows.filter((r) => r.gameMode === 4 || r.mode !== 4 && r.mode !== 1) }, "year", ART);
      if (br) {
        expect(br.rank).toBeNull();
        expect(br.records.ranked).toBeNull();
      }
    });
  });
});
