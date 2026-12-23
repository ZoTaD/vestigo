import type { CSSProperties } from "react";
import type { Special, SpecialCard } from "./deadlockNewsData";
import { headlineLines } from "./newsCopy";
import RouteLink from "./RouteLink";
import type { Route } from "./route";

/**
 * Edición especial de Vestigo News: una actualización grande sin notas de
 * balance ("City Never Sleeps", 2026-09-29). Lleva su propia portada —
 * titular, votación de héroes nuevos y cifras— y secciones con fotos en vez
 * de líneas de cambios. Los textos vienen del JSON de la edición, en los dos
 * idiomas; acá sólo quedan los rótulos fijos.
 *
 * El CSS vive con el resto del diario, bajo `.vn-x-*` en `styles/news.css`.
 */

const COPY = {
  en: {
    candidates: "The candidates",
    candidatesSub: "Six new heroes · you pick the order",
    releases: "Releases",
    city: "The city, remade",
    citySub: "Map and neutrals",
    wanted: "Wanted",
    wantedSub: "The new neutrals",
    todo: "Things to do",
    todoSub: "New spots on the map",
    pings: "New pings",
    pingsSub: "15,000+ new lines",
    more: "Everything else",
    moreSub: "HUD, shop, pings and more",
    source: "Official notes: playdeadlock.com",
  },
  es: {
    candidates: "Los candidatos",
    candidatesSub: "Seis héroes nuevos · el orden lo eliges tú",
    releases: "Salidas",
    city: "La ciudad, rehecha",
    citySub: "Mapa y neutrales",
    wanted: "Se buscan",
    wantedSub: "Los neutrales nuevos",
    todo: "Qué hacer en la ciudad",
    todoSub: "Lugares nuevos del mapa",
    pings: "Pings nuevos",
    pingsSub: "Más de 15.000 líneas nuevas",
    more: "Todo lo demás",
    moreSub: "HUD, tienda, pings y más",
    source: "Notas oficiales: playdeadlock.com",
  },
};

export const specialSource = (lang: "en" | "es") => COPY[lang].source;

const poster = (code: string, torn = false) =>
  `/deadlock/game/news/2026-09-29/poster-${code}${torn ? "-torn" : ""}.webp`;
const sticker = (code: string) => `/deadlock/game/news/2026-09-29/sticker-${code}.webp`;

/** La palabra más larga, para que el CSS achique el título sin cortarla (como en DeadlockNews). */
const fit = (title: string) => ({ "--vn-w": Math.max(1, ...title.split(" ").map((w) => w.length)) }) as CSSProperties;

const jump = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

function Sec({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="vn-sec">
      <h2>{title}</h2>
      <small className="vn-lbl">{sub}</small>
    </div>
  );
}

