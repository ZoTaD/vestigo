import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { RECAP_DEMO } from "./recapDemo";
import gameArt from "@deadlock/game-art.json";
import { useLang, useLocale, type Lang } from "./i18n";
import { text } from "./localized";
import { catalog } from "./deadlockData";
import { heroCard, heroImg, heroName, rankLabel, rankOf } from "./deadlockReportData";
import { loadHeroDetail } from "./deadlockHeroKitData";
import type { HistoryRow } from "./deadlockMatch";
import {
  computeRecap,
  loadRecap,
  pickNamed,
  recapSlides,
  type Recap,
  type RecapBundle,
  type RecapPeriod,
  type RecapSlide,
  type RecapStep,
  type RecordGame,
  type StyleKey,
} from "./deadlockYearRecapData";
import { RECAP_COPY } from "./deadlockYearRecapCopy";
import "./styles/deadlock-year-recap.css";

/**
 * El Recap 2026: una historia vertical de pantallas, a pantalla completa
 * encima del perfil (…/player/<id>/recap).
 *
 * **Las barras de arriba las mueve JS, no CSS** (ZoTaD, 10/12: "que se llenen
 * bien"): en el prototipo eran una animación de CSS por barra y se desfasaban
 * al pausar o al saltar. Acá un solo `requestAnimationFrame` lleva el tiempo de
 * la pantalla actual y escribe el ancho de su barra; las anteriores quedan
 * llenas y las siguientes vacías, siempre.
 */

const W = 540;
const H = 960;
/** Lo que ocupa la línea de controles abajo del lienzo (alto + separación). */
const HELP_H = 24;
// En el modo demo (sólo en dev, para el video) las pantallas pasan más rápido.
const SLIDE_MS = RECAP_DEMO?.slideMs ?? 7000;

const BG = (id: number) => (gameArt.backgrounds as Record<string, string>)[String(id)];
const ART = {
  gothic: "/deadlock/game/ui/menu-gothic.webp",
  nyc: "/deadlock/game/ui/menu-nyc.webp",
  city: "/deadlock/game/ui/cns/city.webp",
  seven: BG(2),
  bebop: BG(15),
  doorman: BG(69),
};

const ORANGE = "#d4860b";
const GOLD = "#e2c391";
const PURPLE = "#b47feb";
const LILAC = "#c9a2f2";
const MINT = "#70f8c1";
const RED = "#f0785f";
const SAND = "#c6a269";

const hex = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const rgba = (h: string, a: number) => `rgba(${hex(h).join(",")},${a})`;
/** El color del héroe aclarado hacia el papel, para que se lea sobre el fondo oscuro. */
const lit = (h: string) => {
  const w = [255, 239, 215];
  return `rgb(${hex(h).map((v, k) => Math.round(v + (w[k] - v) * 0.4)).join(",")})`;
};
/** El tamaño de letra más grande que entra en `width` sin pasar de `max`. */
const fit = (txt: string, max: number, width: number, em: number) => Math.min(max, Math.floor(width / (Math.max(1, txt.length) * em)));

interface HeroInfo {
  id: number;
  name: string;
  c: string;
  lit: string;
  sm: string;
  card: string;
  bg: string;
}

function hero(id: number, lang: Lang): HeroInfo {
  const raw = catalog.heroes[String(id)]?.color;
  const c = raw && /^#[0-9a-f]{6}$/i.test(raw) ? raw : SAND;
  return {
    id,
    name: text(heroName(id) ?? undefined, lang, `#${id}`),
    c,
    lit: lit(c),
    sm: heroImg(id) ?? "",
    card: heroCard(id) ?? "",
    bg: BG(id) ?? ART.city,
  };
}

/** Un número que sube de 0 a `target` en 1,6 s. Se reinicia cada vez que la pantalla se monta. */
function useCount(target: number, ms = 1600): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const f = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      setV(p >= 1 ? target : target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

interface Props {
  accountId: number;
  name: string;
  /** El badge actual: elige la banda de rango contra la que se mide el estilo. */
  badge: number;
  /** El historial que el perfil ya bajó, si lo tiene. */
  rows?: HistoryRow[];
  onClose: () => void;
}

export default function DeadlockYearRecap({ accountId, name, badge, rows, onClose }: Props) {
  const { lang } = useLang();
  const c = RECAP_COPY[lang];
  const [bundle, setBundle] = useState<RecapBundle | null>(null);
  const [step, setStep] = useState<RecapStep>("history");
  const [failed, setFailed] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vivo = true;
    setFailed(false);
    setBundle(null);
    loadRecap(accountId, (s) => vivo && setStep(s), rows).then(
      (b) => vivo && setBundle(b),
      () => vivo && setFailed(true)
    );
    return () => {
      vivo = false;
    };
    // El historial entra una sola vez: si el perfil lo vuelve a bajar, el recap no se rearma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, intento]);

  // La página de abajo no se mueve mientras el recap está abierto.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);

  const scale = useStageScale();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);

  let body: ReactNode;
  if (failed) {
    body = (
      <div className="dl-yr-slide dl-yr-pad dl-yr-center">
        <p className="dl-yr-lead">{c.failed}</p>
        <button type="button" className="dl-yr-btn is-main" onClick={() => setIntento((n) => n + 1)}>
          {c.retry}
        </button>
      </div>
    );
  } else if (!bundle) {
    body = (
      <div className="dl-yr-slide dl-yr-pad dl-yr-center">
        <img className="dl-yr-bg dl-yr-pan" src={ART.gothic} alt="" aria-hidden="true" style={{ opacity: 0.35 }} />
        <div className="dl-yr-shade" style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(16,19,13,.4), #10130d 75%)" }} />
        <span className="dl-yr-kicker">Deadlock</span>
        <h1 className="dl-yr-h dl-yr-pulse-txt" style={{ fontSize: 96 }}>
          {c.button}
        </h1>
        <p className="dl-yr-lead" role="status">
          {c.loading[step]}
        </p>
        <p className="dl-yr-foot">{c.loadingNote}</p>
      </div>
    );
  } else {
    body = <Recaps bundle={bundle} badge={badge} name={RECAP_DEMO?.name ?? name} onClose={onClose} />;
  }

  return (
    // En el demo, fondo opaco: el perfil de abajo es de una cuenta real y no tiene que asomar.
    <div className="dl-yr" role="dialog" aria-modal="true" aria-label={c.button} style={RECAP_DEMO ? { background: "#0b0c09" } : undefined}>
      <button ref={closeRef} type="button" className="dl-yr-close" aria-label={c.close} onClick={onClose}>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <path d="M5 5l12 12M17 5L5 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
      <div className="dl-yr-frame" style={{ width: W * scale, height: H * scale }}>
        <div className="dl-yr-stage" style={{ transform: `scale(${scale})` }}>
          {body}
        </div>
      </div>
      <p className="dl-yr-help" aria-hidden="true">
        <span className="is-mouse">
          {c.help.mouse[0]} <kbd>←</kbd> <kbd>→</kbd> {c.help.mouse[1]} <kbd>Esc</kbd> {c.help.mouse[2]}
        </span>
        <span className="is-touch">{c.help.touch}</span>
      </p>
    </div>
  );
}

