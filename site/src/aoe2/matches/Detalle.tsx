/**
 * El detalle de una partida de AoE2 sacado de la grabación (2026-11-29): ritmo (APM de cada minuto), tecnologías en el
 * orden en que las investigó cada uno y edificios. Lo usa `Aoe2Matches.tsx` debajo de los equipos.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useLang } from "../../i18n";
import { useAoe2Copy } from "../../aoe2Copy";
import { CivShield, PLAYER_COLORS, civById } from "../ui";
import type { Analisis } from "../api/analysis";
import { arbol, tecnologias, unidades, type Edificio, type Nombre, type Tecnologia, type Unidad } from "../encyclopedia/data";
import { Icono } from "../encyclopedia/parts";

export type Jugador = { profileId: number; alias: string; civ: number; a: Analisis };

/** El color de un jugador: el de su número en la partida (1 = azul…), como en el juego. */
export const colorDe = (a: Analisis | undefined, i: number): string => PLAYER_COLORS[((a?.slot ?? i + 1) - 1) % 8];

export function Punto({ color }: { color: string }) {
  return <span className="a2-dot" style={{ background: color }} aria-hidden="true" />;
}

/** `mejora`: la tecnología que mejora una unidad (Caballería ligera, Hombre de armas…) → la unidad que da. La
 * enciclopedia no las guarda como tecnologías sino en la unidad (`trigger`). */
type Catalogo = { u: Map<number, Unidad>; t: Map<number, Tecnologia>; b: Map<number, Edificio>; mejora: Map<number, Unidad> };

/** Unidades, tecnologías y edificios de la enciclopedia, por id (se cargan una sola vez). */
export function useCatalogo(): Catalogo | null {
  const armar = (): Catalogo | null => {
    const u = unidades.peek();
    const t = tecnologias.peek();
    const b = arbol.peek();
    if (!u || !t || !b) return null;
    const mejora = new Map(u.units.filter((x) => x.kind === "UnitUpgrade" && x.trigger > 0).map((x) => [x.trigger, x]));
    return { u: new Map(u.units.map((x) => [x.id, x])), t: new Map(t.map((x) => [x.id, x])), b: new Map(b.buildings.map((x) => [x.id, x])), mejora };
  };
  const [c, setC] = useState<Catalogo | null>(armar);
  useEffect(() => {
    if (c) return;
    let vivo = true;
    void Promise.all([unidades.load(), tecnologias.load(), arbol.load()]).then(() => vivo && setC(armar()));
    return () => {
      vivo = false;
    };
  }, [c]);
  return c;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

function Cabeza({ j, color }: { j: Jugador; color: string }) {
  return (
    <span className="a2-civ">
      <Punto color={color} />
      <CivShield civ={civById(j.civ)} size={22} />
      <b>{j.alias}</b>
    </span>
  );
}

/** Media móvil de 3 minutos: el APM de un minuto suelto salta mucho (una pelea, un rato mirando el mapa). */
function suavizar(xs: number[]): number[] {
  return xs.map((_, i) => {
    const v = xs.slice(Math.max(0, i - 1), i + 2);
    return v.reduce((a, b) => a + b, 0) / v.length;
  });
}

const H = 220;
const M = { l: 34, r: 12, t: 10, b: 26 };

/** APM de cada jugador minuto a minuto, con una línea por jugador y el valor de cada uno al pasar el mouse. El ancho del
 * dibujo es el de la caja (no se escala), así los números del eje se leen igual en el celular. */
export function Ritmo({ jugadores }: { jugadores: Jugador[] }) {
  const t = useAoe2Copy();
  const [hover, setHover] = useState<number | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(760);
  useEffect(() => {
    const el = caja.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(Math.max(280, Math.round(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const series = useMemo(() => jugadores.map((j, i) => ({ j, color: colorDe(j.a, i), raw: j.a.apmMin ?? [], s: suavizar(j.a.apmMin ?? []) })), [jugadores]);
  const n = Math.max(0, ...series.map((x) => x.s.length));
  if (n < 3) return null;
  const tope = Math.max(10, ...series.flatMap((x) => x.s));
  const techo = Math.ceil(tope / 20) * 20;
  const x = (m: number) => M.l + (m / (n - 1)) * (W - M.l - M.r);
  const y = (v: number) => H - M.b - (v / techo) * (H - M.t - M.b);
  const marcasY = [0, techo / 2, techo];
  const paso = n > 40 || W < 520 ? 10 : 5;
  const marcasX = Array.from({ length: Math.floor((n - 1) / paso) + 1 }, (_, i) => i * paso);
  const mover = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(n - 1, Math.round(((px - M.l) / (W - M.l - M.r)) * (n - 1)))));
  };
  return (
    <div className="a2-ritmo" ref={caja}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.match.paceH} onPointerMove={mover} onPointerLeave={() => setHover(null)}>
        {marcasY.map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} className="a2-ritmo-grid" />
            <text x={M.l - 6} y={y(v) + 4} textAnchor="end" className="a2-ritmo-eje">
              {Math.round(v)}
            </text>
          </g>
        ))}
        {marcasX.map((m) => (
          <text key={m} x={x(m)} y={H - 6} textAnchor="middle" className="a2-ritmo-eje">
            {t.match.minute(m)}
          </text>
        ))}
        {series.map(({ j, color, s }) => (
          <polyline key={j.profileId} points={s.map((v, m) => `${x(m)},${y(v)}`).join(" ")} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
        ))}
        {hover != null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={H - M.b} className="a2-ritmo-cursor" />
            {series.map(({ j, color, s }) => s[hover] != null && <circle key={j.profileId} cx={x(hover)} cy={y(s[hover])} r={4} fill={color} />)}
          </>
        )}
      </svg>
      <ul className="a2-ritmo-ley">
        {series.map(({ j, color, raw }) => (
          <li key={j.profileId}>
            <Punto color={color} />
            <span>{j.alias}</span>
            <b>{hover != null ? (raw[hover] ?? "–") : (j.a.apm ?? "–")}</b>
          </li>
        ))}
        <li className="a2-ritmo-cuando">{hover != null ? t.match.atMinute(hover) : t.match.paceAvg}</li>
      </ul>
    </div>
  );
}

