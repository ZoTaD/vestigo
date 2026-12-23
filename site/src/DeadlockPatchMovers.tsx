import { useEffect, useState } from "react";
import GameImg from "./GameImg";
import { useLang, useLocale } from "./i18n";
import { text } from "./localized";
import { catalog } from "./deadlockData";
import { useItems } from "./deadlockItemsData";
import { NEWS_COPY } from "./newsCopy";
import { editions, isBrawlOnly } from "./deadlockNewsData";

/**
 * "Quién se movió" (2026-10-30), dentro de la edición de un parche: el winrate
 * de héroes y objetos la semana antes contra la semana después, en Fantasma+.
 * Lo calcula `games/deadlock/pipeline/src/patchMovers.ts`. Las notas dicen qué
 * cambió; esto dice qué pasó en las partidas.
 */

/** [id, winrate antes, winrate después, partidas antes, partidas después] */
type Mover = [number, number, number, number, number];

interface EditionMovers {
  date: string;
  band: string;
  until: string;
  complete: boolean;
  heroes: { up: Mover[]; down: Mover[] };
  items: { up: Mover[]; down: Mover[] };
}

interface PatchMoversFile {
  days: number;
  editions: Record<string, EditionMovers>;
}

let archivo: PatchMoversFile | null | undefined;
let pidiendo: Promise<void> | null = null;

function usePatchMovers(): PatchMoversFile | null | undefined {
  const [, set] = useState(0);
  useEffect(() => {
    if (archivo !== undefined) return;
    let vivo = true;
    pidiendo ??= import("@deadlock/patch-movers.json")
      .then((m) => {
        archivo = m.default as unknown as PatchMoversFile;
      })
      .catch(() => {
        archivo = null;
      });
    pidiendo.then(() => vivo && set((n) => n + 1));
    return () => {
      vivo = false;
    };
  }, []);
  return archivo;
}

/**
 * **En vivo en la primera semana** (2026-12-13). El pipeline corre cada 6 horas,
 * así que en las primeras horas de un parche (cuando más se busca) la sección no
 * estaba o venía atrasada. Mientras la edición tenga menos de `DAYS` días, se
 * pide lo mismo a la API desde el navegador al abrirla: 4 pedidos (~130 KB).
 * Si falla, queda lo del pipeline.
 */
const API = "https://api.deadlock-api.com/v1/analytics";
const DAYS = 7;
/** Fantasma+ (rangos 9 a 11), igual que el pipeline. */
const BADGE = { min: 90, max: 119 };
/** Mínimos de partidas por lado. El primer día se baja la vara y se avisa. */
const MIN = { hero: 300, item: 1000 };
const MIN_FIRST_DAY = { hero: 100, item: 400 };
const TOP = 5;

type Row = { wins: number; matches: number };

/** Los que más subieron y más bajaron entre las dos ventanas (como `patchMovers.ts`). */
export function movers<T extends Row>(antes: T[], despues: T[], id: (r: T) => number, min: number, top = TOP): { up: Mover[]; down: Mover[] } {
  const a = new Map(antes.map((r) => [id(r), r]));
  const lista: Mover[] = [];
  for (const d of despues) {
    const x = a.get(id(d));
    if (!x || x.matches < min || d.matches < min) continue;
    lista.push([id(d), x.wins / x.matches, d.wins / d.matches, x.matches, d.matches]);
  }
  const delta = (m: Mover) => m[2] - m[1];
  return {
    up: lista.filter((m) => delta(m) > 0).sort((p, q) => delta(q) - delta(p)).slice(0, top),
    down: lista.filter((m) => delta(m) < 0).sort((p, q) => delta(p) - delta(q)).slice(0, top),
  };
}

interface Live {
  ed: EditionMovers;
  hours: number;
  matches: number;
  firstDay: boolean;
}

/** "Ahora", que en desarrollo se puede mover con `?ahora=<ISO>` para ver el modo en vivo. */
function ahora(): number {
  if (import.meta.env.DEV && typeof location !== "undefined") {
    const q = new URLSearchParams(location.search).get("ahora");
    if (q && !Number.isNaN(Date.parse(q))) return Date.parse(q);
  }
  return Date.now();
}

