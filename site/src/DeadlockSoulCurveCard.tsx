import { useEffect, useState } from "react";
import type { Lang } from "./i18n";
import { text } from "./localized";
import { useCopy } from "./deadlockCopy";
import { heroName } from "./deadlockReportData";
import { bandRangeOf } from "./deadlockVsBand";
import type { BandId } from "./deadlockData";
import { fetchRank, type MatchPlayer, type ParsedMatch } from "./deadlockMatch";
import "./styles/deadlock-soulcurve.css";

/**
 * "Tus almas contra lo normal" (2026-12-09), en el informe de la partida: la
 * curva de almas del jugador contra la de su héroe en salas de su rango, con la
 * franja de lo normal (promedio ± un desvío, donde cae ~2 de cada 3 partidas),
 * y de dónde salieron las almas (tropas, jungla, héroes) a mitad de partida.
 *
 * Las curvas salen de `soulCurves.ts` en el pipeline (~4 KB por héroe, se bajan
 * solas). Las muestras de la partida y las de la curva caen en los mismos
 * segundos (cada 3 minutos hasta el 15, cada 5 después); el último punto de la
 * partida (el final) se compara contra la curva interpolada.
 */

/** `[segundo, muestras, almas promedio, desvío, tropas, jungla, héroes]`. */
type CurveRow = [number, number, number, number, number, number, number];
interface SoulCurvesFile {
  bands: Partial<Record<BandId | "all", CurveRow[]>>;
}

const FILES = import.meta.glob<{ default: SoulCurvesFile }>("../../games/deadlock/data/soul-curves/*.json");

function useSoulCurves(heroId: number): SoulCurvesFile | null {
  const [file, setFile] = useState<SoulCurvesFile | null>(null);
  useEffect(() => {
    setFile(null);
    const load = FILES[`../../games/deadlock/data/soul-curves/${heroId}.json`];
    if (!load) return;
    let vivo = true;
    load().then(
      (m) => vivo && setFile(m.default),
      () => undefined
    );
    return () => {
      vivo = false;
    };
  }, [heroId]);
  return file;
}

/** La curva en un segundo cualquiera, en línea recta entre sus puntos. `null` fuera de ella. */
export function refAt(rows: CurveRow[], t: number): { avg: number; std: number } | null {
  if (!rows.length || t < rows[0][0] || t > rows[rows.length - 1][0]) return null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r[0] === t) return { avg: r[2], std: r[3] };
    if (r[0] > t) {
      const p = rows[i - 1];
      const k = (t - p[0]) / (r[0] - p[0]);
      return { avg: p[2] + (r[2] - p[2]) * k, std: p[3] + (r[3] - p[3]) * k };
    }
  }
  return null;
}

/** Qué parte de los jugadores quedó debajo, con la curva normal. */
export function shareBelow(z: number): number {
  // Aproximación de Abramowitz y Stegun de la función de error: sobra para un porcentaje entero.
  const s = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return 0.5 * (1 + s * erf);
}

const COPY = {
  en: {
    title: "Your souls against the usual",
    lead: (hero: string, band: string) =>
      `How far ahead or behind you were against ${hero} players in ${band}, minute by minute. Above the line is more souls than usual.`,
    range: "Where 2 out of 3 matches fall",
    allRanks: "every rank",
    lobbies: (band: string) => `${band} lobbies`,
    you: "You",
    usual: "Usual",
    at: (m: number) => `At minute ${m}`,
    atEnd: (m: number) => `At the end (minute ${m})`,
    above: (n: string) => `${n} souls above the usual`,
    below: (n: string) => `${n} souls below the usual`,
    even: "right on the usual",
    better: (p: number) => `more souls than ${p}% of players`,
    turned: (m: number, up: boolean) => (up ? `From minute ${m} on you got ahead of the usual.` : `From minute ${m} on you fell behind the usual.`),
    sources: (m: number) => `Where your souls came from, at minute ${m}`,
    lane: "Lane troopers",
    jungle: "Jungle",
    heroes: "Heroes",
    vs: (n: string) => `usual ${n}`,
  },
  es: {
    title: "Tus almas contra lo normal",
    lead: (hero: string, band: string) =>
      `Cuánto ibas arriba o abajo de los jugadores de ${hero} en ${band}, minuto a minuto. Arriba de la línea es tener más almas que lo normal.`,
    range: "Donde caen 2 de cada 3 partidas",
    allRanks: "todos los rangos",
    lobbies: (band: string) => `salas ${band}`,
    you: "Vos",
    usual: "Lo normal",
    at: (m: number) => `A los ${m} minutos`,
    atEnd: (m: number) => `Al final (minuto ${m})`,
    above: (n: string) => `${n} almas arriba de lo normal`,
    below: (n: string) => `${n} almas abajo de lo normal`,
    even: "justo en lo normal",
    better: (p: number) => `más almas que el ${p} % de los jugadores`,
    turned: (m: number, up: boolean) => (up ? `Desde el minuto ${m} pasaste arriba de lo normal.` : `Desde el minuto ${m} quedaste abajo de lo normal.`),
    sources: (m: number) => `De dónde salieron tus almas, al minuto ${m}`,
    lane: "Tropas de la línea",
    jungle: "Jungla",
    heroes: "Héroes",
    vs: (n: string) => `normal ${n}`,
  },
};

