import RouteLink from "./RouteLink";
import { useLang } from "./i18n";
import { BROKER_COPY } from "./deadlockBrokerCopy";
import type { Route } from "./route";
import "./styles/deadlock-broker-banner.css";

/** El aviso de los objetos navideños arriba de Objetos: un enlace a su página, con el puesto de fondo. */
export default function BrokerBanner({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const t = BROKER_COPY[useLang().lang].banner;
  return (
    <RouteLink
      className="dl-brk-banner"
      to={{ ...route, view: "deadlock", dlSection: "items", detail: "christmas" }}
      onNavigate={navigate}
    >
      <img src="/deadlock/game/broker-xmas-2026/logo.webp" alt="" width={165} height={50} />
      <span className="dl-brk-banner-text">
        <b>{t.title}</b>
        <span>{t.text}</span>
      </span>
      <span className="dl-brk-banner-cta">{t.cta}</span>
    </RouteLink>
  );
}
