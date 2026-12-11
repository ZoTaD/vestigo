import { describe, expect, it } from "vitest";
import { controlTable, ccWeight } from "./deadlockControl";

const row = (source: string, from: number, to: number, value: number) => ({ stat: "crowd_control", source, from, to, value });

describe("controlTable", () => {
  const team = (s: number) => (s <= 6 ? 0 : 1);
  it("pondera por tipo y cuenta sólo entre rivales", () => {
    const t = controlTable(
      [row("Citadel_Graph_CrowdControl_Stun", 1, 7, 2000), row("Citadel_Graph_CrowdControl_Slow", 1, 8, 4000), row("Citadel_Graph_CrowdControl_Stun", 1, 2, 9000)],
      team
    );
    expect(t.find((l) => l.slot === 1)?.dealt).toBe(3);
    expect(t.find((l) => l.slot === 7)?.absorbed).toBe(2);
    expect(t.find((l) => l.slot === 2)).toBeUndefined();
  });
  it("un tipo desconocido pesa como un silencio", () => {
    expect(ccWeight("Citadel_Graph_CrowdControl_Nuevo")).toBe(0.6);
  });
});
