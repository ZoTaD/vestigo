import { useMemo, useState } from "react";
import weekJson from "@deadlock/weekly-best.json";
import DeadlockHeroesTabs from "./DeadlockHeroesTabs";
import DeadlockHeroLinks from "./DeadlockHeroLinks";
import GameImg from "./GameImg";
import RouteLink from "./RouteLink";
import SectionHead from "./SectionHead";
import { useLang, useLocale } from "./i18n";
import { useCopy } from "./deadlockCopy";
import { DL_BAND_NAMES } from "./deadlockBandNames";
import { heroImg, heroName } from "./deadlockReportData";
import { heroes as heroSlugs } from "./deadlockSlugs";
import { WEEK_COPY } from "./deadlockWeekCopy";
import { WEEK_LETTERS, weekTotal, type WeekFile, type WeekPerf } from "./deadlockWeekData";
import type { Route } from "./route";
import "./styles/deadlock-week.css";

/**
 * Mejores de la semana (2026-12-13): las notas más altas de los últimos siete
 * días en rankeadas, por rango (`/deadlock/heroes/week`) y por héroe
 * (`/deadlock/heroes/week/<héroe>`). Sub-pestaña de Héroes, al lado de Récords.
 *
 * Los Récords miden una estadística suelta en la temporada; esto mide la nota
 * entera de la partida en la semana, que cambia todos los días y es a lo que se
 * vuelve. La nota es la del informe de partida (`gradeOf`), calculada en el
 * pipeline sobre todas las rankeadas (`weeklyBest.ts`).
 */

const data = weekJson as unknown as WeekFile;

/** El héroe de la dirección (`week/<héroe>`), o null para la vista por rango. */
export function weekHeroOf(detail: string | undefined): number | null {
  const slug = detail?.startsWith("week/") ? detail.slice("week/".length) : null;
  if (!slug) return null;
  const id = heroSlugs.toId.get(slug);
  return id ? Number(id) : null;
}

/** El color de la letra, como en el informe: oro arriba, bronce abajo. */
export const weekTone = (g: number): string => (g >= 6 ? "is-gold" : g >= 3 ? "is-silver" : "is-bronze");