/** Las tecnologías de cada jugador, en el orden en que hizo clic, con el minuto. */
export function Tecnologias({ jugadores, cat }: { jugadores: Jugador[]; cat: Catalogo }) {
  const { lang } = useLang();
  return (
    <ul className="a2-techline">
      {jugadores.map((j, i) => {
        const ts = (j.a.techs ?? []).flatMap(([id, s]): { id: number; s: number; k: "t" | "u"; x: { name: Nombre; pic: number } }[] => {
          const t = cat.t.get(id);
          if (t) return [{ id, s, k: "t" as const, x: t }];
          const u = cat.mejora.get(id);
          return u ? [{ id, s, k: "u" as const, x: u }] : [];
        });
        return (
          <li key={j.profileId}>
            <Cabeza j={j} color={colorDe(j.a, i)} />
            <ol>
              {ts.map(({ id, s, k, x }) => {
                return (
                  <li key={id} title={`${x.name[lang]} · ${mmss(s)}`}>
                    <Icono k={k} pic={x.pic} size={34} />
                    <small>{mmss(s)}</small>
                  </li>
                );
              })}
            </ol>
          </li>
        );
      })}
    </ul>
  );
}

/** El juego encola los aldeanos como "aldeano (hombre)": se muestran como aldeanos a secas. */
const NOMBRE: Record<number, Nombre> = { 83: { es: "Aldeano", en: "Villager" } };

/** Íconos con cantidad por jugador: unidades encoladas (`k="u"`) o edificios ordenados (`k="b"`). */
export function Conteo({ jugadores, cat, k }: { jugadores: Jugador[]; cat: Catalogo; k: "u" | "b" }) {
  const { lang } = useLang();
  return (
    <ul className="a2-trained">
      {jugadores.map((j, i) => (
        <li key={j.profileId}>
          <Cabeza j={j} color={colorDe(j.a, i)} />
          <ul>
            {(k === "u" ? j.a.units : (j.a.buildings ?? [])).map(([id, n]) => {
              const x = k === "u" ? cat.u.get(id) : cat.b.get(id);
              if (!x) return null;
              const nombre = NOMBRE[id]?.[lang] ?? x.name[lang];
              return (
                <li key={id} title={nombre}>
                  <Icono k={k} pic={x.pic} size={36} />
                  <span>{n}</span>
                  <small>{nombre}</small>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}