/** La portada: titular, votación y cifras. */
export function SpecialFront({ s, lang, locale, route, navigate }: { s: Special; lang: "en" | "es"; locale: string } & Nav) {
  const headline = s.headline[lang];
  const lines = headlineLines(headline);
  const day = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  return (
    <section className="vn-front vn-x-front">
      <div>
        <div className="vn-kicker vn-lbl">{s.kicker[lang]}</div>
        <h2
          className="vn-headline"
          style={
            {
              // Un carácter de aire: Reaver ensancha las M y las Ñ, y el pincel se pasaba.
              "--vn-hl-len": Math.max(...lines.map((l) => l.length)) + 1,
            } as CSSProperties
          }
        >
          <span>
            {lines.map((l, i) => (
              <span key={i} className="vn-hl-line">
                {l}
              </span>
            ))}
          </span>
        </h2>
        <p className="vn-deck">{s.deck[lang]}</p>
        <Cta s={s} lang={lang} route={route} navigate={navigate} />
      </div>
      <div className="vn-score">
        {s.art && <img className="vn-x-art" src={s.art} alt="" width={900} height={512} />}
        {s.vote && s.candidates && (
          <div className="vn-x-vote">
            <div className="vn-lbl vn-x-vote-title">{s.vote.title[lang]}</div>
            <div className="vn-x-stickers">
              {s.candidates.map((c) => (
                <a key={c.code} href={`#vn-c-${c.code}`} onClick={jump(`vn-c-${c.code}`)} title={c.name[lang]}>
                  <img src={sticker(c.code)} alt={c.name[lang]} width={160} height={160} />
                </a>
              ))}
            </div>
            <p>{s.vote.text[lang]}</p>
            <div className="vn-x-dates vn-lbl">
              <span>{COPY[lang].releases}</span>
              {s.vote.dates.map((d) => (
                <b key={d}>{day(d)}</b>
              ))}
            </div>
          </div>
        )}
        <div className="vn-totals vn-lbl">
          {s.stats.map((x) => (
            <div key={x.label.en}>
              <b>{x.n}</b>
              {x.label[lang]}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cards({ cards, lang, kind }: { cards: SpecialCard[]; lang: "en" | "es"; kind: "haunt" | "todo" | "ping" }) {
  return (
    <div className={`vn-x-cards vn-x-${kind}`}>
      {cards.map((c) => (
        <figure key={c.name.en} className="vn-x-card">
          <div className="vn-x-pic">
            <img src={c.img} alt="" loading="lazy" decoding="async" />
          </div>
          <figcaption>
            {c.where && <span className="vn-lbl">{c.where}</span>}
            <b style={fit(c.name[lang])}>{c.name[lang]}</b>
            {lang === "es" && c.name.es !== c.name.en && <small>{c.name.en}</small>}
            <p>{c.text[lang]}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/**
 * Cambios de reglas: una tarjeta por regla con el antes tachado y el ahora
 * grande (la Season 2 de ranked). Sin flecha de color: el sentido lo dice la
 * cifra, como en las líneas de balance.
 */
function Rules({ r, lang }: { r: NonNullable<Special["rules"]>; lang: "en" | "es" }) {
  return (
    <>
      <Sec title={r.title[lang]} sub={r.sub[lang]} />
      <div className="vn-x-rules">
        {r.cards.map((c) => (
          <figure key={c.label.en} className="vn-x-rule" data-dir={c.dir}>
            {c.img && <img src={c.img} alt="" width={64} height={64} loading="lazy" decoding="async" />}
            <figcaption>
              <span className="vn-lbl">{c.label[lang]}</span>
              <p className="vn-x-change">
                <s>{c.before[lang]}</s>
                <b>{c.after[lang]}</b>
              </p>
              <p>{c.text[lang]}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

type Nav = { route: Route; navigate: (r: Route) => void };
const ctaTo = (route: Route, c: NonNullable<Special["cta"]>): Route => ({ ...route, view: "deadlock", dlSection: c.section, detail: c.detail });

/** Lo destacado: cada tarjeta lleva a su ficha en la página completa. */
function Showcase({ s, lang, route, navigate }: { s: Special; lang: "en" | "es" } & Nav) {
  if (!s.showcase || !s.cta) return null;
  const to = ctaTo(route, s.cta);
  return (
    <>
      <Sec title={s.showcase.title[lang]} sub={s.showcase.sub[lang]} />
      <div className="vn-x-show">
        {s.showcase.cards.map((c) => (
          <RouteLink key={c.name.en} className="vn-x-showcard" to={to} hash={c.anchor} onNavigate={navigate}>
            <img src={c.img} alt="" width={104} height={104} loading="lazy" decoding="async" />
            <span>
              {c.where && <small className="vn-lbl">{c.where[lang]}</small>}
              <b style={fit(c.name[lang])}>{c.name[lang]}</b>
              <span>{c.text[lang]}</span>
            </span>
          </RouteLink>
        ))}
      </div>
      <Cta s={s} lang={lang} route={route} navigate={navigate} />
    </>
  );
}

function Cta({ s, lang, route, navigate }: { s: Special; lang: "en" | "es" } & Nav) {
  if (!s.cta) return null;
  return (
    <RouteLink className="vn-x-cta" to={ctaTo(route, s.cta)} onNavigate={navigate}>
      {s.cta.text[lang]}
    </RouteLink>
  );
}

/** El cuerpo: lo que traiga la edición, en este orden. */
export function SpecialBody({ s, lang, route, navigate }: { s: Special; lang: "en" | "es" } & Nav) {
  const t = COPY[lang];
  return (
    <>
      <Showcase s={s} lang={lang} route={route} navigate={navigate} />
      {s.rules && <Rules r={s.rules} lang={lang} />}
      {s.notes && (
        <>
          <Sec title={s.notes.title[lang]} sub={s.notes.sub[lang]} />
          <div className="vn-x-notes">
            {s.notes.paragraphs.map((p) => (
              <p key={p.en}>{p[lang]}</p>
            ))}
          </div>
        </>
      )}
      {s.candidates && <CityNeverSleeps s={s} lang={lang} t={t} />}
    </>
  );
}

/** Lo propio de City Never Sleeps (29/9): candidatos, el Broker, la ciudad, los neutrales y el resto. */
function CityNeverSleeps({ s, lang, t }: { s: Special; lang: "en" | "es"; t: (typeof COPY)["en"] }) {
  return (
    <>
      <Sec title={t.candidates} sub={t.candidatesSub} />
      <div className="vn-x-posters">
        {s.candidates!.map((c) => (
          <figure
            key={c.code}
            id={`vn-c-${c.code}`}
            className="vn-x-poster"
            style={{ "--hc": c.color } as CSSProperties}
          >
            <div className="vn-x-sheet">
              <img
                src={poster(c.code)}
                alt={`${c.name[lang]} — ${c.slogan[lang]}`}
                width={560}
                height={805}
                loading="lazy" decoding="async"
              />
              <img className="vn-x-torn" src={poster(c.code, true)} alt="" width={560} height={805} loading="lazy" decoding="async" />
            </div>
            <figcaption>
              <img className="vn-x-face" src={sticker(c.code)} alt="" width={64} height={64} loading="lazy" decoding="async" />
              <div>
                <b style={fit(c.name[lang])}>{c.name[lang]}</b>
                <i>“{c.slogan[lang]}”</i>
                <span className="vn-x-tags">
                  {c.tags[lang].map((tag) => (
                    <span key={tag} className="vn-lbl">
                      {tag}
                    </span>
                  ))}
                </span>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>

      {s.broker && (
        <>
          <Sec title={s.broker.title[lang]} sub={s.broker.sub[lang]} />
          <div className="vn-x-broker">
            <div className="vn-x-shop">
              <img src={s.broker.img} alt="" loading="lazy" decoding="async" />
              <img className="vn-x-logo" src={s.broker.logo} alt={s.broker.title[lang]} loading="lazy" decoding="async" />
            </div>
            <ul className="vn-x-points">
              {s.broker.points.map((p) => (
                <li key={p.en}>{p[lang]}</li>
              ))}
            </ul>
            <div className="vn-x-corrupt">
              {s.broker.cards.map((src) => (
                <img key={src} src={src} alt="" loading="lazy" decoding="async" />
              ))}
            </div>
          </div>
        </>
      )}

      <Sec title={t.city} sub={t.citySub} />
      <p className="vn-x-lede">{s.cityText?.[lang]}</p>
      <div className="vn-x-places">
        {(s.places ?? []).map((p) => (
          <figure key={p.name} className="vn-x-place">
            <img src={p.img} alt="" loading="lazy" decoding="async" />
            <figcaption>
              <span className="vn-lbl">{p.where[lang]}</span>
              <b style={fit(p.name)}>{p.name}</b>
            </figcaption>
          </figure>
        ))}
      </div>

      <Sec title={t.wanted} sub={t.wantedSub} />
      <Cards cards={s.haunts ?? []} lang={lang} kind="haunt" />

      <Sec title={t.todo} sub={t.todoSub} />
      <Cards cards={s.todo ?? []} lang={lang} kind="todo" />

      {s.pings && (
        <>
          <Sec title={t.pings} sub={t.pingsSub} />
          <Cards cards={s.pings} lang={lang} kind="ping" />
        </>
      )}

      <Sec title={t.more} sub={t.moreSub} />
      <div className="vn-x-more">
        {(s.more ?? []).map((g) => (
          <div key={g.title.en} className="vn-x-group">
            <h3>{g.title[lang]}</h3>
            <ul className="vn-x-points">
              {g.points.map((p) => (
                <li key={p.en}>{p[lang]}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}
