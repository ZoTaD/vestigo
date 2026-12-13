import { useEffect, useState } from "react";
import { useLang, useLocale, type Lang } from "./i18n";
import "./styles/deadlock-moments.css";

/**
 * Aviso de héroe nuevo (2026-12-13), arriba en la ficha del héroe durante sus
 * primeras dos semanas: desde qué día está, y cómo le va **en vivo** (% de
 * victoria, en qué parte de las partidas aparece y su puesto), porque la tier
 * list se arma una vez por día y un héroe nuevo cambia de una hora a la otra.
 *
 * Detectarlo no cuesta un pedido: la tendencia de `hero-playstyle.json` (8
 * semanas) dice si el héroe apareció en las dos últimas. Sólo entonces se pide
 * `hero-stats` por día desde esa semana (~30 KB), que da el día exacto en que
 * salió y los números.
 */

const API = "https://api.deadlock-api.com/v1/analytics/hero-stats";
const DAY = 86400;
/** Cuántos días se muestra el aviso. */
export const NEW_DAYS = 14;
/** Héroes con menos partidas que esto no entran al puesto. */
const MIN_RANK = 500;

interface DayRow {
  hero_id: number;
  bucket: number;
  wins: number;
  matches: number;
  matches_per_bucket: number;
}

export interface NewHeroStats {
  release: number;
  days: number;
  n: number;
  wr: number;
  pick: number;
  rank: number;
  of: number;
}

/** Los números del héroe desde el primer día con partidas. */
export function newHeroStats(rows: DayRow[], heroId: number, now: number): NewHeroStats | null {
  const mios = rows.filter((r) => r.hero_id === heroId && r.matches > 0);
  if (!mios.length) return null;
  const release = Math.min(...mios.map((r) => r.bucket));
  const desde = rows.filter((r) => r.bucket >= release);
  const porHeroe = new Map<number, { w: number; n: number }>();
  const total = new Map<number, number>();
  for (const r of desde) {
    const h = porHeroe.get(r.hero_id) ?? { w: 0, n: 0 };
    h.w += r.wins;
    h.n += r.matches;
    porHeroe.set(r.hero_id, h);
    total.set(r.bucket, r.matches_per_bucket);
  }
  const me = porHeroe.get(heroId)!;
  // `matches_per_bucket` cuenta jugadores (12 por partida).
  const partidas = [...total.values()].reduce((s, v) => s + v, 0) / 12;
  const ranking = [...porHeroe].filter(([, h]) => h.n >= MIN_RANK).sort((a, b) => b[1].w / b[1].n - a[1].w / a[1].n);
  const rank = ranking.findIndex(([id]) => id === heroId) + 1;
  return {
    release,
    days: Math.floor((now - release) / DAY) + 1,
    n: me.n,
    wr: me.w / me.n,
    pick: partidas ? me.n / partidas : 0,
    rank,
    of: ranking.length,
  };
}

/** Si la tendencia dice que el héroe apareció en las dos últimas semanas, desde cuándo buscar. */
export function newSince(weeks: number[], points: (unknown | null)[] | undefined, now: number): number | null {
  if (!points?.length) return null;
  const primera = points.findIndex(Boolean);
  if (primera < 0 || primera < points.length - 2) return null;
  const desde = weeks[primera];
  return now - desde <= (NEW_DAYS + 7) * DAY ? desde : null;
}

const COPY = {
  en: {
    kicker: "New hero",
    title: (x: string, d: string) => `${x} has been out since ${d}`,
    live: (day: number) => `Day ${day} · live numbers, every rank`,
    wr: "Win rate",
    pick: "In how many matches",
    rank: "Win rate rank",
    rankOf: (r: number, of: number) => `#${r} of ${of}`,
    matches: (n: string) => `${n} matches`,
    note: "The tier list and the rest of this page fill in as the hero gathers matches; this box is live for the first two weeks.",
  },
  es: {
    kicker: "Héroe nuevo",
    title: (x: string, d: string) => `${x} está desde el ${d}`,
    live: (day: number) => `Día ${day} · números en vivo, todos los rangos`,
    wr: "% de victoria",
    pick: "En cuántas partidas aparece",
    rank: "Puesto en % de victoria",
    rankOf: (r: number, of: number) => `${r}.º de ${of}`,
    matches: (n: string) => `${n} partidas`,
    note: "La tier list y el resto de la ficha se completan a medida que el héroe junta partidas; este recuadro va en vivo durante las dos primeras semanas.",
  },
} satisfies Record<Lang, unknown>;

export default function DeadlockNewHero({ heroId, heroName }: { heroId: number; heroName: string }) {
  const { lang } = useLang();
  const locale = useLocale();
  const t = COPY[lang];
  const [stats, set] = useState<NewHeroStats | null>(null);

  useEffect(() => {
    let vivo = true;
    set(null);
    const now = Date.now() / 1000;
    // En desarrollo, `?heroeNuevo=<días>` lo trata como nuevo para poder verlo.
    const forzar = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("heroeNuevo") ?? 0) : 0;
    import("@deadlock/hero-playstyle.json")
      .then((m) => {
        const f = m.default as unknown as { weeks: number[]; trend: Record<string, Record<string, (unknown | null)[]>> };
        const puntos = Object.values(f.trend)
          .map((b) => b[String(heroId)])
          .find((p) => p?.some(Boolean));
        const desde = forzar ? now - forzar * DAY : newSince(f.weeks, puntos, now);
        if (desde == null) return;
        const q = new URLSearchParams({ game_mode: "normal", match_mode: "Ranked", min_unix_timestamp: String(Math.floor(desde)), bucket: "start_time_day" });
        return fetch(`${API}?${q}`)
          .then((r) => (r.ok ? (r.json() as Promise<DayRow[]>) : []))
          .then((rows) => {
            const s = newHeroStats(rows, heroId, now);
            if (vivo && s && (forzar || s.days <= NEW_DAYS)) set(s);
          });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [heroId]);

  if (!stats) return null;
  const pct = (x: number) => `${(x * 100).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
  const dia = new Date(stats.release * 1000).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <section className="box dl-newhero" aria-label={t.kicker}>
      <span className="dl-newhero-kicker">{t.kicker}</span>
      <h2 className="dl-newhero-title">{t.title(heroName, dia)}</h2>
      <p className="dl-newhero-live">
        <span className="dl-newhero-dot" aria-hidden="true" />
        {t.live(stats.days)} · {t.matches(stats.n.toLocaleString(locale))}
      </p>
      <dl className="dl-newhero-stats">
        <div>
          <dt>{t.wr}</dt>
          <dd data-sign={stats.wr >= 0.5 ? "up" : "down"}>{pct(stats.wr)}</dd>
        </div>
        <div>
          <dt>{t.pick}</dt>
          <dd>{pct(stats.pick)}</dd>
        </div>
        {stats.rank > 0 && (
          <div>
            <dt>{t.rank}</dt>
            <dd>{t.rankOf(stats.rank, stats.of)}</dd>
          </div>
        )}
      </dl>
      <p className="detail-note">{t.note}</p>
    </section>
  );
}
