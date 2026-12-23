import { useEffect, useMemo, useState, type CSSProperties } from "react";
import brokerJson from "@deadlock/broker-xmas-2026.json";
import { LazyRows } from "./LazyRows";
import RouteLink from "./RouteLink";
import SectionHead from "./SectionHead";
import { ItemSections } from "./DeadlockItemCard";
import { cardArt, type ItemDetail, type Slot } from "./deadlockItemsData";
import { heroName } from "./deadlockReportData";
import { useCopy } from "./deadlockCopy";
import { useLang, useLocale } from "./i18n";
import { BROKER_COPY } from "./deadlockBrokerCopy";
import type { Route } from "./route";
import "./styles/deadlock-broker.css";

/**
 * Los objetos navideños del Broker (2026-12-22): `/deadlock/items/christmas`.
 *
 * Son 67, gratis, y no están en la tienda ni en el catálogo: duran lo que dura
 * el evento. Van todos a la vista con la ficha del juego, porque en el puesto
 * hay segundos para elegir entre tres y lo que se busca es leer rápido qué hace
 * cada uno. Los datos salen de `games/deadlock/tools/broker.py`.
 */

export interface BrokerItem {
  slug: string;
  name: { en: string; es: string };
  tier: number;
  slot: Slot;
  img: string;
  active?: boolean;
  imbue?: boolean;
  excluded: string[];
  noBrawl?: boolean;
  onePerTeam?: boolean;
  trailingOnly?: boolean;
  rare?: boolean;
  disabledHeroes: number[];
  brawl: { en: string; es: string; from: string; to: string }[];
  detail: { en: ItemDetail; es: ItemDetail };
}
export interface Penalty {
  key: string;
  weight: number;
  values: (number | null)[];
}

const data = brokerJson as unknown as { penalties: Penalty[]; items: BrokerItem[] };
const TIERS = [1, 2, 3, 4] as const;
/** El minuto en que el puesto trae cada nivel. */
const MINUTE = { 1: 7, 2: 14, 3: 21, 4: 28 } as const;
const SLOTS: Slot[] = ["weapon", "vitality", "spirit"];

/** Las contras que le pueden tocar a un objeto en su nivel, con su probabilidad. */
export function drawbacksOf(item: Pick<BrokerItem, "tier" | "excluded">, penalties: Penalty[]) {
  const quedan = penalties.filter((p) => !item.excluded.includes(p.key) && p.values[item.tier - 1] !== null);
  const total = quedan.reduce((a, p) => a + p.weight, 0);
  return quedan.map((p) => ({ key: p.key, value: p.values[item.tier - 1] as number, chance: p.weight / total }));
}

const llano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Todo lo que se puede buscar de un objeto: su nombre en los dos idiomas y su ficha. */
export const textOf = (i: BrokerItem, lang: "en" | "es"): string =>
  llano(
    [
      i.name.en,
      i.name.es,
      ...i.detail[lang].sections.flatMap((s) =>
        s.blocks.flatMap((b) => [b.text.map((t) => t.t).join(""), ...b.stats.map((x) => x.label), ...b.boxed.map((x) => x.label)])
      ),
    ].join(" ")
  );