/** Cuánto escalar el lienzo de 540×960 para que entre entero en la ventana. */
function useStageScale(): number {
  const [s, setS] = useState(1);
  useLayoutEffect(() => {
    const f = () => setS(Math.min(window.innerWidth / W, (window.innerHeight - 8 - HELP_H) / H, 1.4));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return s;
}

/** Los dos períodos ya calculados, y el que se está mirando. */
function Recaps({ bundle, badge, name, onClose }: { bundle: RecapBundle; badge: number; name: string; onClose: () => void }) {
  const { lang } = useLang();
  const c = RECAP_COPY[lang];
  const offset = useMemo(() => -new Date().getTimezoneOffset(), []);
  // Sólo el año (ZoTaD, 2026-12-11): la Season 1 entera ya entra en 2026. Los datos siguen sabiendo
  // recortar la temporada (`computeRecap(..., "s1")`), por si vuelve.
  const r = useMemo(() => computeRecap({ ...bundle.input, badge }, "year", offset), [bundle, badge, offset]);
  if (!r) {
    return (
      <div className="dl-yr-slide dl-yr-pad dl-yr-center">
        <p className="dl-yr-lead">{c.empty("2026")}</p>
        <button type="button" className="dl-yr-btn is-main" onClick={onClose}>
          {c.bye.profile}
        </button>
      </div>
    );
  }
  return <Story r={r} name={name} names={bundle.names} periods={["year"]} onPeriod={() => {}} onClose={onClose} />;
}

interface StoryProps {
  r: Recap;
  name: string;
  names: RecapBundle["names"];
  periods: RecapPeriod[];
  onPeriod: (p: RecapPeriod) => void;
  onClose: () => void;
}

function Story({ r, name, names, periods, onPeriod, onClose }: StoryProps) {
  const { lang } = useLang();
  const c = RECAP_COPY[lang];
  let amulet = pickNamed(r.social.amulets, names);
  let nemesis = pickNamed(r.social.nemeses, names);
  let slides = recapSlides(r, { amulet, nemesis });
  if (RECAP_DEMO) {
    // Nada de la cuenta real: nombres inventados y la cara de un héroe en lugar de la foto de Steam.
    const d = RECAP_DEMO;
    if (amulet) amulet = { ...amulet, name: d.amulet.name, avatar: hero(d.amulet.heroId, lang).card || null };
    if (nemesis) nemesis = { ...nemesis, name: d.nemesis.name, avatar: hero(d.nemesis.heroId, lang).card || null };
    slides = slides.filter((s) => d.slides.includes(s));
  }
  const n = slides.length;
  const [idx, setIdx] = useState(0);
  // Pausa (ZoTaD, 2026-12-11): un clic en el medio pausa y otro sigue. El instinto al querer mirar algo
  // es hacer clic, y antes eso pasaba de pantalla. Para pasar: los bordes o las flechas.
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  // El tiempo que lleva la pantalla actual, y de cuál es: al cambiar de pantalla vuelve a cero,
  // al pausar y seguir no.
  const elapsed = useRef({ idx: 0, ms: 0 });
  if (elapsed.current.idx !== idx) elapsed.current = { idx, ms: 0 };

  const go = (to: number) => setIdx(Math.max(0, Math.min(n - 1, to)));
  // Paso relativo sobre el valor vigente: dos teclas seguidas antes de redibujar avanzan dos.
  const step = (d: 1 | -1) => setIdx((i) => Math.max(0, Math.min(n - 1, i + d)));

  useEffect(() => {
    const f = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);

  // Todas las barras se escriben acá y en el `tick`, nunca por `style` de React: React sólo toca
  // el DOM si el valor que él puso cambió, y el `tick` lo cambia por fuera. Con `style`, al volver
  // para atrás la última barra quedaba llena (React creía que seguía en 0 y no la tocaba).
  useLayoutEffect(() => {
    bars.current.forEach((b, i) => {
      if (b) b.style.transform = `scaleX(${i < idx ? 1 : i > idx ? 0 : Math.min(1, elapsed.current.ms / SLIDE_MS)})`;
    });
  }, [idx, n]);

  useEffect(() => {
    if (paused || hidden) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current.ms += now - last;
      last = now;
      const p = Math.min(1, elapsed.current.ms / SLIDE_MS);
      const bar = bars.current[idx];
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (p < 1) raf = requestAnimationFrame(tick);
      else if (idx < n - 1) setIdx(idx + 1);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [idx, paused, hidden, n]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) setPaused((p) => !p);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });


  const slide = slides[idx];
  const ctx: Ctx = { r, c, lang, name, period: r.period, amulet, nemesis, num: slides.indexOf(slide) };
  const view = SLIDES[slide](ctx, { periods, onPeriod, restart: () => go(0), onClose });

  return (
    <>
      <div className="dl-yr-bars" aria-hidden="true">
        {slides.map((s, i) => (
          <span key={s} className="dl-yr-bar">
            <span
              ref={(el) => {
                bars.current[i] = el;
              }}
            />
          </span>
        ))}
      </div>
      <div className="dl-yr-top">
        <span>Vestigo · Recap</span>
        <span>
          {name} · {c.periods[r.period]}
        </span>
      </div>
      <div key={slide} className="dl-yr-slot" aria-live="polite">
        {view}
      </div>
      <button type="button" className="dl-yr-tap" aria-label={paused ? c.resume : c.pause} aria-pressed={paused} onClick={() => setPaused((p) => !p)} />
      <button type="button" className="dl-yr-nav is-prev" aria-label={c.prev} onClick={() => step(-1)}>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <path d="M14 4l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button type="button" className="dl-yr-nav is-next" aria-label={c.next} onClick={() => step(1)}>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <path d="M8 4l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {paused && (
        <div className="dl-yr-paused" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14">
            <path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor" />
          </svg>
          {c.paused}
        </div>
      )}
    </>
  );
}

type Copy = (typeof RECAP_COPY)["es"];

interface Ctx {
  r: Recap;
  c: Copy;
  lang: Lang;
  name: string;
  period: RecapPeriod;
  amulet: { id: number; n: number; w: number; name: string; avatar: string | null } | null;
  nemesis: { id: number; n: number; w: number; name: string; avatar: string | null } | null;
  num: number;
}

interface Actions {
  periods: RecapPeriod[];
  onPeriod: (p: RecapPeriod) => void;
  restart: () => void;
  onClose: () => void;
}

/** Formatos con el idioma del sitio. */
function useFmt() {
  const locale = useLocale();
  const { lang } = useLang();
  const int = (n: number) => Math.round(n).toLocaleString(locale);
  const dec = (n: number, d = 1) => n.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  const mill = (n: number) => (n >= 1e6 ? `${dec(n / 1e6)} M` : int(n));
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const date = (t: number) => {
    const d = new Date(t * 1000);
    return RECAP_COPY[lang].date(d.getMonth(), d.getDate());
  };
  return { int, dec, mill, pct, date };
}

// ---------------------------------------------------------------------------
// Piezas

const Kicker = ({ num, children, chip, chipColor }: { num: number; children: ReactNode; chip?: string; chipColor?: string }) => (
  <div className="dl-yr-up dl-yr-kickrow">
    <span className="dl-yr-kicker">
      {String(num).padStart(2, "0")} · {children}
    </span>
    {chip && (
      <span className="dl-yr-chip" style={{ color: chipColor }}>
        {chip}
      </span>
    )}
  </div>
);

const Bg = ({ src, cls = "dl-yr-kb", pos, opacity, filter }: { src: string; cls?: string; pos?: string; opacity: number; filter?: string }) => (
  <img className={`dl-yr-bg ${cls}`} src={src} alt="" aria-hidden="true" style={{ objectPosition: pos, opacity, filter }} />
);

const Shade = ({ bg }: { bg: string }) => <div className="dl-yr-shade" aria-hidden="true" style={{ background: bg }} />;

const Stat = ({ v, label, d, line }: { v: ReactNode; label: ReactNode; d?: string; line?: string }) => (
  <div className={`dl-yr-stat${d ? ` dl-yr-up ${d}` : ""}`} style={line ? { borderTopColor: line } : undefined}>
    <span className="dl-yr-stat-v">{v}</span>
    <span className="dl-yr-stat-l">{label}</span>
  </div>
);

const Legend = ({ items }: { items: [string, ReactNode][] }) => (
  <div className="dl-yr-legend">
    {items.map(([color, label], i) => (
      <span key={i}>
        <i style={{ background: color }} />
        {label}
      </span>
    ))}
  </div>
);

const Split = ({ parts, delay0 }: { parts: [number, string][]; delay0: number }) => (
  <div className="dl-yr-split">
    {parts
      .filter(([v]) => v > 0)
      .map(([v, color], i) => (
        <div key={i} className="dl-yr-wbar" style={{ flex: v, background: color, animationDelay: `${delay0 + i * 220}ms` }} />
      ))}
  </div>
);

const HeroArt = ({ h, top, w }: { h: HeroInfo; top: number; w: number }) =>
  h.card ? <img className="dl-yr-art" src={h.card} alt={h.name} style={{ top, width: w, height: Math.round(w * 1.357) }} /> : null;

const Sq = ({ h, size, radius = 10, cls }: { h: HeroInfo; size: number; radius?: number; cls?: string }) =>
  !h.sm ? (
    <span aria-hidden="true" style={{ width: size, height: size, borderRadius: radius, background: h.c, flex: "none" }} />
  ) : (
  <img
    className={cls}
    src={h.sm}
    alt=""
    width={size}
    height={size}
    style={{ width: size, height: size, borderRadius: radius, background: h.c, objectFit: "cover", flex: "none" }}
  />
);

// ---------------------------------------------------------------------------
// Pantallas

type SlideFn = (x: Ctx, a: Actions) => ReactNode;

const SLIDES: Record<RecapSlide, SlideFn> = {
  intro: (x, a) => <Intro x={x} a={a} />,
  year: (x) => <Year x={x} />,
  months: (x) => <Months x={x} />,
  clock: (x) => <Clock x={x} />,
  main: (x) => <Main x={x} />,
  style: (x) => <Style x={x} />,
  survive: (x) => <Survive x={x} />,
  damage: (x) => <Damage x={x} />,
  ranked: (x) => <Ranked x={x} />,
  records: (x) => <Records x={x} />,
  souls: (x) => <Souls x={x} />,
  social: (x) => <Social x={x} />,
  gem: (x) => <Gem x={x} />,
  bye: (x, a) => <Bye x={x} a={a} />,
};

function Intro({ x, a }: { x: Ctx; a: Actions }) {
  const { r, c, lang, name, period } = x;
  const hs = r.heroes.map((h) => hero(h.heroId, lang)).filter((h) => h.sm);
  const fill = (list: HeroInfo[]) => {
    const out: HeroInfo[] = [];
    while (list.length > 0 && out.length < 12) out.push(...list);
    return out.slice(0, 12);
  };
  const rowA = fill(hs.slice(0, 12));
  const rowB = fill(hs.length > 12 ? hs.slice(12, 24) : [...hs].reverse());
  const row = (list: HeroInfo[], rev: boolean) => (
    <div className={`dl-yr-mq${rev ? " is-rev" : ""}`}>
      {[...list, ...list].map((h, i) => (
        <img key={i} src={h.sm} alt="" width={92} height={92} style={{ background: h.c }} />
      ))}
    </div>
  );
  return (
    <div className="dl-yr-slide">
      <Bg src={ART.gothic} cls="dl-yr-pan" opacity={0.8} />
      <div className="dl-yr-marquee" aria-hidden="true">
        {row(rowA, false)}
        {row(rowB, true)}
      </div>
      <Shade bg="linear-gradient(to bottom, rgba(16,19,13,0) 38%, rgba(16,19,13,.92) 58%, #10130d 76%)" />
      {a.periods.length > 1 && (
        <div className="dl-yr-up d5 dl-yr-periods" role="group" aria-label={c.periodGroup}>
          {a.periods.map((p) => (
            <button key={p} type="button" className={`dl-yr-pf${p === period ? " is-on" : ""}`} aria-pressed={p === period} onClick={() => a.onPeriod(p)}>
              {c.periods[p]}
            </button>
          ))}
        </div>
      )}
      <div className="dl-yr-intro">
        <div className="dl-yr-up dl-yr-kicker" style={{ fontSize: 18 }}>
          {c.intro.kicker} · {c.periodTitle[period]}
        </div>
        <h1 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: fit(name, 120, 460, 0.55), whiteSpace: "nowrap" }}>
          {name}
        </h1>
        <p className="dl-yr-up d3 dl-yr-p" style={{ fontSize: 24, fontWeight: 500 }}>
          {c.intro.tagline[period]}
        </p>
        <p className="dl-yr-up d4 dl-yr-cond">
          {c.periodSub[period]} · {c.intro.modes}
        </p>
        <p className="dl-yr-up d6 dl-yr-foot" style={{ marginTop: 18 }}>
          {c.intro.tap}
        </p>
      </div>
    </div>
  );
}

