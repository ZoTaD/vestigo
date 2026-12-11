import { describe, expect, it } from "vitest";
import { allyRows } from "./DeadlockMyCountersCard";

const p = (account_id: number, hero_id: number, team: string, assigned_lane: number) => ({ account_id, hero_id, team, assigned_lane });

describe("allyRows", () => {
  const ms = [
    { winning_team: "Team0", players: [p(1, 10, "Team0", 1), p(2, 20, "Team0", 1), p(3, 30, "Team0", 4), p(4, 40, "Team1", 1)] },
    { winning_team: "Team1", players: [p(1, 10, "Team0", 4), p(2, 20, "Team0", 1), p(5, 50, "Team1", 4)] },
  ];
  it("cuenta sólo a los compañeros, con la victoria de tu equipo", () => {
    const rows = allyRows(ms, 1, "match");
    expect(rows.find((r) => r.enemy_hero_id === 20)).toMatchObject({ hero_id: 10, wins: 1, matches_played: 2 });
    expect(rows.find((r) => r.enemy_hero_id === 40)).toBeUndefined();
  });
  it("en la línea cuenta sólo al de tu misma línea", () => {
    const rows = allyRows(ms, 1, "lane");
    expect(rows).toEqual([{ hero_id: 10, enemy_hero_id: 20, wins: 1, matches_played: 1 }]);
  });
});
