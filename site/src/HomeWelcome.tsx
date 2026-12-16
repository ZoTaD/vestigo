import { useEffect, useState } from "react";
import RouteLink from "./RouteLink";
import { trackEvent } from "./analytics";
import { useLang } from "./i18n";
import { myProfile, visitSince, type LastProfile } from "./lastProfile";
import type { Route } from "./route";

/**
 * "Hola de nuevo" en la portada (2026-12-16): quien ya abrió un perfil de
 * Deadlock en este navegador lo tiene a un clic, con lo que jugó desde la
 * última vez que lo miró.
 *
 * El historial se pide recién en el navegador y con `import()`: la portada no
 * carga código de partidas para el que entra por primera vez, y el prerender
 * no dibuja nada (no sabe quién mira).
 */

const COPY = {
  en: {
    hi: (n: string) => `Welcome back, ${n}`,
    news: (n: number, w: number) => `${n} new ${n === 1 ? "match" : "matches"} since your last visit · ${w} won`,
    none: "No new matches since your last visit.",
    open: "View your profile",
  },
  es: {
    hi: (n: string) => `Hola de nuevo, ${n}`,
    news: (n: number, w: number) => `${n} ${n === 1 ? "partida nueva" : "partidas nuevas"} desde tu última visita · ${w} ${w === 1 ? "ganada" : "ganadas"}`,
    none: "Sin partidas nuevas desde tu última visita.",
    open: "Ver tu perfil",
  },
};

export default function HomeWelcome({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const { lang } = useLang();
  const c = COPY[lang === "es" ? "es" : "en"];
  const [me, setMe] = useState<LastProfile | null>(null);
  const [nuevas, setNuevas] = useState<{ n: number; w: number } | null>(null);

  useEffect(() => setMe(myProfile()), []);
  useEffect(() => {
    const since = visitSince(me);
    if (!me || since === null) return;
    let vivo = true;
    import("./deadlockMatch")
      .then(({ fetchHistory }) => fetchHistory(me.accountId, 60))
      .then(
        (rows) => {
          if (!vivo) return;
          const ns = rows.filter((r) => r.startTime > since);
          setNuevas({ n: ns.length, w: ns.filter((r) => r.won).length });
        },
        () => undefined
      );
    return () => {
      vivo = false;
    };
  }, [me]);

  if (!me) return null;
  const perfil: Route = { ...route, view: "deadlock", dlSection: "player", detail: String(me.accountId) };
  return (
    <section className="home-welcome" aria-label={c.hi(me.name)}>
      <div>
        <h2 className="home-welcome-hi">{c.hi(me.name)}</h2>
        {nuevas && <p className="home-welcome-news">{nuevas.n > 0 ? c.news(nuevas.n, nuevas.w) : c.none}</p>}
      </div>
      <RouteLink
        className="home-welcome-open"
        to={perfil}
        onNavigate={(r) => {
          trackEvent("profile_cta", { from: "home", kind: "profile", news: nuevas?.n });
          navigate(r);
        }}
      >
        {c.open} →
      </RouteLink>
    </section>
  );
}
