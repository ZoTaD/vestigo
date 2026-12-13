import { useEffect, useState } from "react";
import { useLang, useLocale, type Lang } from "./i18n";
import type { BandId } from "./deadlockData";
import "./styles/deadlock-moments.css";

/**
 * "Cuándo pega" en la ficha de Héroes (2026-12-13): la curva de poder, el % de
 * victoria del héroe según cuánto dura la partida, en la banda elegida.
 *
 * Sale de `hero-moments.json` (pipeline `heroMoments.ts`, diario, ~15 KB), que
 * se pide al llegar a la ficha. En cada tramo el promedio de los héroes es 50 %,
 * así que las barras salen de esa línea: arriba, el héroe rinde más que el resto
 * en las partidas de esa duración; abajo, menos.
 */

type Curve = [number, number][];

interface MomentsFile {
  durations: [number, number | null][];
  bands: Partial<Record<BandId, { from: string; to: string; heroes: Record<string, Curve> }>>;
}

let pedido: Promise<MomentsFile | null> | null = null;

function useMoments(): MomentsFile | null | undefined {
  const [file, set] = useState<MomentsFile | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    pedido ??= import("@deadlock/hero-moments.json").then(
      (m) => m.default as unknown as MomentsFile,
      () => null
    );
    pedido.then((f) => vivo && set(f));
    return () => {
      vivo = false;
    };
  }, []);
  return file;
}

/** Con menos partidas que esto un tramo se dibuja tenue: ±3 puntos de ruido. */
export const THIN = 500;
/** Una diferencia menor que esto entre partidas cortas y largas se lee pareja. */
export const EVEN = 0.03;
/** La escala de las barras: ±7 puntos llenan la mitad del alto (más se recorta). */
const SCALE = 0.07;

const COPY = {
  en: {
    title: "When they hit hardest",
    lead: (band: string) =>
      `Win rate by match length in ${band} lobbies, since the patch. Every bar starts at 50%, the average of all heroes at that length. Faded bars have few matches.`,
    late: (x: string, s: string, l: string) => `${x} is a late-game hero: wins ${l} of matches past 35 minutes and ${s} of those decided before 25.`,
    early: (x: string, s: string, l: string) => `${x} hits early: wins ${s} of matches decided before 25 minutes and ${l} of those past 35.`,
    even: (x: string, s: string, l: string) => `${x} holds up at any length: ${s} before 25 minutes, ${l} past 35.`,
    best: (range: string, p: string) => `Best stretch: ${range} (${p}).`,
    range: (a: number, b: number | null) => (b === null ? `${a / 60}+` : a === 0 ? `<${b / 60}` : `${a / 60}–${b / 60}`),
    rangeLong: (a: number, b: number | null) => (b === null ? `matches over ${a / 60} minutes` : a === 0 ? `matches under ${b / 60} minutes` : `${a / 60} to ${b / 60} minutes`),
    tip: (p: string, n: string) => `${p} win rate · ${n} matches`,
    none: "Not enough matches in this band yet.",
    axis: "Match length",
    axisSmall: "Match length (minutes)",
  },
  es: {
    title: "Cuándo pega más fuerte",
    lead: (band: string) =>
      `% de victoria según cuánto dura la partida, en salas ${band}, desde el parche. Cada barra sale del 50 %, el promedio de todos los héroes en esa duración. Las barras tenues tienen pocas partidas.`,
    late: (x: string, s: string, l: string) => `${x} es de partida larga: gana el ${l} de las que pasan los 35 minutos y el ${s} de las que se definen antes de los 25.`,
    early: (x: string, s: string, l: string) => `${x} pega temprano: gana el ${s} de las partidas que se definen antes de los 25 minutos y el ${l} de las que pasan los 35.`,
    even: (x: string, s: string, l: string) => `${x} rinde parejo en cualquier duración: ${s} antes de los 25 minutos, ${l} pasados los 35.`,
    best: (range: string, p: string) => `Su mejor tramo: ${range} (${p}).`,
    range: (a: number, b: number | null) => (b === null ? `${a / 60}+` : a === 0 ? `<${b / 60}` : `${a / 60}–${b / 60}`),
    rangeLong: (a: number, b: number | null) => (b === null ? `partidas de más de ${a / 60} minutos` : a === 0 ? `partidas de menos de ${b / 60} minutos` : `de ${a / 60} a ${b / 60} minutos`),
    tip: (p: string, n: string) => `${p} de victoria · ${n} partidas`,
    none: "Todavía no hay partidas suficientes en esta banda.",
    axis: "Duración de la partida",
    axisSmall: "Duración de la partida (minutos)",
  },
} satisfies Record<Lang, unknown>;