function useLive(dateIso: string | undefined): Live | null | undefined {
  const [live, set] = useState<Live | null | undefined>(undefined);
  useEffect(() => {
    if (!dateIso) return;
    const t = Math.floor(Date.parse(dateIso) / 1000);
    const now = Math.floor(ahora() / 1000);
    if (now < t || now >= t + DAYS * 86400) {
      set(null);
      return;
    }
    let vivo = true;
    const base = `min_average_badge=${BADGE.min}&max_average_badge=${BADGE.max}&game_mode=normal`;
    const antes = `min_unix_timestamp=${t - DAYS * 86400}&max_unix_timestamp=${t}`;
    const despues = `min_unix_timestamp=${t}&max_unix_timestamp=${now}`;
    const pedir = <T,>(path: string) =>
      fetch(`${API}/${path}`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<T>;
      });
    type H = Row & { hero_id: number };
    type I = Row & { item_id: number };
    Promise.all([
      pedir<H[]>(`hero-stats?${base}&${antes}`),
      pedir<H[]>(`hero-stats?${base}&${despues}`),
      pedir<I[]>(`item-stats?${base}&${antes}`),
      pedir<I[]>(`item-stats?${base}&${despues}`),
    ])
      .then(([ha, hd, ia, id]) => {
        const hours = (now - t) / 3600;
        const firstDay = hours < 24;
        const min = firstDay ? MIN_FIRST_DAY : MIN;
        // Cada partida tiene 12 héroes.
        const matches = Math.round(hd.reduce((s, r) => s + r.matches, 0) / 12);
        const ed: EditionMovers = {
          date: dateIso,
          band: "phantom-above",
          until: new Date(now * 1000).toISOString(),
          complete: false,
          heroes: movers(ha, hd, (r) => r.hero_id, min.hero),
          items: movers(ia, id, (r) => r.item_id, min.item),
        };
        if (vivo) set({ ed, hours, matches, firstDay });
      })
      .catch(() => vivo && set(null));
    return () => {
      vivo = false;
    };
  }, [dateIso]);
  return live;
}

export default function DeadlockPatchMovers({ slug }: { slug: string }) {
  const { lang } = useLang();
  const locale = useLocale();
  const copy = NEWS_COPY[lang].movers;
  const datos = usePatchMovers();
  const items = useItems("phantom-above");
  const edicion = editions.find((e) => e.slug === slug);
  // Se mide en partidas normales: un parche de Street Brawl no las toca.
  const fecha = edicion && !isBrawlOnly(edicion.title) ? edicion.date : undefined;
  const live = useLive(fecha);
  // En la primera semana manda lo en vivo; si todavía carga o falló, lo del pipeline.
  const ed = live?.ed ?? datos?.editions[slug];
  if (live === undefined && fecha && !datos?.editions[slug] && Date.parse(fecha) > ahora() - DAYS * 86400_000) {
    return (
      <section className="vn-movers">
        <div className="vn-sec">
          <h2>{copy.title}</h2>
          <small className="vn-lbl">{copy.counting}</small>
        </div>
      </section>
    );
  }
  if (!ed) return null;
  const hay = ed.heroes.up.length + ed.heroes.down.length + ed.items.up.length + ed.items.down.length > 0;
  if (!hay && !live) return null;

  const porItem = new Map((items?.items ?? []).map((i) => [i.itemId, i]));
  const pct = (x: number) => `${(x * 100).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
  const pp = (m: Mover) => {
    const d = (m[2] - m[1]) * 100;
    return `${d > 0 ? "+" : "−"}${Math.abs(d).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}`;
  };

  const lista = (ms: Mover[], kind: "hero" | "item", dir: "up" | "down") =>
    ms.length > 0 && (
      <ol className="vn-mv-list">
        {ms.map((m) => {
          const hero = kind === "hero" ? catalog.heroes[String(m[0])] : undefined;
          const item = kind === "item" ? porItem.get(m[0]) : undefined;
          const nombre = hero ? text(hero.name, lang, "?") : item?.name;
          const img = hero?.img ?? item?.img;
          if (!nombre) return null;
          return (
            <li key={m[0]}>
              {img && <GameImg src={img} alt="" width={36} height={36} loading="lazy" decoding="async" />}
              <span className="vn-mv-name">{nombre}</span>
              <span className="vn-mv-wr">
                {pct(m[1])} → {pct(m[2])}
              </span>
              <b data-dir={dir}>{pp(m)}</b>
            </li>
          );
        })}
      </ol>
    );

  return (
    <section className="vn-movers">
      <div className="vn-sec">
        <h2>{copy.title}</h2>
        <small className="vn-lbl">
          {live
            ? copy.live(
                live.hours < 1 ? copy.lessThanHour : live.hours < 48 ? copy.hours(Math.floor(live.hours)) : copy.days(Math.floor(live.hours / 24)),
                live.matches.toLocaleString(locale),
                DAYS
              )
            : ed.complete
              ? copy.sub(datos?.days ?? DAYS)
              : copy.open(datos?.days ?? DAYS)}
        </small>
      </div>
      {live?.firstDay && <p className="vn-mv-note">{copy.firstDay}</p>}
      {live && !hay && <p className="vn-mv-note">{copy.notYet}</p>}
      <div className="vn-mv-grid">
        {(["heroes", "items"] as const).map((k) =>
          (["up", "down"] as const).map((dir) =>
            ed[k][dir].length > 0 ? (
              <div key={`${k}-${dir}`} className="vn-mv-col">
                <h3 className="vn-lbl" data-dir={dir}>
                  {dir === "up" ? "▲" : "▼"} {copy[k][dir]}
                </h3>
                {lista(ed[k][dir], k === "heroes" ? "hero" : "item", dir)}
              </div>
            ) : null
          )
        )}
      </div>
    </section>
  );
}
