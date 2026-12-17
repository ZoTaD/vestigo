import type { MatrixRow } from "./deadlockMatch";
import sourcesJson from "@deadlock/damage-sources.json";

/**
 * Las fuentes de la matriz de daño, resueltas a lo que son (2026-12-09).
 *
 * `a` habilidad (héroe, nombre en/es, imagen, definitiva), `g` arma, `h` arma a
 * la cabeza, `m` cuerpo a cuerpo, `i` objeto. Lo usan la pestaña Daño de la
 * partida y "Tus objetos y habilidades" del perfil.
 */
export type Source =
  | ["a", number, string, string, string, 0 | 1]
  | ["g", number]
  | ["h", number]
  | ["m", number]
  | ["i", number];
const SOURCES = sourcesJson as unknown as Record<string, Source>;

/** La fuente conocida: la misma, o la que queda al ir sacando `_algo` del final (`_dot`, `_crit`). */
export function resolve(source: string): Source | undefined {
  if (SOURCES[source]) return SOURCES[source];
  const partes = source.split("_");
  for (let i = partes.length - 1; i > 1; i--) {
    const s = SOURCES[partes.slice(0, i).join("_")];
    if (s) return s[0] === "g" && source.endsWith("_crit") ? ["h", s[1]] : s;
  }
  return undefined;
}

/** El daño a héroes rivales de un jugador, separado como lo necesita `itemImpact`. */
export interface PlayerDamage {
  total: number;
  /** Arma y arma a la cabeza. */
  gun: number;
  ability: number;
  /** Lo que el juego anota a nombre de cada objeto, por id. */
  direct: Map<number, number>;
  /** Cada habilidad por su fuente ya resuelta (`a`), con su total. */
  abilities: Map<string, { s: Extract<Source, ["a", ...unknown[]]>; v: number }>;
}

export function playerDamage(rows: MatrixRow[], slot: number, rival: (a: number, b: number) => boolean): PlayerDamage {
  const out: PlayerDamage = { total: 0, gun: 0, ability: 0, direct: new Map(), abilities: new Map() };
  for (const r of rows) {
    if (r.from !== slot || r.stat !== "damage" || !rival(r.from, r.to)) continue;
    out.total += r.value;
    const s = resolve(r.source);
    if (!s) continue;
    if (s[0] === "g" || s[0] === "h") out.gun += r.value;
    else if (s[0] === "i") out.direct.set(s[1], (out.direct.get(s[1]) ?? 0) + r.value);
    else if (s[0] === "a") {
      out.ability += r.value;
      // Se agrupa por nombre: el `_dot` de una habilidad va con ella.
      const k = `${s[1]}|${s[2]}`;
      const e = out.abilities.get(k);
      if (e) e.v += r.value;
      else out.abilities.set(k, { s, v: r.value });
    }
  }
  return out;
}