function Year({ x }: { x: Ctx }) {
  const { r, c, lang, num, period } = x;
  const f = useFmt();
  const total = useCount(r.total);
  const hs = r.heroes.slice(0, 32).map((h) => ({ ...hero(h.heroId, lang), n: h.n }));
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={ART.seven} cls="dl-yr-rays" pos="88% center" opacity={0.4} />
      <Shade bg="linear-gradient(100deg, #10130d 30%, rgba(16,19,13,.7) 60%, rgba(16,19,13,.35)), linear-gradient(to bottom, rgba(16,19,13,0) 40%, rgba(16,19,13,.9) 75%)" />
      <Kicker num={num}>{c.periodTitle[period]}</Kicker>
      <div className="dl-yr-row" style={{ alignItems: "flex-end", gap: 18, marginTop: 14 }}>
        {/* Con 4 cifras ("2.448") a 180 px no entra al lado de "partidas". */}
        <div className="dl-yr-h dl-yr-tab" style={{ fontSize: r.total >= 10000 ? 112 : r.total >= 1000 ? 136 : 180, lineHeight: 0.82 }}>
          {f.int(total)}
        </div>
        <span className="dl-yr-up d2" style={{ paddingBottom: 12, fontSize: 26, fontWeight: 500, color: "#e6dcc6" }}>
          {c.year.label}
        </span>
      </div>
      <div style={{ marginTop: 20 }}>
        <Split parts={[[r.normal, SAND], [r.ranked, PURPLE], [r.brawlN, MINT]]} delay0={500} />
      </div>
      <div className="dl-yr-up d3">
        <Legend
          items={[
            [SAND, `${r.normal} ${c.year.normal}`],
            [PURPLE, `${r.ranked} ${c.year.ranked}`],
            [MINT, `${r.brawlN} ${c.year.brawl}`],
          ]}
        />
      </div>
      <div className="dl-yr-up d4 dl-yr-stats" style={{ marginTop: 18 }}>
        <Stat v={f.int(r.wins)} label={c.year.wins(f.pct(r.wins / r.total))} />
        <Stat v={f.int(r.days)} label={c.year.days} />
        <Stat v={r.heroes.length} label={c.year.heroes} />
      </div>
      <div className="dl-yr-grid8">
        {hs.map((h, i) =>
          h.sm ? (
            <img key={h.id} className="dl-yr-pop" src={h.sm} alt={h.name} title={`${h.name} · ${h.n}`} style={{ background: h.c, animationDelay: `${500 + i * 25}ms` }} />
          ) : null
        )}
      </div>
    </div>
  );
}