/** El punto del final de la línea: el minuto 9, donde se cierra la fase de líneas. */
const LANE_END = 540;
/** El corte de las fuentes: el minuto 15, o el último que haya antes. */
const SOURCES_AT = 900;

const num = (r: Record<string, number>, ...keys: string[]) => keys.reduce((a, k) => a + Number(r[k] ?? 0), 0);

export default function DeadlockSoulCurveCard({ player, match, lang }: { player: MatchPlayer; match: ParsedMatch; lang: Lang }) {
  const c = COPY[lang];
  const copy = useCopy();
  const file = useSoulCurves(player.heroId);
  /**
   * La banda: la de la sala si la partida la trae, y si no (desde la Season 2
   * la API manda 0 en muchas) la del rango actual del jugador, como "Contra tu rango".
   */
  const [suyo, setSuyo] = useState<number | null>(null);
  useEffect(() => {
    setSuyo(null);
    if (match.badge > 0 || player.accountId <= 0) return;
    let vivo = true;
    fetchRank(player.accountId).then(
      (r) => vivo && setSuyo(r.badge),
      () => vivo && setSuyo(0)
    );
    return () => {
      vivo = false;
    };
  }, [match.badge, player.accountId]);
  if (!file) return null;
  // Mientras llega el rango no se dibuja: si no, salta de "todos" a la banda.
  if (match.badge <= 0 && player.accountId > 0 && suyo === null) return null;

  const rango = bandRangeOf(match.badge > 0 ? match.badge : (suyo ?? 0));
  const rows = (rango && file.bands[rango.band]) || file.bands.all;
  if (!rows || rows.length < 3) return null;
  const bandName = rango && file.bands[rango.band] ? c.lobbies(copy.deadlock.bands[rango.band]) : c.allRanks;
  const hero = text(heroName(player.heroId) ?? { en: "", es: "" }, lang, "");

  // Los puntos del jugador que tienen con qué compararse.
  const pts = player.samples
    .map((s) => ({ t: Number(s.time_stamp_s), nw: Number(s.net_worth ?? 0), s }))
    .map((p) => ({ ...p, ref: refAt(rows, p.t) }))
    .filter((p): p is typeof p & { ref: { avg: number; std: number } } => p.ref !== null);
  if (pts.length < 3) return null;

  const n = (x: number) => Math.round(x).toLocaleString(lang === "es" ? "es-AR" : "en-US");
  const minuto = (t: number) => Math.round(t / 60);
  const lectura = (p: (typeof pts)[number]) => {
    const d = p.nw - p.ref.avg;
    const z = p.ref.std > 0 ? d / p.ref.std : 0;
    const txt = Math.abs(d) < 100 ? c.even : d > 0 ? c.above(n(d)) : c.below(n(-d));
    return { d, txt, pct: Math.round(shareBelow(z) * 100) };
  };

  const linea = pts.find((p) => p.t === LANE_END) ?? pts[Math.min(2, pts.length - 1)];
  const fin = pts[pts.length - 1];
  // El primer cambio de lado después de la línea, si se sostuvo hasta el final
  // y por lo menos dos muestras (uno sólo en el último punto ya lo dice "Al final").
  const signo = (p: (typeof pts)[number]) => Math.sign(p.nw - p.ref.avg);
  let giro: (typeof pts)[number] | null = null;
  for (let i = pts.indexOf(linea) + 1; i < pts.length - 1; i++) {
    if (signo(pts[i]) !== signo(linea) && pts.slice(i).every((p) => signo(p) === signo(pts[i]))) {
      giro = pts[i];
      break;
    }
  }
  const fuente = [...pts].reverse().find((p) => p.t <= SOURCES_AT && rows.some((r) => r[0] === p.t)) ?? null;
  const refFuente = fuente ? rows.find((r) => r[0] === fuente.t)! : null;

  // El gráfico: la diferencia con lo normal, no las almas. Las dos curvas
  // suben juntas y encimadas no se leía nada; así el cero es lo normal, arriba
  // es ir mejor y la franja es el desvío de cada minuto.
  const W = 700;
  const H = 200;
  const maxT = fin.t;
  const refPts = [...rows.filter((r) => r[0] < maxT).map((r) => ({ t: r[0], std: r[3] })), { t: maxT, std: fin.ref.std }];
  const tope = Math.max(...refPts.map((p) => p.std), ...pts.map((p) => Math.abs(p.nw - p.ref.avg))) * 1.1 || 1;
  const x = (t: number) => (t / maxT) * W;
  const y = (d: number) => H / 2 - (d / tope) * (H / 2);
  const franja =
    `M${x(0)},${y(0)} ` +
    refPts.map((p) => `L${x(p.t).toFixed(1)},${y(p.std).toFixed(1)}`).join(" ") +
    " " +
    [...refPts].reverse().map((p) => `L${x(p.t).toFixed(1)},${y(-p.std).toFixed(1)}`).join(" ") +
    " Z";
  const tuya = [{ t: 0, d: 0 }, ...pts.map((p) => ({ t: p.t, d: p.nw - p.ref.avg }))];
  const linea2 = tuya.map((p) => `${x(p.t).toFixed(1)},${y(p.d).toFixed(1)}`).join(" ");
  const area = `M${x(0)},${H / 2} L${linea2.split(" ").join(" L")} L${x(maxT)},${H / 2} Z`;

  const fila = (titulo: string, p: (typeof pts)[number]) => {
    const l = lectura(p);
    return (
      <li>
        <span className="dl-sc-when">{titulo}</span>
        <b data-dir={l.d >= 0 ? "up" : "down"}>{l.txt}</b>
        <span className="dl-sc-pct">{c.better(l.pct)}</span>
      </li>
    );
  };

  return (
    <section className="dl-sc">
      <h3 className="dl-rep-sub">{c.title}</h3>
      <p className="detail-note">{c.lead(hero, bandName)}</p>
      <svg className="dl-sc-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={c.title}>
        <defs>
          <clipPath id="dl-sc-up">
            <rect x={0} y={0} width={W} height={H / 2} />
          </clipPath>
          <clipPath id="dl-sc-down">
            <rect x={0} y={H / 2} width={W} height={H / 2} />
          </clipPath>
        </defs>
        <path d={franja} className="dl-sc-band" />
        <path d={area} className="dl-sc-area is-up" clipPath="url(#dl-sc-up)" />
        <path d={area} className="dl-sc-area is-down" clipPath="url(#dl-sc-down)" />
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} className="dl-sc-usual" />
        <polyline points={linea2} className="dl-sc-you" />
      </svg>
      <p className="dl-sc-axis" aria-hidden="true">
        <span>0:00</span>
        <span className="dl-sc-key">
          <span>
            <i className="is-you" /> {c.you}
          </span>
          <span>
            <i className="is-usual" /> {c.usual}
          </span>
          <span>
            <i className="is-band" /> {c.range}
          </span>
        </span>
        <span>{minuto(maxT)}:00</span>
      </p>
      <ul className="dl-sc-reads">
        {fila(c.at(minuto(linea.t)), linea)}
        {fin !== linea && fila(c.atEnd(minuto(fin.t)), fin)}
      </ul>
      {giro && <p className="dl-sc-turn">{c.turned(minuto(giro.t), signo(giro) > 0)}</p>}
      {fuente && refFuente && (
        <>
          <p className="dl-sc-subtitle">{c.sources(minuto(fuente.t))}</p>
          <ul className="dl-sc-sources">
            {(
              [
                [c.lane, num(fuente.s, "gold_lane_creep", "gold_lane_creep_orbs"), refFuente[4]],
                [c.jungle, num(fuente.s, "gold_neutral_creep", "gold_neutral_creep_orbs"), refFuente[5]],
                [c.heroes, num(fuente.s, "gold_player", "gold_player_orbs"), refFuente[6]],
              ] as [string, number, number][]
            ).map(([nombre, tuyo, normal]) => {
              const tope = Math.max(tuyo, normal, 1);
              return (
                <li key={nombre}>
                  <span className="dl-sc-src">{nombre}</span>
                  <span className="dl-sc-bars">
                    <span className="is-you" style={{ width: `${(tuyo / tope) * 100}%` }} />
                    <span className="is-usual" style={{ width: `${(normal / tope) * 100}%` }} />
                  </span>
                  <b data-dir={tuyo >= normal ? "up" : "down"}>{n(tuyo)}</b>
                  <span className="dl-sc-pct">{c.vs(n(normal))}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