export default function DeadlockWeek({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const copy = useCopy();
  const { lang } = useLang();
  const locale = useLocale();
  const t = WEEK_COPY[lang];
  const bandNames = DL_BAND_NAMES[lang];
  const heroId = weekHeroOf(route.detail);
  const [band, setBand] = useState(0);
  const nombreDe = (id: number) => heroName(id)?.[lang] ?? heroName(id)?.en ?? `#${id}`;

  const opciones = useMemo(
    () =>
      Object.keys(data.heroes)
        .map(Number)
        .filter((id) => heroSlugs.toSlug.has(String(id)))
        .map((id) => ({ id, name: nombreDe(id) }))
        .sort((a, b) => a.name.localeCompare(b.name, lang)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang]
  );

  const filas: WeekPerf[] = heroId == null ? data.top[band] ?? [] : data.heroes[String(heroId)] ?? [];
  const num = (v: number) => v.toLocaleString(locale);
  const pct = (v: number) => (lang === "es" ? `${Math.round(v * 100)}\u00a0%` : `${Math.round(v * 100)}%`);
  const fecha = (s: number) => new Date(s * 1000).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const total = weekTotal(data);

  return (
    <main className="deadlock deadlock-heroes">
      <SectionHead
        eyebrow={copy.deadlock.eyebrow}
        title={heroId == null ? t.title : t.heroTitle(nombreDe(heroId))}
        accent={heroId == null ? t.accent : undefined}
        lead={[t.lead(num(total)), t.note]}
        meta={
          <span className="dl-meta-line">
            {t.updated(new Date(data.generatedAt).toLocaleDateString(locale, { day: "numeric", month: "long" }))}
          </span>
        }
      />
      <DeadlockHeroesTabs route={route} navigate={navigate} active="week" />
      <div className="page dl-week">
        {heroId != null && (
          <DeadlockHeroLinks
            route={route}
            navigate={navigate}
            slug={heroSlugs.toSlug.get(String(heroId))}
            name={nombreDe(heroId)}
            current="week"
          />
        )}
        <nav className="dl-rec-pick" aria-label={t.pickHero}>
          <RouteLink
            className="dl-rec-all"
            to={{ ...route, view: "deadlock", dlSection: "heroes", detail: "week" }}
            onNavigate={navigate}
            active={heroId == null}
          >
            {t.world}
          </RouteLink>
          <div className="dl-rec-heroes dl-lb-heroes">
            {opciones.map((h) => (
              <RouteLink
                key={h.id}
                className="dl-rec-hero dl-lb-hero"
                to={{ ...route, view: "deadlock", dlSection: "heroes", detail: `week/${heroSlugs.toSlug.get(String(h.id))}` }}
                onNavigate={navigate}
                active={heroId === h.id}
                title={h.name}
                aria-label={h.name}
              >
                <GameImg src={heroImg(h.id) ?? ""} alt="" width={34} height={34} loading="lazy" decoding="async" />
              </RouteLink>
            ))}
          </div>
        </nav>

        {heroId == null && (
          <div className="dl-week-bands" role="tablist" aria-label={t.bandLabel}>
            {data.bands.map((b, i) => (
              <button
                key={b}
                type="button"
                role="tab"
                aria-selected={band === i}
                className={`dl-week-band${band === i ? " is-on" : ""}`}
                onClick={() => setBand(i)}
              >
                {bandNames[b]}
                <span className="dl-week-band-n">{num(weekTotal(data, i))}</span>
              </button>
            ))}
          </div>
        )}

        {filas.length === 0 ? (
          <p className="detail-note">{t.none}</p>
        ) : (
          <section className="box dl-week-box">
            <h2 className="box-title">{heroId == null ? t.bandOf(bandNames[data.bands[band]]) : t.heroTitle(nombreDe(heroId))}</h2>
            <ol className="dl-week-list">
              {filas.map((p, i) => {
                const daño = t.why.damage(pct(p.q[1]), pct(p.n[1]));
                const muertes = p.k[1] === 0 ? t.why.noDeaths : t.why.deaths(pct(p.q[2]), pct(p.n[2]));
                return (
                  <li key={`${p.m}:${p.a}`} className="dl-week-row">
                    <span className="dl-week-pos">{i + 1}</span>
                    <GameImg
                      className="dl-week-hero"
                      src={heroImg(p.h) ?? ""}
                      alt={nombreDe(p.h)}
                      title={nombreDe(p.h)}
                      width={44}
                      height={44}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="dl-week-who">
                      <RouteLink
                        className="dl-week-name"
                        to={{ ...route, view: "deadlock", dlSection: "player", detail: String(p.a) }}
                        onNavigate={navigate}
                      >
                        {data.names[p.a] ?? `#${p.a}`}
                      </RouteLink>
                      <span className="dl-week-sub">
                        {nombreDe(p.h)} ·{" "}
                        <span title={t.kdaTitle}>{t.kda(p.k[0], p.k[1], p.k[2])}</span> ·{" "}
                        <span className={p.w ? "dl-rec-won" : "dl-rec-lost"}>{p.w ? t.won : t.lost}</span> ·{" "}
                        {t.minutes(Math.round(p.d / 60))} · {fecha(p.t)}
                        {heroId != null && <> · {bandNames[data.bands[p.b]]}</>}
                      </span>
                    </div>
                    <ul className="dl-week-why" aria-label={t.headers.why}>
                      <li>{daño}</li>
                      <li>{muertes}</li>
                    </ul>
                    <RouteLink
                      className={`dl-week-grade ${weekTone(p.g)}`}
                      to={{ ...route, view: "deadlock", dlSection: "match", detail: String(p.m) }}
                      onNavigate={navigate}
                      title={t.match}
                    >
                      <span className="dl-week-letter">{WEEK_LETTERS[p.g] ?? "—"}</span>
                      <span className="dl-week-go">{t.match}</span>
                    </RouteLink>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}
