/**
 * Qué aportó cada objeto al daño de un jugador (2026-12-17).
 *
 * La matriz de daño de la partida trae como fuente propia sólo lo que el
 * objeto pega solo (Crackshot, Headhunter, Spirit Burn…). Los objetos de
 * estadística —más daño de arma, más poder espiritual— **no aparecen**: su
 * parte queda adentro de las balas y de las habilidades. Medido el 17/12 en 40
 * partidas: 37 jugadores compraron Berserker y ninguno lo tiene como fuente.
 *
 * Para esos se estima la parte que les toca:
 *
 * - **Arma.** El daño de balas es base × (1 + W/100), con W la suma del daño de
 *   arma de los objetos que tenía. Lo que aporta un objeto de w % es
 *   daño × w / (100 + W): sale de las balas que pegó *mientras lo tenía*.
 * - **Espíritu.** El daño de una habilidad es base × (1 + k·S), con S el poder
 *   espiritual y k cuánto escala. k = 0,013 es la mediana de daño/escalado de
 *   los kits de 35 héroes (17/12): cada punto suma ~1,3 % del daño base. Un
 *   objeto de s puntos aporta daño × k·s / (1 + k·S).
 *
 * El daño no trae tiempo por fuente, así que se reparte en el tiempo con la
 * curva de `player_damage` del jugador (las muestras de `stats`).
 *
 * **No cuenta** las mejoras por nivel (boons), que también dan daño de arma y
 * espíritu: con ellas el aporte de cada objeto sería un poco menor. Por eso lo
 * estimado se muestra como estimado.
 */

/** Cuánto escala con el espíritu el daño de una habilidad, por punto. */
export const SPIRIT_K = 0.013;

/** Lo que un objeto le suma al daño del héroe. */
export interface DamageMods {
  /** % de daño de arma. */
  weapon?: number;
  /** Puntos de poder espiritual. */
  spirit?: number;
}

/**
 * Objetos cuyo bonus depende de algo que la partida no registra, con lo que se
 * supone. Berserker da 7 % de daño de arma por carga hasta 10; se toma media
 * carga, que es lo que junta en una pelea que dura.
 */
export const CONDITIONAL: Record<number, DamageMods> = {
  1414319208: { weapon: 35 },
};

export interface ImpactInput {
  purchases: { itemId: number; buyS: number; soldS: number }[];
  /** Las muestras de `stats`: `time_stamp_s` y `player_damage` acumulado. */
  samples: Record<string, number>[];
  durationS: number;
  /** Daño a héroes rivales con el arma (balas y a la cabeza). */
  gun: number;
  /** Daño a héroes rivales con habilidades. */
  ability: number;
  /** Daño a héroes rivales que el juego anota a nombre de cada objeto. */
  direct: Map<number, number>;
}

export interface ItemImpact {
  itemId: number;
  /** Lo que el juego anota a su nombre. */
  direct: number;
  /** Lo estimado por su daño de arma o su espíritu. */
  bonus: number;
  /** De dónde sale el estimado. */
  via: "weapon" | "spirit" | "both" | null;
  /** Si el estimado se apoya en una suposición (`CONDITIONAL`). */
  assumed: boolean;
  total: number;
}

/** Fracción del daño del jugador hecho hasta el segundo `t`, de 0 a 1. */
export function damageCurve(samples: Record<string, number>[], durationS: number): (t: number) => number {
  const pts = samples
    .map((s) => ({ t: Number(s.time_stamp_s ?? 0), d: Number(s.player_damage ?? 0) }))
    .filter((p) => p.t > 0)
    .sort((a, b) => a.t - b.t);
  const end = pts.length ? pts[pts.length - 1].d : 0;
  // Sin curva, el daño se reparte parejo en la partida.
  if (end <= 0) return (t) => Math.min(1, Math.max(0, t / Math.max(1, durationS)));
  const xs = [{ t: 0, d: 0 }, ...pts];
  return (t) => {
    if (t <= 0) return 0;
    for (let i = 1; i < xs.length; i++) {
      if (t <= xs[i].t) {
        const a = xs[i - 1];
        const b = xs[i];
        const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
        return (a.d + (b.d - a.d) * f) / end;
      }
    }
    return 1;
  };
}

/**
 * El aporte de cada objeto que compró el jugador, de mayor a menor. Quedan
 * afuera los que no aportaron daño ni directo ni estimado.
 */
export function itemImpact(input: ImpactInput, modsOf: (itemId: number) => DamageMods | undefined): ItemImpact[] {
  const curve = damageCurve(input.samples, input.durationS);
  const fin = Math.max(input.durationS, 1);

  // Cada compra con su tramo [desde, hasta) y lo que da.
  const tramos = input.purchases
    .map((p) => {
      const m = CONDITIONAL[p.itemId] ?? modsOf(p.itemId) ?? {};
      return { itemId: p.itemId, from: p.buyS, to: p.soldS > 0 ? p.soldS : fin, w: m.weapon ?? 0, s: m.spirit ?? 0 };
    })
    .filter((x) => x.to > x.from);

  const cortes = [...new Set([0, fin, ...tramos.flatMap((x) => [x.from, x.to])])]
    .filter((t) => t >= 0 && t <= fin)
    .sort((a, b) => a - b);

  const bonus = new Map<number, { w: number; s: number }>();
  for (let i = 1; i < cortes.length; i++) {
    const a = cortes[i - 1];
    const b = cortes[i];
    const parte = curve(b) - curve(a);
    if (parte <= 0) continue;
    const activos = tramos.filter((x) => x.from <= a && x.to >= b);
    const W = activos.reduce((acc, x) => acc + x.w, 0);
    const S = activos.reduce((acc, x) => acc + x.s, 0);
    for (const x of activos) {
      if (!x.w && !x.s) continue;
      const e = bonus.get(x.itemId) ?? { w: 0, s: 0 };
      if (x.w) e.w += (input.gun * parte * x.w) / (100 + W);
      if (x.s) e.s += (input.ability * parte * SPIRIT_K * x.s) / (1 + SPIRIT_K * S);
      bonus.set(x.itemId, e);
    }
  }

  const ids = new Set([...bonus.keys(), ...input.direct.keys()]);
  return [...ids]
    .map((itemId) => {
      const b = bonus.get(itemId) ?? { w: 0, s: 0 };
      const direct = input.direct.get(itemId) ?? 0;
      const est = b.w + b.s;
      const via: ItemImpact["via"] = b.w > 0 && b.s > 0 ? "both" : b.w > 0 ? "weapon" : b.s > 0 ? "spirit" : null;
      return { itemId, direct, bonus: est, via, assumed: itemId in CONDITIONAL, total: direct + est };
    })
    .filter((x) => x.total >= 1)
    .sort((a, b) => b.total - a.total);
}
