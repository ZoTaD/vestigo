import type { MatrixRow } from "./deadlockMatch";

/**
 * Puntaje de control de una partida (2026-12-11).
 *
 * La matriz de la partida trae `crowd_control` por tipo (`…_CrowdControl_Stun`,
 * `_Slow`, `_Silence`…), en milisegundos aplicados de un jugador a otro. Un
 * segundo de slow no vale lo que un segundo de stun, así que cada tipo pesa
 * distinto: lo que deja al rival sin hacer nada pesa 1; lo que le saca una
 * parte (silencio, desarme), la mitad o un poco más; el slow, un cuarto.
 *
 * "Absorbido" es lo mismo mirado desde el que lo recibe: el tanque que se come
 * el control de los rivales para que no le caiga a otro.
 */
export const CC_WEIGHT: Record<string, number> = {
  Stun: 1,
  Sleep: 1,
  Knockdown: 1,
  Knockup: 1,
  Fear: 0.8,
  Root: 0.7,
  Immobilize: 0.7,
  Silence: 0.6,
  Pull: 0.6,
  Disarm: 0.5,
  Tether: 0.5,
  Slow: 0.25,
};

export const ccType = (source: string): string => source.replace(/^Citadel_Graph_CrowdControl_/, "");

/** Peso de un tipo; uno desconocido cuenta como un silencio, ni nada ni un stun. */
export const ccWeight = (source: string): number => CC_WEIGHT[ccType(source)] ?? 0.6;

export interface ControlLine {
  slot: number;
  /** Segundos ponderados aplicados a rivales. */
  dealt: number;
  /** Segundos ponderados recibidos de rivales. */
  absorbed: number;
}

/** Control hecho y recibido por jugador, sólo entre rivales. */
export function controlTable(rows: MatrixRow[], teamOf: (slot: number) => number | undefined): ControlLine[] {
  const by = new Map<number, ControlLine>();
  const line = (slot: number) => {
    let l = by.get(slot);
    if (!l) by.set(slot, (l = { slot, dealt: 0, absorbed: 0 }));
    return l;
  };
  for (const r of rows) {
    if (r.stat !== "crowd_control") continue;
    const a = teamOf(r.from);
    const b = teamOf(r.to);
    if (a == null || b == null || a === b) continue;
    const s = (r.value / 1000) * ccWeight(r.source);
    line(r.from).dealt += s;
    line(r.to).absorbed += s;
  }
  return [...by.values()];
}