export default function DeadlockBroker({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const copy = useCopy();
  const { lang } = useLang();
  const locale = useLocale();
  const t = BROKER_COPY[lang];
  const [q, setQ] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [tier, setTier] = useState<number | null>(null);
  const [active, setActive] = useState(false);
  const [brawl, setBrawl] = useState(false);

  /** El objeto que pide la dirección (`#yule-log`), al que llevan las tarjetas de Vestigo News. */
  const [destino] = useState(() =>
    typeof window === "undefined" ? undefined : data.items.find((i) => i.slug === window.location.hash.slice(1))
  );
  useEffect(() => {
    if (!destino) return;
    const ir = () => document.getElementById(destino.slug)?.scrollIntoView({ block: "start" });
    ir();
    // Otra vez cuando los niveles de arriba ya miden lo suyo.
    const espera = setTimeout(ir, 350);
    return () => clearTimeout(espera);
  }, [destino]);

  const textos = useMemo(() => new Map(data.items.map((i) => [i.slug, textOf(i, lang)])), [lang]);
  const busca = llano(q.trim());
  const visibles = data.items.filter(
    (i) =>
      (!slot || i.slot === slot) &&
      (!tier || i.tier === tier) &&
      (!active || i.active) &&
      (!brawl || !i.noBrawl) &&
      (!busca || textos.get(i.slug)!.includes(busca))
  );
  const filtrado = !!(slot || tier || active || brawl || busca);
  const limpiar = () => {
    setQ("");
    setSlot(null);
    setTier(null);
    setActive(false);
    setBrawl(false);
  };

  /** El número de una contra: "−3%", "−0.4 m/s", o "1 carga" para la stamina del nivel 4. */
  const cifra = (key: string, v: number | null, nivel: number) => {
    if (v === null) return "";
    if (key === "Stamina" && nivel === 4) return `−${t.staminaCharge}`;
    return `−${Math.abs(v).toLocaleString(locale)}${t.pen[key].unit}`;
  };

  return (
    <main className="deadlock deadlock-broker">
      <SectionHead
        eyebrow={copy.deadlock.eyebrow}
        title={t.title}
        accent={t.accent}
        meta={<span className="dl-meta-line">{t.meta}</span>}
      />

      <div className="page dl-brk">
        <div className="dl-brk-top">
          <section className="box dl-brk-how">
            <h2 className="box-title">{t.how}</h2>
            <p>{t.lead}</p>
            <ol className="dl-brk-times">
              {TIERS.map((n) => (
                <li key={n}>
                  <a href={`#tier-${n}`}>
                    <span>{t.minute(MINUTE[n])}</span>
                    <b>{t.tier(n)}</b>
                  </a>
                </li>
              ))}
            </ol>
            <ul className="dl-brk-rules">
              {t.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="dl-brk-links">
              <RouteLink to={{ ...route, view: "deadlock", dlSection: "patches", detail: "2026-12-22" }} onNavigate={navigate}>
                {t.toNews}
              </RouteLink>
              <RouteLink to={{ ...route, view: "deadlock", dlSection: "items", detail: undefined }} onNavigate={navigate}>
                {t.toShop}
              </RouteLink>
            </p>
          </section>

          <section className="box dl-brk-catch">
            <h2 className="box-title">{t.catch}</h2>
            <p>{t.catchLead}</p>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t.drawback}</th>
                  {TIERS.map((n) => (
                    <th scope="col" key={n}>
                      {t.tier(n)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.penalties.map((p) => (
                  <tr key={p.key}>
                    <th scope="row">
                      {t.pen[p.key].name}
                      {p.key === "MoveSpeed" && " (m/s)"}
                    </th>
                    {TIERS.map((n) => (
                      <td key={n}>{cifra(p.key, p.values[n - 1], n).replace(" m/s", "")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="dl-brk-note">{t.catchNote}</p>
          </section>
        </div>

        <div className="dl-brk-bar">
          <input
            type="search"
            className="dl-brk-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
            autoComplete="off"
          />
          <div className="seg" role="group" aria-label={t.slotLabel}>
            <button type="button" aria-pressed={!slot} data-active={!slot} onClick={() => setSlot(null)}>
              {t.all}
            </button>
            {SLOTS.map((s) => (
              <button key={s} type="button" aria-pressed={slot === s} data-active={slot === s} onClick={() => setSlot(slot === s ? null : s)}>
                {t.slots[s]}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t.tierLabel}>
            {TIERS.map((n) => (
              <button key={n} type="button" aria-pressed={tier === n} data-active={tier === n} onClick={() => setTier(tier === n ? null : n)}>
                {t.tier(n)}
              </button>
            ))}
          </div>
          <div className="seg">
            <button type="button" aria-pressed={active} data-active={active} onClick={() => setActive(!active)}>
              {t.onlyActive}
            </button>
            <button type="button" aria-pressed={brawl} data-active={brawl} onClick={() => setBrawl(!brawl)}>
              {t.onlyBrawl}
            </button>
          </div>
          <p className="dl-brk-count" aria-live="polite">
            {t.count(visibles.length)}
            {filtrado && (
              <button type="button" onClick={limpiar}>
                {t.clear}
              </button>
            )}
          </p>
        </div>

        {visibles.length === 0 && <p className="detail-note">{t.none}</p>}

        {TIERS.map((n) => {
          const grupo = visibles.filter((i) => i.tier === n);
          if (!grupo.length) return null;
          return (
            <section key={n} className="dl-brk-tier" id={`tier-${n}`}>
              <h2>
                {t.tier(n)} <small>{t.openAt(MINUTE[n])}</small>
              </h2>
              <div className="dl-brk-grid">
                {/* El nivel entero en una tanda: lejos de la pantalla es un bloque vacío (3.700 nodos si van todos). */}
                <LazyRows
                  items={grupo}
                  chunk={grupo.length}
                  rowHeight={560}
                  eager={n === (destino?.tier ?? visibles[0].tier)}
                  render={(i) => <Card key={i.slug} item={i} lang={lang} cifra={cifra} />}
                />
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

function Card({
  item: i,
  lang,
  cifra,
  ...resto
}: {
  item: BrokerItem;
  lang: "en" | "es";
  cifra: (key: string, v: number | null, tier: number) => string;
}) {
  const t = BROKER_COPY[lang];
  const [abierto, setAbierto] = useState(false);
  const art = cardArt(i.slot);
  const contras = drawbacksOf(i, data.penalties);
  const avisos = [
    i.trailingOnly && t.trailing,
    i.onePerTeam && t.onePerTeam,
    i.rare && t.rare,
    i.noBrawl && t.noBrawl,
    i.disabledHeroes.length > 0 && t.notFor(i.disabledHeroes.map((h) => heroName(h)?.[lang] ?? heroName(h)?.en ?? "").join(", ")),
    ...i.brawl.map((b) => `${t.brawl}: ${b[lang]} ${b.to}`),
  ].filter((x): x is string => !!x);

  return (
    <article
      {...resto}
      id={i.slug}
      className="dl-card dl-brk-card"
      data-slot={i.slot}
      style={
        {
          "--card-head": art.head ? `url(${art.head})` : "none",
          "--card-body": art.body ? `url(${art.body})` : "none",
          // La palabra más larga del nombre: el CSS achica la letra para no cortarla.
          "--brk-w": Math.max(...i.name[lang].split(/[\s-]/).map((w) => w.length)),
        } as CSSProperties
      }
    >
      <header className="dl-card-head">
        <img src={i.img} alt="" width={96} height={96} loading="lazy" decoding="async" />
        <div>
          <h3 className="dl-card-name">{i.name[lang]}</h3>
          <p>
            {t.slots[i.slot]} · {i.active ? t.active : i.imbue ? t.imbue : t.passive}
          </p>
        </div>
      </header>
      <div className="dl-card-body">
        <ItemSections sections={i.detail[lang].sections} />
        <footer className="dl-brk-foot">
          {avisos.length > 0 && (
            <ul className="dl-brk-tags">
              {avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
          <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
            {t.drawbacks(contras.length)}
          </button>
          {abierto && (
            <ul className="dl-brk-pens" aria-label={t.drawbacksAria(i.name[lang])}>
              {contras.map((c) => (
                <li key={c.key}>
                  <b>{cifra(c.key, c.value, i.tier)}</b>
                  <span>{c.key === "Stamina" && i.tier === 4 ? t.stamina : t.pen[c.key].name}</span>
                  <small>
                    {lang === "es" ? `${Math.round(c.chance * 100)}\u00a0%` : `${Math.round(c.chance * 100)}%`} {t.chance}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </footer>
      </div>
    </article>
  );
}