/**
 * La lectura de la curva: % de victoria en las cortas (antes de los 25) y en las
 * largas (pasados los 35), cuál pesa más, y el mejor tramo con muestra.
 */
export function readCurve(durations: [number, number | null][], c: Curve) {
  const pool = (pick: (a: number, b: number | null) => boolean) => {
    let n = 0;
    let w = 0;
    durations.forEach(([a, b], i) => {
      if (pick(a, b)) {
        n += c[i]?.[0] ?? 0;
        w += c[i]?.[1] ?? 0;
      }
    });
    return { n, wr: n ? w / n : 0 };
  };
  const short = pool((_a, b) => b !== null && b <= 1500);
  const long = pool((a) => a >= 2100);
  const kind: "late" | "early" | "even" =
    short.n < THIN || long.n < THIN || Math.abs(long.wr - short.wr) < EVEN ? "even" : long.wr > short.wr ? "late" : "early";
  let best = -1;
  c.forEach(([n, w], i) => {
    if (n >= THIN && (best < 0 || w / n > c[best][1] / c[best][0])) best = i;
  });
  return { short, long, kind, best };
}

export default function DeadlockHeroMoments({ heroId, heroName, band, bandName }: { heroId: number; heroName: string; band: BandId; bandName: string }) {
  const { lang } = useLang();
  const locale = useLocale();
  const t = COPY[lang];
  const file = useMoments();
  if (!file) return null;
  const curva = file.bands[band]?.heroes[String(heroId)];
  const pct = (x: number) => `${(x * 100).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
  const total = curva?.reduce((s, [n]) => s + n, 0) ?? 0;

  return (
    <section className="box dl-mo" aria-labelledby="dl-hp-moments">
      <div className="box-head">
        <h3 className="box-title" id="dl-hp-moments">
          {t.title}
        </h3>
      </div>
      <p className="detail-note">{t.lead(bandName)}</p>
      {!curva || total < THIN * 2 ? (
        <p className="detail-note">{t.none}</p>
      ) : (
        (() => {
          const r = readCurve(file.durations, curva);
          return (
            <>
              <p className="dl-mo-say">
                {t[r.kind](heroName, pct(r.short.wr), pct(r.long.wr))}{" "}
                {r.best >= 0 && t.best(t.rangeLong(...file.durations[r.best]), pct(curva[r.best][1] / curva[r.best][0]))}
              </p>
              <div className="dl-mo-chart" role="group" aria-label={t.axis}>
                <span className="dl-mo-mid" aria-hidden="true">
                  <span>50%</span>
                </span>
                {file.durations.map(([a, b], i) => {
                  const [n, w] = curva[i] ?? [0, 0];
                  const wr = n ? w / n : 0.5;
                  const d = Math.max(-SCALE, Math.min(SCALE, wr - 0.5));
                  const label = t.range(a, b);
                  return (
                    <div
                      key={a}
                      className="dl-mo-col"
                      tabIndex={0}
                      data-thin={n < THIN || undefined}
                      data-best={i === r.best || undefined}
                      aria-label={`${label} min: ${n ? t.tip(pct(wr), n.toLocaleString(locale)) : "—"}`}
                    >
                      <span className="dl-mo-plot">
                        {n > 0 && (
                          <span
                            className="dl-mo-bar"
                            data-sign={wr >= 0.5 ? "up" : "down"}
                            style={{ height: `${(Math.abs(d) / SCALE) * 40}%` }}
                          />
                        )}
                        <span className="dl-mo-val" data-sign={wr >= 0.5 ? "up" : "down"} style={{ ["--off" as string]: `${(Math.abs(d) / SCALE) * 40}%` }}>
                          {n ? pct(wr) : "—"}
                        </span>
                      </span>
                      <span className="dl-mo-x">
                        {label}
                        <span className="dl-mo-unit"> min</span>
                      </span>
                      <span className="dl-mo-tip" role="tooltip">
                        {n ? t.tip(pct(wr), n.toLocaleString(locale)) : "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="dl-mo-axis" aria-hidden="true">
                <span className="dl-mo-axis-big">{t.axis}</span>
                <span className="dl-mo-axis-small">{t.axisSmall}</span>
              </p>
            </>
          );
        })()
      )}
    </section>
  );
}
