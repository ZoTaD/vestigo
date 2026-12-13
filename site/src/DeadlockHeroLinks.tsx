import RouteLink from "./RouteLink";
import { useLang } from "./i18n";
import type { Route } from "./route";

/**
 * Las páginas de un héroe, enlazadas entre sí (2026-12-09).
 *
 * Cada héroe tiene seis páginas (la build, los códigos de la comunidad, counters y guía,
 * su ranking, sus récords y sus compañeros de línea) y casi no se enlazaban: desde la
 * ficha de Héroes no se llegaba a la build, y desde Builds a ninguna. Google reparte el
 * peso de una página por sus enlaces. Va igual en todas, debajo del encabezado.
 */
export type HeroPageKind = "build" | "codes" | "guide" | "ladder" | "records" | "duos" | "week" | "lane";

const LABELS = {
  en: { build: "Build", codes: "Build codes", guide: "Counters & guide", ladder: "Leaderboard", records: "Records", duos: "Lane partners", week: "Best of the week", lane: "Lane matchups", aria: (h: string) => `${h} pages` },
  es: { build: "Build", codes: "Códigos de builds", guide: "Counters y guía", ladder: "Ranking", records: "Récords", duos: "Compañeros de línea", week: "Mejores de la semana", lane: "Cruces de línea", aria: (h: string) => `Páginas de ${h}` },
} as const;

const ORDER: HeroPageKind[] = ["build", "codes", "guide", "ladder", "records", "week", "duos", "lane"];

function routeOf(route: Route, kind: HeroPageKind, slug: string): Route {
  const base: Route = { ...route, view: "deadlock", detail: slug };
  switch (kind) {
    case "build":
      return { ...base, dlSection: "meta" };
    case "codes":
      return { ...base, dlSection: "builds" };
    case "guide":
      return { ...base, dlSection: "heroes" };
    case "ladder":
      return { ...base, dlSection: "ladder" };
    case "records":
      return { ...base, dlSection: "heroes", detail: `records/${slug}` };
    case "duos":
      return { ...base, dlSection: "heroes", detail: `duos/${slug}` };
    case "lane":
      return { ...base, dlSection: "heroes", detail: `lane/${slug}` };
    case "week":
      return { ...base, dlSection: "heroes", detail: `week/${slug}` };
  }
}

export default function DeadlockHeroLinks({
  route,
  navigate,
  slug,
  name,
  current,
}: {
  route: Route;
  navigate: (route: Route) => void;
  /** El slug del héroe en las direcciones (`graves`). */
  slug: string | undefined;
  name: string;
  current: HeroPageKind;
}) {
  const { lang } = useLang();
  if (!slug) return null;
  const t = LABELS[lang];
  return (
    <nav className="dl-hero-links" aria-label={t.aria(name)}>
      <span className="dl-hero-links-name">{name}</span>
      {ORDER.map((kind) => (
        <RouteLink key={kind} to={routeOf(route, kind, slug)} onNavigate={navigate} active={kind === current}>
          {t[kind]}
        </RouteLink>
      ))}
    </nav>
  );
}
