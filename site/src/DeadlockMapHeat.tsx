import { useEffect, useRef, useState } from "react";
import { useCopy } from "./deadlockCopy";
import { useLocale } from "./i18n";
import type { BandId } from "./deadlockData";
import type { Side } from "./deadlockRoutes";

/**
 * El calor de la pestaña Mapa (2026-12-09): dónde muere o mata un equipo, de
 * todos los héroes, según el rango y el minuto que marca el reloj.
 *
 * Un archivo por rango y tramo (~12 KB, `mapHeat.ts` en el pipeline) con las
 * muertes de cada equipo en grillas de 64×64 sin plegar: Hidden King (equipo 0,
 * ámbar) tiene la base abajo, igual que el mapa. Las kills de un equipo son las
 * muertes del otro en el mismo lugar. Se pinta en un `<canvas>` de 64 px que el
 * navegador agranda con suavizado, como el mapa de calor de la ficha.
 */

export type HeatMode = "off" | "deaths" | "kills";
export type HeatBand = BandId | "all";
export const HEAT_BANDS: HeatBand[] = ["all", "phantom-above", "archon-oracle", "ritualist-emissary", "arcanist-below"];
/** Desde qué minuto empieza cada tramo, como en el pipeline. */
export const SLICES = [0, 10, 20, 30] as const;

export interface MapHeatFile {
  band: HeatBand;
  from: number;
  days: [string, string];
  size: number;
  dead0: string;
  dead1: string;
  totals: { dead0: number; dead1: number };
}

const FILES = import.meta.glob<{ default: MapHeatFile }>("../../games/deadlock/data/map-heat/*.json");

/** El tramo del reloj: 12:30 cae en el de 10 a 20. */
export const sliceOf = (minute: number): number => [...SLICES].reverse().find((s) => minute >= s) ?? 0;

const COLORS = {
  deaths: [
    [120, 20, 24],
    [255, 196, 90],
  ],
  kills: [
    [196, 98, 30],
    [255, 226, 140],
  ],
} as const;
/**
 * Debajo de esto la celda no se pinta. Más bajo que en la ficha del héroe: con
 * todos los héroes la mediana de las celdas ronda 37 y con 40 se perdía la mitad.
 */
const FLOOR = 14;
/** Desde acá ya es el color más caliente: el máximo es un solo punto y aplanaba el resto. */
const TOP = 190;

function decode(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** La grilla que se ve: muertes del equipo elegido, o las del rival si se miran sus kills. */
function layerOf(file: MapHeatFile, mode: Exclude<HeatMode, "off">, team: Side): string {
  const mine = team === "amber" ? 0 : 1;
  const dead = mode === "deaths" ? mine : 1 - mine;
  return dead === 0 ? file.dead0 : file.dead1;
}

export function useMapHeat(band: HeatBand, slice: number, on: boolean): MapHeatFile | null {
  const [file, setFile] = useState<MapHeatFile | null>(null);
  useEffect(() => {
    if (!on) return;
    const load = FILES[`../../games/deadlock/data/map-heat/${band}.${slice}.json`];
    if (!load) {
      setFile(null);
      return;
    }
    let vivo = true;
    load().then(
      (m) => vivo && setFile(m.default),
      () => undefined
    );
    return () => {
      vivo = false;
    };
  }, [band, slice, on]);
  return on ? file : null;
}

/** El lienzo, encima del relieve y debajo de las marcas. */
export function MapHeatCanvas({ file, mode, team }: { file: MapHeatFile | null; mode: HeatMode; team: Side }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    if (!file || !c || mode === "off") return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const n = file.size;
    const data = decode(layerOf(file, mode, team));
    const img = ctx.createImageData(n, n);
    const [lo, hi] = COLORS[mode];
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (v < FLOOR) continue;
      const t = Math.min(1, (v - FLOOR) / (TOP - FLOOR));
      img.data[i * 4] = Math.round(lo[0] + (hi[0] - lo[0]) * t);
      img.data[i * 4 + 1] = Math.round(lo[1] + (hi[1] - lo[1]) * t);
      img.data[i * 4 + 2] = Math.round(lo[2] + (hi[2] - lo[2]) * t);
      img.data[i * 4 + 3] = Math.round(25 + Math.pow(t, 1.3) * 230);
    }
    ctx.putImageData(img, 0, 0);
  }, [file, mode, team]);
  if (!file || mode === "off") return null;
  return <canvas ref={canvas} className="dl-map-heat" width={file.size} height={file.size} aria-hidden="true" />;
}

/** Los controles, en la solapa Capas. */
export function MapHeatControls({
  file,
  mode,
  onMode,
  band,
  onBand,
  team,
  onTeam,
  teamNames,
  minute,
}: {
  file: MapHeatFile | null;
  mode: HeatMode;
  onMode: (m: HeatMode) => void;
  band: HeatBand;
  onBand: (b: HeatBand) => void;
  team: Side;
  onTeam: (s: Side) => void;
  teamNames: Record<Side, string>;
  minute: number;
}) {
  const copy = useCopy();
  const t = copy.deadlock.map.heat;
  const locale = useLocale();
  const slice = sliceOf(minute);
  const dia = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const total = file ? (mode === "deaths" ? (team === "amber" ? file.totals.dead0 : file.totals.dead1) : team === "amber" ? file.totals.dead1 : file.totals.dead0) : 0;

  return (
    <fieldset className="dl-map-group dl-map-heatbox">
      <legend>{t.title}</legend>
      <div className="seg" role="group" aria-label={t.title}>
        {(["off", "deaths", "kills"] as HeatMode[]).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => onMode(m)}>
            {t.modes[m]}
          </button>
        ))}
      </div>
      {mode !== "off" && (
        <>
          <div className="seg" role="group" aria-label={t.team}>
            {(["amber", "sapphire"] as Side[]).map((s) => (
              <button key={s} type="button" aria-pressed={team === s} onClick={() => onTeam(s)}>
                {teamNames[s]}
              </button>
            ))}
          </div>
          <label className="dl-map-heat-band">
            <span>{t.band}</span>
            <select value={band} onChange={(e) => onBand(e.target.value as HeatBand)}>
              {HEAT_BANDS.map((b) => (
                <option key={b} value={b}>
                  {b === "all" ? t.allRanks : copy.deadlock.bands[b]}
                </option>
              ))}
            </select>
          </label>
          <p className="dl-map-note">
            {file
              ? t.lead(mode, teamNames[team], t.slice(slice), total.toLocaleString(locale), dia(file.days[0]), dia(file.days[1]))
              : t.missing}
          </p>
        </>
      )}
    </fieldset>
  );
}