function Months({ x }: { x: Ctx }) {
  const { r, c, num } = x;
  const f = useFmt();
  const max = Math.max(...r.months.map((m) => m.n), 1);
  const b = r.bestMonth;
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={ART.nyc} pos="30% center" opacity={0.35} />
      <Shade bg="linear-gradient(to bottom, rgba(16,19,13,.5), rgba(16,19,13,.88) 45%, #10130d)" />
      <Kicker num={num}>{c.months.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: fit(c.months.title(c.month(b.month)), 72, 460, 0.42), marginTop: 10 }}>
        {c.months.title(c.month(b.month))}
      </h2>
      <p className="dl-yr-up d2 dl-yr-p">{c.months.line(b.n, f.pct(b.w / Math.max(1, b.n)))}</p>
      <div className="dl-yr-chart" style={{ height: 300, marginTop: 24, gap: r.months.length > 8 ? 6 : 12 }}>
        {r.months.map((m, i) => {
          const best = m.month === b.month;
          return (
            <div key={m.month} className="dl-yr-col">
              <span className="dl-yr-up dl-yr-cond" style={{ fontSize: 15, fontWeight: 600, color: best ? "#ffefd7" : "#9c9581", animationDelay: `${600 + i * 70}ms` }}>
                {m.n}
              </span>
              <div
                className="dl-yr-vbar"
                style={{
                  height: `${(m.n / max) * 100}%`,
                  background: best ? rgba(ORANGE, 0.45) : rgba(SAND, 0.3),
                  animationDelay: `${300 + i * 70}ms`,
                }}
              >
                <div style={{ height: `${m.n ? (m.w / m.n) * 100 : 0}%`, background: best ? ORANGE : GOLD }} />
              </div>
              <span className="dl-yr-cond dl-yr-caps" style={{ fontSize: 14, color: "#9c9581" }}>
                {c.monthShort(m.month)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="dl-yr-up d3">
        <Legend
          items={[
            [GOLD, c.months.won],
            [rgba(SAND, 0.35), c.months.lost],
          ]}
        />
      </div>
      <div className="dl-yr-up d4 dl-yr-stats" style={{ marginTop: "auto" }}>
        <Stat v={r.winStreak} label={c.months.streak} />
        <Stat v={r.dayStreak} label={c.months.dayStreak} />
        <Stat v={r.busiest.n} label={c.months.busiest(c.date(r.busiest.m, r.busiest.d))} />
      </div>
    </div>
  );
}

function Clock({ x }: { x: Ctx }) {
  const { r, c, num } = x;
  const name = c.clock.names[r.clock];
  const maxH = Math.max(...r.hours, 1);
  const maxW = Math.max(...r.weekdays, 1);
  const line =
    r.clock === "night" ? c.clock.lines.night(Math.round(r.nightShare * 100)) : c.clock.lines[r.clock](r.peakHour);
  // La semana arranca el lunes.
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={ART.city} pos="55% top" opacity={0.6} />
      <Shade bg="linear-gradient(to bottom, rgba(16,19,13,.2), rgba(16,19,13,.75) 38%, #10130d 62%)" />
      <Kicker num={num}>{c.clock.label}</Kicker>
      <p className="dl-yr-up d1 dl-yr-p" style={{ marginTop: 14, fontSize: 22, fontWeight: 500 }}>
        {c.clock.lead}
      </p>
      <h2 className="dl-yr-slam d2 dl-yr-h" style={{ fontSize: fit(name, 110, 460, 0.5), whiteSpace: "nowrap", color: GOLD }}>
        {name}
      </h2>
      <p className="dl-yr-up d3 dl-yr-p">{line}</p>
      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
        <span className="dl-yr-up d3 dl-yr-label">{c.clock.byHour}</span>
        <div className="dl-yr-chart" style={{ height: 170, gap: 4 }}>
          {r.hours.map((n, h) => (
            <div
              key={h}
              className="dl-yr-vbar"
              title={`${h}:00 · ${n}`}
              style={{
                flex: 1,
                height: `${(n / maxH) * 100}%`,
                borderRadius: "3px 3px 1px 1px",
                background: h === r.peakHour ? ORANGE : rgba(GOLD, 0.25 + 0.6 * (n / maxH)),
                animationDelay: `${400 + h * 30}ms`,
              }}
            />
          ))}
        </div>
        <div className="dl-yr-ticks">
          <span>0 hs</span>
          <span>6</span>
          <span>12</span>
          <span>18</span>
          <span>23</span>
        </div>
      </div>
      <div className="dl-yr-up d5" style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 8 }}>
        <span className="dl-yr-label">{c.clock.yourDay(c.day(r.topWeekday))}</span>
        <div className="dl-yr-week">
          {order.map((d) => {
            const v = r.weekdays[d];
            const top = d === r.topWeekday;
            return (
              <div key={d}>
                <div style={{ background: top ? ORANGE : rgba(SAND, 0.08 + 0.4 * (v / maxW)), color: top ? "#10130d" : "#ffefd7" }}>{v}</div>
                <span>{c.dayShort(d)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Main({ x }: { x: Ctx }) {
  const { r, c, lang, num } = x;
  const f = useFmt();
  const m = hero(r.main.heroId, lang);
  const [abil, setAbil] = useState<{ name: string; img: string }[]>([]);
  useEffect(() => {
    let vivo = true;
    loadHeroDetail(m.id).then((d) => {
      if (!vivo || !d) return;
      const list = (d.abilities[lang] ?? []).filter((a) => a.img).slice(0, 4);
      setAbil(list.map((a) => ({ name: a.name, img: a.img })));
    });
    return () => {
      vivo = false;
    };
  }, [m.id, lang]);
  const top = r.podium[0]?.n ?? 1;
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={m.bg} pos="92% center" opacity={0.6} />
      <Shade bg="linear-gradient(90deg, #10130d 28%, rgba(16,19,13,.55) 62%, rgba(16,19,13,.15))" />
      <HeroArt h={m} top={220} w={330} />
      <Kicker num={num}>{c.main.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h dl-yr-caps" style={{ marginTop: 16, fontSize: fit(m.name, 110, 460, 0.52), whiteSpace: "nowrap", color: m.lit }}>
        {m.name}
      </h2>
      <div className="dl-yr-col-stats">
        <Stat d="d2" v={r.main.n} label={c.main.matches(c.main.parts(r.main.normal, r.main.ranked, r.main.brawl))} />
        <Stat d="d3" v={f.pct(r.main.wins / r.main.n)} label={c.main.wr(r.main.wins)} />
        <Stat d="d4" v={f.dec(r.main.kda, 2)} label={c.main.kda} />
      </div>
      {abil.length > 0 && (
        <div className="dl-yr-row" style={{ gap: 8, marginTop: 6 }}>
          {abil.map((ab, i) => (
            <img
              key={i}
              className="dl-yr-pop dl-yr-abil"
              src={ab.img}
              alt={ab.name}
              title={ab.name}
              width={40}
              height={40}
              style={{ background: rgba(m.c, 0.55), animationDelay: `${1100 + i * 120}ms` }}
            />
          ))}
        </div>
      )}
      <div className="dl-yr-panel" style={{ marginTop: "auto" }}>
        <div className="dl-yr-label">{c.main.podium}</div>
        {r.podium.map((p, i) => {
          const h = hero(p.heroId, lang);
          return (
            <div key={p.heroId} className="dl-yr-row" style={{ gap: 12, alignItems: "center" }}>
              <Sq h={h} size={40} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
                <div className="dl-yr-row" style={{ justifyContent: "space-between", alignItems: "baseline", fontSize: 17 }}>
                  <span style={{ fontWeight: 600 }}>
                    {i + 1}. {h.name}
                  </span>
                  <span className="dl-yr-cond" style={{ color: "#e6dcc6" }}>
                    {c.main.podiumRow(p.n, f.pct(p.wins / p.n))}
                  </span>
                </div>
                <div className="dl-yr-track">
                  <div className="dl-yr-wbar" style={{ width: `${(p.n / top) * 100}%`, background: h.c, animationDelay: `${900 + i * 200}ms` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Style({ x }: { x: Ctx }) {
  const { r, c, lang, num, period } = x;
  const f = useFmt();
  const st = r.style!;
  const h = hero(st.heroId, lang);
  const [art, word] = c.style.names[st.key];
  const maxR = Math.max(...st.traits.map((t) => t.ratio), 1);
  const val = (k: StyleKey, v: number) =>
    k === "crit_shot_rate" || k === "accuracy" ? f.pct(v) : k === "assists" || k === "kills" || k === "deaths" || k === "denies" ? f.dec(v) : f.int(v);
  // En muertes, menos es mejor: la diferencia se muestra con su signo real ("−18 %").
  const dif = (t: (typeof st.traits)[number]) => {
    const p = Math.round((t.mine / t.avg - 1) * 100);
    return `${p > 0 ? "+" : p < 0 ? "−" : "±"}${Math.abs(p)}%`;
  };
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={h.bg} pos="92% center" opacity={0.55} />
      <Shade bg="linear-gradient(90deg, #10130d 30%, rgba(16,19,13,.6) 62%, rgba(16,19,13,.2))" />
      <HeroArt h={h} top={150} w={300} />
      <Kicker num={num}>{c.style.label}</Kicker>
      <p className="dl-yr-up d1 dl-yr-p" style={{ marginTop: 14, fontSize: 22, fontWeight: 500 }}>
        {c.style.lead[period]}
      </p>
      <div className="dl-yr-slam d2" style={{ display: "flex", flexDirection: "column" }}>
        <span className="dl-yr-h dl-yr-caps" style={{ fontSize: 40, fontWeight: 700, lineHeight: 1 }}>
          {art}
        </span>
        <span className="dl-yr-h dl-yr-caps" style={{ fontSize: fit(word, 96, 470, 0.56), whiteSpace: "nowrap", color: h.lit }}>
          {word}
        </span>
      </div>
      <p className="dl-yr-up d3 dl-yr-p" style={{ width: 240 }}>
        {c.style.lines[st.key]}
        {st.key !== "allround" && ` ${c.style.hero(h.name)}`}
      </p>
      <div className="dl-yr-up d4 dl-yr-panel" style={{ marginTop: "auto", gap: 14 }}>
        <span className="dl-yr-label">{st.key === "allround" ? c.style.best : c.style.standout}</span>
        {st.traits.map((t, i) => (
          <div key={t.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="dl-yr-row" style={{ justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
              <span style={{ fontSize: 17, fontWeight: 600 }}>
                {val(t.key, t.mine)} {c.style.stats[t.key]}
              </span>
              <span className="dl-yr-h" style={{ fontSize: 22, fontWeight: 700, whiteSpace: "nowrap", color: i === 0 ? h.lit : GOLD }}>
                {dif(t)}
              </span>
            </div>
            <div className="dl-yr-track" style={{ position: "relative" }}>
              <div className="dl-yr-wbar" style={{ width: `${(t.ratio / maxR) * 100}%`, background: i === 0 ? h.c : SAND, animationDelay: `${1200 + i * 200}ms` }} />
              <div className="dl-yr-avgmark" style={{ left: `${(1 / maxR) * 100}%` }} />
            </div>
            <span className="dl-yr-cond" style={{ fontSize: 14, color: "#9c9581" }}>
              {c.style.avg(val(t.key, t.avg))}
            </span>
          </div>
        ))}
        <span className="dl-yr-foot">{c.style.foot(st.n6)}</span>
      </div>
    </div>
  );
}

function Best({ label, v, h, when }: { label: string; v: string; h: HeroInfo; when: string }) {
  return (
    <div className="dl-yr-best">
      <Sq h={h} size={48} />
      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <span className="dl-yr-label" style={{ fontSize: 13, letterSpacing: "0.1em" }}>
          {label}
        </span>
        <span className="dl-yr-h" style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.05 }}>
          {v}
        </span>
        <span style={{ fontSize: 14, color: "#c9c0aa" }}>
          {h.name} · {when}
        </span>
      </div>
    </div>
  );
}

function Survive({ x }: { x: Ctx }) {
  const { r, c, lang, num } = x;
  const f = useFmt();
  const cb = r.combat!;
  const heal = useCount(cb.heal);
  const taken = useCount(cb.taken);
  const hp = Math.max(1, cb.avgHp);
  const [h1, h2, h3] = c.survive.healLine(f.int(cb.heal / hp), f.mill(cb.teamHeal));
  const [t1, t2, t3] = c.survive.takenLine(f.int(cb.taken / hp), f.mill(cb.mitigated));
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={ART.gothic} cls="dl-yr-pan" opacity={0.3} filter="grayscale(1) sepia(1) hue-rotate(-30deg) saturate(2) brightness(.7)" />
      <Shade bg="linear-gradient(to bottom, rgba(16,19,13,.5), rgba(16,19,13,.85) 40%, #10130d)" />
      <Kicker num={num}>{c.survive.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: 80, margin: "10px 0 8px" }}>
        {c.survive.title}
      </h2>
      <div className="dl-yr-up d2 dl-yr-block">
        <span className="dl-yr-label" style={{ color: MINT }}>
          {c.survive.heal}
        </span>
        <span className="dl-yr-h dl-yr-tab" style={{ fontSize: 84, lineHeight: 0.95, color: MINT }}>
          {f.mill(heal)}
        </span>
        <span className="dl-yr-p" style={{ fontSize: 18 }}>
          {h1}
          <strong>{h2}</strong>
          {h3}
        </span>
      </div>
      <div className="dl-yr-up d3 dl-yr-block" style={{ marginTop: 14 }}>
        <span className="dl-yr-label" style={{ color: RED }}>
          {c.survive.taken}
        </span>
        <span className="dl-yr-h dl-yr-tab" style={{ fontSize: 84, lineHeight: 0.95, color: RED }}>
          {f.mill(taken)}
        </span>
        <span className="dl-yr-p" style={{ fontSize: 18 }}>
          {t1}
          <strong>{t2}</strong>
          {t3}
        </span>
      </div>
      <div className="dl-yr-up d5 dl-yr-two" style={{ marginTop: "auto" }}>
        <Best label={c.survive.mostHeal} v={f.int(cb.bestHeal.v)} h={hero(cb.bestHeal.heroId, lang)} when={f.date(cb.bestHeal.startTime)} />
        <Best label={c.survive.mostTank} v={f.int(cb.bestTank.v)} h={hero(cb.bestTank.heroId, lang)} when={f.date(cb.bestTank.startTime)} />
      </div>
      <span className="dl-yr-up d6 dl-yr-foot">{c.survive.foot(f.int(cb.avgHp))}</span>
    </div>
  );
}

function Damage({ x }: { x: Ctx }) {
  const { r, c, lang, num } = x;
  const f = useFmt();
  const cb = r.combat!;
  const dmg = useCount(cb.dmg);
  const kills = cb.abilityKills + cb.bulletKills + cb.meleeKills;
  const ab = Math.round((cb.abilityKills / Math.max(1, kills)) * 100);
  const bh = hero(cb.bestDmg.heroId, lang);
  const [p1, p2, p3] = c.damage.heaviest(f.int(cb.bestDmg.v), bh.name, f.date(cb.bestDmg.startTime));
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={ART.bebop} pos="90% center" opacity={0.5} />
      <Shade bg="linear-gradient(90deg, #10130d 30%, rgba(16,19,13,.65) 65%, rgba(16,19,13,.3)), linear-gradient(to bottom, rgba(16,19,13,0) 50%, #10130d 80%)" />
      <Kicker num={num}>{c.damage.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: 80, margin: "10px 0 8px" }}>
        {c.damage.title}
      </h2>
      <div className="dl-yr-up d2 dl-yr-block">
        <span className="dl-yr-h dl-yr-tab" style={{ fontSize: 104, lineHeight: 0.92, color: GOLD }}>
          {f.mill(dmg)}
        </span>
        <span className="dl-yr-p">{c.damage.line(f.mill(cb.boss))}</span>
      </div>
      {kills > 0 && (
        <div className="dl-yr-up d3" style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="dl-yr-label">{c.damage.how}</span>
          <Split parts={[[cb.abilityKills, PURPLE], [cb.bulletKills, GOLD], [cb.meleeKills, RED]]} delay0={900} />
          <Legend
            items={[
              [PURPLE, `${f.int(cb.abilityKills)} ${c.damage.ability}`],
              [GOLD, `${f.int(cb.bulletKills)} ${c.damage.bullet}`],
              [RED, `${f.int(cb.meleeKills)} ${c.damage.melee}`],
            ]}
          />
          <p className="dl-yr-p" style={{ fontSize: 18 }}>
            {ab >= 50 ? c.damage.mage(ab) : c.damage.gun(100 - ab)}
          </p>
        </div>
      )}
      <div className="dl-yr-up d5 dl-yr-stats" style={{ marginTop: "auto" }}>
        <Stat v={f.int(cb.headshotKills)} label={c.damage.headshots} />
        <Stat v={f.pct(cb.accuracy)} label={c.damage.accuracy} />
        <Stat v={f.pct(cb.crit)} label={c.damage.crit} />
      </div>
      <div className="dl-yr-up d6 dl-yr-best" style={{ padding: "12px 14px" }}>
        <Sq h={bh} size={44} />
        <span style={{ fontSize: 17, lineHeight: 1.35 }}>
          <span style={{ color: "#9c9581" }}>{p1}</span> <strong style={{ fontWeight: 600 }}>{p2}</strong>
          {p3}
        </span>
      </div>
    </div>
  );
}

function Ranked({ x }: { x: Ctx }) {
  const { r, c, lang, num } = x;
  const f = useFmt();
  const rk = r.rank!;
  const n = useCount(rk.n);
  const s = rankOf(rk.start);
  const p = rankOf(rk.peak);
  const l = rankOf(rk.last);
  const lbl = (x: ReturnType<typeof rankOf>) => (x ? rankLabel(x, lang) : "—");
  // Cuatro casos: subió, bajó, quedó igual, o todavía no tiene rango (calibrando).
  // La comparación es la última ranked contra la primera; el pico se cuenta aparte.
  const t = rk.trend;
  const title = c.ranked.titles[t];
  const flecha = t === "down" ? RED : LILAC;
  const m = hero(rk.main.heroId, lang);
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={m.bg} pos="92% center" opacity={0.5} />
      <Shade bg="linear-gradient(90deg, #10130d 30%, rgba(16,19,13,.6) 65%, rgba(16,19,13,.25))" />
      <Kicker num={num} chip={c.ranked.chip} chipColor={LILAC}>
        {c.ranked.label}
      </Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: 88, marginTop: 14 }}>
        {title}
      </h2>
      {t === "up" || t === "down" ? (
        <div className="dl-yr-row" style={{ marginTop: 18, alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div className="dl-yr-up d2 dl-yr-rank">
            {s && <img src={s.img} alt={lbl(s)} width={120} height={96} style={{ opacity: 0.6, filter: "saturate(.5)" }} />}
            <span className="dl-yr-h" style={{ fontSize: 22, fontWeight: 700, color: "#9c9581" }}>
              {lbl(s)}
            </span>
          </div>
          <svg className="dl-yr-up d3" width="56" height="24" viewBox="0 0 56 24" aria-hidden="true">
            <path className="dl-yr-dash" d="M2 12h44" fill="none" stroke={flecha} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M40 4l10 8-10 8" fill="none" stroke={flecha} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="dl-yr-pop d4 dl-yr-rank">
            <div className="dl-yr-float">
              {l && <img className={t === "up" ? "dl-yr-glow" : undefined} src={l.img} alt={lbl(l)} width={190} height={152} style={t === "down" ? { filter: "saturate(.75)" } : undefined} />}
            </div>
            <span className="dl-yr-h" style={{ fontSize: 28, color: t === "up" ? LILAC : "#e9e2cf" }}>
              {lbl(l)}
            </span>
          </div>
        </div>
      ) : t === "flat" ? (
        <div className="dl-yr-pop d3 dl-yr-rank" style={{ marginTop: 18, alignSelf: "center" }}>
          <div className="dl-yr-float">{l && <img className="dl-yr-glow" src={l.img} alt={lbl(l)} width={190} height={152} />}</div>
          <span className="dl-yr-h" style={{ fontSize: 28, color: LILAC }}>
            {lbl(l)}
          </span>
        </div>
      ) : null}
      <p className="dl-yr-up d4 dl-yr-cond" style={{ fontSize: 18, color: "#c9c0aa" }}>
        {c.ranked.span(f.date(rk.from), f.date(rk.to))}
        {t === "none" ? c.ranked.unranked : rk.peak > rk.last ? c.ranked.peak(lbl(p)) : ""}
      </p>
      <div className="dl-yr-up d5 dl-yr-best" style={{ marginTop: 10, padding: "14px 16px", gap: 16 }}>
        {m.card && <img src={m.card} alt="" width={64} height={64} style={{ borderRadius: 12, background: m.c, objectFit: "cover", objectPosition: "top", flex: "none" }} />}
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="dl-yr-label">{c.ranked.main}</span>
          <span style={{ fontSize: 19 }}>
            <strong style={{ color: m.lit, fontWeight: 600 }}>{m.name}</strong> · {c.ranked.mainLine(rk.main.n, rk.main.wins, f.dec(rk.main.kda, 2))}
          </span>
        </div>
      </div>
      <div className="dl-yr-up d6 dl-yr-stats" style={{ marginTop: "auto" }}>
        <Stat v={<span className="dl-yr-tab">{Math.round(n)}</span>} label={c.ranked.count} />
        <Stat v={rk.wins} label={c.ranked.wins(f.pct(rk.wins / rk.n))} />
        <Stat v={rk.abandons} label={c.ranked.abandons} />
      </div>
    </div>
  );
}

function RecordRows({ x, recs, d0 }: { x: Ctx; recs: Record<"kills" | "souls" | "clean", RecordGame>; d0: number }) {
  const { c, lang } = x;
  const f = useFmt();
  const kda = (g: RecordGame) => (g.kills + g.assists) / Math.max(1, g.deaths);
  const rows: [string, RecordGame, string, boolean][] = [
    [c.records.kills, recs.kills, String(recs.kills.kills), false],
    [c.records.souls, recs.souls, f.int(recs.souls.netWorth), true],
    [c.records.clean, recs.clean, f.dec(kda(recs.clean)), false],
  ];
  return (
    <>
      {rows.map(([label, g, value, souls], i) => {
        const h = hero(g.heroId, lang);
        return (
          <div key={label} className="dl-yr-up dl-yr-row" style={{ alignItems: "center", gap: 14, animationDelay: `${d0 + i * 150}ms` }}>
            <Sq h={h} size={52} radius={12} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
              <span className="dl-yr-label" style={{ letterSpacing: "0.12em" }}>
                {label}
              </span>
              <span style={{ fontSize: 17, lineHeight: 1.3 }}>
                {h.name} · {g.kills}/{g.deaths}/{g.assists} · {g.won ? c.records.won : c.records.lost} · {f.date(g.startTime)}
              </span>
            </div>
            <span className="dl-yr-h" style={{ fontSize: 32, whiteSpace: "nowrap", color: souls ? MINT : "#ffefd7" }}>
              {value}
            </span>
          </div>
        );
      })}
    </>
  );
}

function Records({ x }: { x: Ctx }) {
  const { r, c, num } = x;
  return (
    <div className="dl-yr-slide dl-yr-pad" style={{ gap: 10 }}>
      <Bg src={ART.gothic} pos="60% center" opacity={0.45} filter="grayscale(1)" />
      <Shade bg="linear-gradient(to bottom, rgba(16,19,13,.35), rgba(16,19,13,.82) 40%, rgba(16,19,13,.9))" />
      <Kicker num={num}>{c.records.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: 72, margin: "10px 0 6px" }}>
        {c.records.title}
      </h2>
      <div className="dl-yr-up d2 dl-yr-section" style={{ color: SAND, borderBottomColor: rgba(SAND, 0.4) }}>
        {c.records.all}
      </div>
      <RecordRows x={x} recs={r.records.all!} d0={500} />
      {r.records.ranked && (
        <>
          <div className="dl-yr-up d4 dl-yr-section" style={{ marginTop: 12, color: LILAC, borderBottomColor: rgba(LILAC, 0.4) }}>
            {c.records.ranked}
          </div>
          <RecordRows x={x} recs={r.records.ranked} d0={1100} />
        </>
      )}
    </div>
  );
}

const MOTAS: [number, number, number, number][] = [
  [60, 3, 7, 0],
  [130, 2, 9, -3],
  [205, 4, 8, -5],
  [290, 2, 6.5, -1],
  [350, 3, 10, -7],
  [420, 2, 7.5, -2],
  [485, 4, 8.5, -4],
  [250, 3, 11, -6],
  [170, 2, 6, -2.5],
];

function Souls({ x }: { x: Ctx }) {
  const { r, c, num, period } = x;
  const f = useFmt();
  const souls = useCount(r.souls);
  const big = f.int(r.souls);
  return (
    <div className="dl-yr-slide">
      <Bg src={ART.gothic} cls="dl-yr-pan" opacity={0.4} filter="grayscale(1) sepia(1) hue-rotate(105deg) saturate(1.8) brightness(.8)" />
      <Shade bg="radial-gradient(ellipse at 50% 55%, rgba(16,19,13,.2), rgba(16,19,13,.85) 70%)" />
      <div className="dl-yr-halo" aria-hidden="true" />
      <svg className="dl-yr-spin" width="420" height="420" viewBox="0 0 420 420" aria-hidden="true" style={{ position: "absolute", left: 60, top: 350 }}>
        <circle cx="210" cy="210" r="200" fill="none" stroke="rgba(112,248,193,.35)" strokeWidth="1.5" strokeDasharray="2 12" />
        <circle cx="210" cy="210" r="160" fill="none" stroke="rgba(112,248,193,.18)" strokeWidth="1" strokeDasharray="30 18" />
      </svg>
      <div className="dl-yr-motas" aria-hidden="true">
        {MOTAS.map(([left, size, dur, delay], i) => (
          <i key={i} style={{ left, width: size * 2, height: size * 2, animationDuration: `${dur}s`, animationDelay: `${delay}s` }} />
        ))}
      </div>
      <div className="dl-yr-pad dl-yr-slide" style={{ background: "transparent", gap: 10 }}>
        <Kicker num={num}>{c.souls.label}</Kicker>
        <p className="dl-yr-up d1" style={{ margin: "300px 0 0", fontSize: 28, fontWeight: 500, textAlign: "center" }}>
          {c.souls.lead}
        </p>
        <div className="dl-yr-up d2 dl-yr-h dl-yr-tab" style={{ fontSize: fit(big, 130, 460, 0.5), color: MINT, textAlign: "center", whiteSpace: "nowrap" }}>
          {f.int(souls)}
        </div>
        <p className="dl-yr-up d3" style={{ margin: 0, fontSize: 22, fontWeight: 500, textAlign: "center" }}>
          {c.souls.line[period]}
        </p>
        <div className="dl-yr-up d5 dl-yr-stats" style={{ marginTop: "auto" }}>
          <Stat line="rgba(112,248,193,.35)" v={f.int(r.souls / r.total)} label={c.souls.per} />
          <Stat line="rgba(112,248,193,.35)" v={f.int(r.lastHits)} label={c.souls.lastHits} />
          <Stat line="rgba(112,248,193,.35)" v={f.int(r.denies)} label={c.souls.denies} />
        </div>
      </div>
    </div>
  );
}

/** La primera letra o número del nombre, para el círculo de cada persona. */
const initial = (s: string) => (s.match(/[\p{L}\p{N}]/u) ?? ["?"])[0].toUpperCase();

function Person({ kind, p, line, color, d }: { kind: string; p: { name: string; avatar: string | null }; line: string; color: string; d: string }) {
  // La foto de Steam; si no tiene o no carga, la inicial en un círculo.
  const [sinFoto, setSinFoto] = useState(!p.avatar);
  return (
    <div className={`dl-yr-up ${d} dl-yr-person`}>
      <div aria-hidden="true" className="dl-yr-initial" style={{ color, borderColor: color, background: rgba(color, 0.15) }}>
        {sinFoto ? initial(p.name) : <img src={p.avatar!} alt="" width={64} height={64} decoding="async" onError={() => setSinFoto(true)} />}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        <span className="dl-yr-label" style={{ color }}>
          {kind}
        </span>
        <span className="dl-yr-h dl-yr-ellipsis" style={{ fontSize: 32, lineHeight: 1.05 }}>
          {p.name}
        </span>
        <span style={{ fontSize: 16, color: "#c9c0aa" }}>{line}</span>
      </div>
    </div>
  );
}

function Social({ x }: { x: Ctx }) {
  const { r, c, num, amulet, nemesis } = x;
  const s = r.social;
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={ART.gothic} cls="dl-yr-pan" opacity={0.35} filter="grayscale(1) sepia(1) hue-rotate(220deg) saturate(1.6) brightness(.75)" />
      <Shade bg="linear-gradient(to bottom, rgba(16,19,13,.35), rgba(16,19,13,.85) 45%, #10130d)" />
      <Kicker num={num}>{c.social.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: 80, marginTop: 10 }}>
        {s.solo / r.total >= 0.8 ? c.social.lone : c.social.crew}
      </h2>
      <p className="dl-yr-up d2 dl-yr-p" style={{ fontSize: 21 }}>
        {c.social.line(s.solo, r.total)}
        {s.solo === r.total ? c.social.loneTail : ""}
      </p>
      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
        {amulet && <Person kind={c.social.amulet} p={amulet} line={c.social.amuletLine(amulet.n, amulet.w)} color={MINT} d="d3" />}
        {nemesis && <Person kind={c.social.nemesis} p={nemesis} line={c.social.nemesisLine(nemesis.n, nemesis.w)} color={RED} d="d4" />}
        <span className="dl-yr-up d5 dl-yr-foot">{c.social.foot}</span>
      </div>
    </div>
  );
}

function Gem({ x }: { x: Ctx }) {
  const { r, c, lang, num } = x;
  const f = useFmt();
  const g = r.gem!;
  const h = hero(g.heroId, lang);
  const ratio = g.kda / Math.max(0.01, g.avgKda);
  const avg = f.dec(g.avgKda, 2);
  const txt = ratio >= 2 ? c.gem.double(avg) : ratio >= 1.8 ? c.gem.almost(avg) : c.gem.above(Math.round((ratio - 1) * 100), avg);
  return (
    <div className="dl-yr-slide dl-yr-pad">
      <Bg src={ART.nyc} pos="68% center" opacity={0.45} />
      <div aria-hidden="true" className="dl-yr-skew" style={{ background: h.c }} />
      <HeroArt h={h} top={230} w={340} />
      <Kicker num={num}>{c.gem.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h dl-yr-caps" style={{ marginTop: 16, fontSize: fit(h.name, 110, 460, 0.52), whiteSpace: "nowrap", color: h.lit }}>
        {h.name}
      </h2>
      <div className="dl-yr-up d2" style={{ marginTop: 18, width: 210, display: "flex", flexDirection: "column" }}>
        <span className="dl-yr-h" style={{ fontSize: 64, fontWeight: 700, lineHeight: 1 }}>
          {f.dec(g.kda, 2)}
        </span>
        <span style={{ fontSize: 15, color: "#c9c0aa" }}>{c.gem.kda(g.n)}</span>
      </div>
      <p className="dl-yr-up d3 dl-yr-p" style={{ width: 220 }}>
        {txt} {c.gem.best}
      </p>
      <p className="dl-yr-up d5 dl-yr-h" style={{ margin: "auto 0 0", fontSize: 34, fontWeight: 700, lineHeight: 1.1 }}>
        {c.gem.ask}
      </p>
    </div>
  );
}

function Bye({ x, a }: { x: Ctx; a: Actions }) {
  const { r, c, lang, name, num, period } = x;
  const f = useFmt();
  const m = hero(r.main.heroId, lang);
  const peak = r.rank ? rankOf(r.rank.peak) : null;
  return (
    <div className="dl-yr-slide dl-yr-pad" style={{ paddingBottom: 48, gap: 14 }}>
      <Bg src={ART.doorman} cls="dl-yr-rays" pos="78% center" opacity={0.55} />
      <Shade bg="linear-gradient(to bottom, rgba(16,19,13,.6), rgba(16,19,13,.25) 35%, rgba(16,19,13,.92) 68%)" />
      <Kicker num={num}>{c.bye.label}</Kicker>
      <h2 className="dl-yr-slam d1 dl-yr-h" style={{ fontSize: 76, lineHeight: 0.92, marginTop: 10 }}>
        {c.bye.title}
      </h2>
      <div className="dl-yr-up d3 dl-yr-card">
        <div className="dl-yr-row" style={{ alignItems: "center", gap: 14 }}>
          <Sq h={m} size={60} radius={14} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span className="dl-yr-h dl-yr-ellipsis" style={{ fontSize: 32, lineHeight: 1 }}>
              {name}
            </span>
            <span className="dl-yr-cond dl-yr-caps" style={{ fontSize: 16, letterSpacing: "0.08em", color: SAND }}>
              {c.bye.main(c.periods[period], m.name)}
            </span>
          </div>
          {peak && <img src={peak.img} alt={rankLabel(peak, lang)} width={70} height={56} style={{ objectFit: "contain", flex: "none" }} />}
        </div>
        <div className="dl-yr-two" style={{ gap: "14px 16px" }}>
          <Stat v={f.int(r.total)} label={c.bye.matches} />
          <Stat v={f.int(r.wins)} label={c.bye.wins} />
          <Stat v={r.heroes.length} label={c.bye.heroes} />
          <Stat v={<span style={{ color: MINT }}>{f.mill(r.souls)}</span>} label={c.bye.souls} />
        </div>
      </div>
      <div className="dl-yr-up d4 dl-yr-row dl-yr-actions">
        <button type="button" className="dl-yr-btn" onClick={a.restart}>
          {c.bye.again}
        </button>
        <button type="button" className="dl-yr-btn is-main" onClick={a.onClose}>
          {c.bye.profile}
        </button>
      </div>
    </div>
  );
}
