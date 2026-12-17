import { useEffect, useMemo, useState, type ReactNode } from "react";
import { controlTable } from "./deadlockControl";
import type { Lang } from "./i18n";
import { text } from "./localized";
import { fetchMatrix, type MatchPlayer, type MatrixRow, type ParsedMatch, type SteamAccount } from "./deadlockMatch";
import { itemImpact } from "./deadlockItemImpact";
import { damageModsOf, heroImg, heroName, itemOf } from "./deadlockReportData";
import GameImg from "./GameImg";
import { resolve } from "./deadlockSources";

/**
 * La pestaña "Daño" de una partida: de dónde salió el daño de cada jugador,
 * habilidad por habilidad y objeto por objeto, a quién se lo hizo, qué lo
 * lastimó a él, cuánto curó, cuánto control metió y cuánto resistió.
 *
 * Va aparte del informe: es para mirar con lupa una partida, no para la nota.
 * La matriz se pide al abrir la pestaña (ver `fetchMatrix`).
 */


type Kind = "gun" | "head" | "ability" | "item" | "melee" | "other";
const KINDS: Kind[] = ["gun", "head", "ability", "item", "melee", "other"];

interface Label {
  kind: Kind;
  name: string;
  img: string | null;
  /** La ranura del objeto, para su color. */
  slot?: string;
  ultimate?: boolean;
}

const COPY = {
  en: {
    loading: "Loading the damage of this match…",
    error: "deadlock-api didn't send the damage breakdown for this match. Try again in a minute.",
    pick: "Whose damage",
    total: "Damage to heroes",
    mixTitle: "Where the damage came from",
    itemsTitle: "What each item added",
    itemsLead:
      "Damage each item dealt on its own, plus an estimate for weapon damage and spirit power items: the share of their bullets or abilities that came from that bonus while they owned it.",
    itemOwn: "Its own damage",
    itemWeapon: (n: string) => `≈ from +${n}% weapon damage`,
    itemSpirit: (n: string) => `≈ from +${n} spirit power`,
    itemBoth: "≈ from its weapon damage and spirit",
    itemAssumed: "≈ weapon damage, assuming half stacks",
    itemMix: (own: string, est: string) => `${own} own + ≈ ${est} from its stats`,
    itemNote: "≈ = estimated. Level-up boons also add damage and aren't counted, so the real figure is a bit lower. Items whose bonus needs a condition (Close Quarters, Intensifying Magazine…) only count the damage they deal on their own.",
    sourcesTitle: "Damage by ability and item",
    sourcesLead: "Everything this player did to enemy heroes, one row per source.",
    victimsTitle: "Who took it",
    takenTitle: "What hurt them most",
    takenLead: "The enemy abilities, guns and items that did the most damage to this player.",
    healTitle: "Healing",
    healSelf: "On themselves",
    healAllies: "On allies",
    ccTitle: "Crowd control on enemies",
    ccUnit: (s: string) => `${s} s`,
    mitTitle: "Damage resisted",
    preventedTitle: "Healing denied to enemies",
    ctrlTitle: "Crowd control of the match",
    ctrlLead: "Seconds of crowd control on enemies, weighted by type: a stun counts in full, a silence a bit more than half, a slow a quarter.",
    ctrlDealt: "Most applied",
    ctrlTaken: "Most absorbed",
    ctrlUnit: (s: string) => `${s} s`,
    matchTitle: "Biggest hitters of the match",
    matchLead: "The ten sources that did the most hero damage, all twelve players together.",
    none: "Nothing here in this match.",
    kinds: { gun: "Gun", head: "Headshots", ability: "Abilities", item: "Items", melee: "Melee", other: "Other" } as Record<Kind, string>,
    gun: "Gun",
    head: "Gun · headshots",
    melee: "Melee",
    ult: "Ultimate",
    other: "Other",
    share: (p: string) => `${p} of their damage`,
  },
  es: {
    loading: "Cargando el daño de esta partida…",
    error: "deadlock-api no mandó el detalle de daño de esta partida. Prueba de nuevo en un minuto.",
    pick: "El daño de",
    total: "Daño a héroes",
    mixTitle: "De dónde salió el daño",
    itemsTitle: "Lo que sumó cada objeto",
    itemsLead:
      "El daño que hizo cada objeto por su cuenta, más una estimación para los de daño de arma y poder espiritual: la parte de sus balas o habilidades que salió de ese bonus mientras lo tenía.",
    itemOwn: "Daño propio",
    itemWeapon: (n: string) => `≈ por +${n} % de daño de arma`,
    itemSpirit: (n: string) => `≈ por +${n} de poder espiritual`,
    itemBoth: "≈ por su daño de arma y su espíritu",
    itemAssumed: "≈ daño de arma, con media carga",
    itemMix: (own: string, est: string) => `${own} propio + ≈ ${est} por sus stats`,
    itemNote: "≈ = estimado. Las mejoras por nivel también suman daño y no se cuentan, así que la cifra real es algo menor. Los objetos cuyo bonus depende de una condición (Close Quarters, Intensifying Magazine…) sólo cuentan el daño que hacen por su cuenta.",
    sourcesTitle: "Daño por habilidad y objeto",
    sourcesLead: "Todo lo que este jugador les hizo a los héroes rivales, una fila por fuente.",
    victimsTitle: "A quién se lo hizo",
    takenTitle: "Lo que más lo lastimó",
    takenLead: "Las habilidades, armas y objetos rivales que más daño le hicieron a este jugador.",
    healTitle: "Curación",
    healSelf: "A sí mismo",
    healAllies: "A aliados",
    ccTitle: "Control a rivales",
    ccUnit: (s: string) => `${s} s`,
    mitTitle: "Daño resistido",
    preventedTitle: "Curación negada a rivales",
    ctrlTitle: "El control de la partida",
    ctrlLead: "Segundos de control a rivales, pesados por tipo: un aturdimiento cuenta entero, un silencio un poco más de la mitad y una ralentización un cuarto.",
    ctrlDealt: "Más aplicado",
    ctrlTaken: "Más absorbido",
    ctrlUnit: (s: string) => `${s} s`,
    matchTitle: "Lo que más pegó en la partida",
    matchLead: "Las diez fuentes que más daño a héroes hicieron, los doce jugadores juntos.",
    none: "Nada de esto en esta partida.",
    kinds: { gun: "Arma", head: "A la cabeza", ability: "Habilidades", item: "Objetos", melee: "Cuerpo a cuerpo", other: "Otros" } as Record<Kind, string>,
    gun: "Arma",
    head: "Arma · a la cabeza",
    melee: "Cuerpo a cuerpo",
    ult: "Definitiva",
    other: "Otros",
    share: (p: string) => `${p} de su daño`,
  },
};
type Copy = (typeof COPY)["en"];

/** El nombre legible de las fuentes de control y mitigación ("Citadel_Graph_CrowdControl_Stun"). */
const GRAPH: Record<string, { en: string; es: string }> = {
  Stun: { en: "Stun", es: "Aturdimiento" },
  Slow: { en: "Slow", es: "Ralentización" },
  Silence: { en: "Silence", es: "Silencio" },
  Root: { en: "Root", es: "Inmovilizado" },
  Immobilize: { en: "Immobilize", es: "Inmovilizado" },
  Disarm: { en: "Disarm", es: "Desarme" },
  Sleep: { en: "Sleep", es: "Sueño" },
  Knockdown: { en: "Knockdown", es: "Derribo" },
  Knockup: { en: "Knock-up", es: "Lanzamiento" },
  Fear: { en: "Fear", es: "Miedo" },
  Pull: { en: "Pull", es: "Atracción" },
  Tether: { en: "Tether", es: "Atadura" },
  DamageReduction: { en: "Damage reduction", es: "Reducción de daño" },
  ItemsAndAbilities: { en: "Items & abilities", es: "Objetos y habilidades" },
  BulletResist: { en: "Bullet resist", es: "Resistencia a balas" },
  SpiritResist: { en: "Spirit resist", es: "Resistencia espiritual" },
  MeleeResist: { en: "Melee resist", es: "Resistencia cuerpo a cuerpo" },
  Barrier: { en: "Barriers", es: "Barreras" },
  Immunity: { en: "Immunity", es: "Inmunidad" },
  Evasion: { en: "Evasion", es: "Evasión" },
};
const graphName = (source: string, lang: Lang): string => {
  const k = source.replace(/^Citadel_Graph_(CrowdControl|Mitigation)_/, "");
  return GRAPH[k]?.[lang] ?? k.replace(/([a-z])([A-Z])/g, "$1 $2");
};

const KIND_COLOR: Record<Kind, string> = {
  gun: "var(--dl-weapon)",
  head: "#ffc266",
  ability: "var(--dl-spirit)",
  item: "#8fd3c7",
  melee: "#d9cdb8",
  other: "var(--line-strong)",
};
const SLOT_COLOR: Record<string, string> = {
  weapon: "var(--dl-weapon)",
  vitality: "var(--dl-vitality)",
  spirit: "var(--dl-spirit)",
};

function labelOf(source: string, lang: Lang, c: Copy): Label {
  const s = resolve(source);
  if (!s) return { kind: "other", name: c.other, img: null };
  if (s[0] === "a") return { kind: "ability", name: lang === "es" ? s[3] : s[2], img: s[4] || null, ultimate: s[5] === 1 };
  if (s[0] === "g") return { kind: "gun", name: c.gun, img: heroImg(s[1]) };
  if (s[0] === "h") return { kind: "head", name: c.head, img: heroImg(s[1]) };
  if (s[0] === "m") return { kind: "melee", name: c.melee, img: heroImg(s[1]) };
  const it = itemOf(s[1]) as { name: { en: string; es: string }; img: string; slot: string } | null;
  if (!it) return { kind: "other", name: c.other, img: null };
  return { kind: "item", name: text(it.name, lang, ""), img: it.img, slot: it.slot };
}

const fmt = (v: number, lang: Lang) => Math.round(v).toLocaleString(lang);
const pct = (v: number, lang: Lang) =>
  `${(v * 100).toLocaleString(lang, { maximumFractionDigits: v < 0.1 ? 1 : 0 })}${lang === "es" ? " %" : "%"}`;

/** Suma por clave. */
function sumBy<T>(rows: T[], key: (r: T) => string, val: (r: T) => number): [string, number][] {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + val(r));
  return [...m.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
}

/** Suma por fuente ya resuelta: sub-partes y armas segundas se juntan con la suya. */
function agrupar(rows: MatrixRow[], lang: Lang, c: Copy): { l: Label; v: number }[] {
  const m = new Map<string, { l: Label; v: number }>();
  for (const r of rows) {
    const l = labelOf(r.source, lang, c);
    const k = `${l.kind}|${l.name}`;
    const e = m.get(k);
    if (e) e.v += r.value;
    else m.set(k, { l, v: r.value });
  }
  return [...m.values()].filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
}

/** Como `agrupar`, pero separado por quién la hizo. */
function porJugador(rows: MatrixRow[], lang: Lang, c: Copy): { from: number; l: Label; v: number }[] {
  const m = new Map<string, { from: number; l: Label; v: number }>();
  for (const r of rows) {
    const l = labelOf(r.source, lang, c);
    const k = `${r.from}|${l.kind}|${l.name}`;
    const e = m.get(k);
    if (e) e.v += r.value;
    else m.set(k, { from: r.from, l, v: r.value });
  }
  return [...m.values()].filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
}

/** Una fila de barra: ícono, nombre, barra proporcional al máximo y la cifra. */
function BarRow({
  img,
  name,
  sub,
  value,
  max,
  color,
  shown,
  estimated = 0,
}: {
  /** La parte estimada de `value`: va rayada al final de la barra. */
  estimated?: number;
  img: string | null;
  name: ReactNode;
  sub?: ReactNode;
  value: number;
  max: number;
  color: string;
  shown: string;
}) {
  return (
    <li className="dl-dmg-row">
      {img ? (
        <GameImg src={img} alt="" width={28} height={28} loading="lazy" decoding="async" className="dl-dmg-icon" />
      ) : (
        <span className="dl-dmg-icon is-blank" aria-hidden="true" />
      )}
      <span className="dl-dmg-name">
        <span className="dl-dmg-label">{name}</span>
        {sub && <span className="dl-dmg-sub">{sub}</span>}
      </span>
      <span className={`dl-dmg-bar${estimated > 0 ? " is-split" : ""}`} aria-hidden="true">
        {estimated > 0 ? (
          <>
            {value > estimated && <span style={{ width: `${((value - estimated) / max) * 100}%`, background: color }} />}
            <span className="is-est" style={{ width: `${Math.max(1.5, (estimated / max) * 100)}%`, color }} />
          </>
        ) : (
          <span style={{ width: `${Math.max(1.5, (value / max) * 100)}%`, background: color }} />
        )}
      </span>
      <span className="dl-dmg-val">{shown}</span>
    </li>
  );
}

export default function DeadlockMatchDamage({
  match,
  names,
  lang,
  focus,
}: {
  match: ParsedMatch;
  names: Map<number, SteamAccount>;
  lang: Lang;
  /** El jugador del informe, si se llegó desde un historial. */
  focus: number | null;
}) {
  const c = COPY[lang];
  const [rows, setRows] = useState<MatrixRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let vivo = true;
    setRows(null);
    setFailed(false);
    fetchMatrix(match.matchId).then(
      (r) => vivo && setRows(r),
      () => vivo && setFailed(true)
    );
    return () => {
      vivo = false;
    };
  }, [match.matchId]);

  const bySlot = useMemo(() => new Map(match.players.map((p) => [p.slot, p])), [match]);
  const enemigo = (a: number, b: number) => {
    const pa = bySlot.get(a);
    const pb = bySlot.get(b);
    return !!pa && !!pb && pa.team !== pb.team;
  };

  // Daño a héroes rivales de cada jugador, para elegir y para el selector.
  const dealt = useMemo(() => {
    const m = new Map<number, number>();
    for (const r of rows ?? []) if (r.stat === "damage" && enemigo(r.from, r.to)) m.set(r.from, (m.get(r.from) ?? 0) + r.value);
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, bySlot]);

  const masDaño = [...dealt.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? match.players[0]?.slot;
  const [sel, setSel] = useState<number | null>(null);
  const slot = sel ?? focus ?? masDaño;
  const p = bySlot.get(slot) ?? null;

  const heroe = (heroId: number) => {
    const n = heroName(heroId);
    return n ? text(n, lang, "") : String(heroId);
  };
  const nombre = (pl: MatchPlayer) => names.get(pl.accountId)?.name ?? heroe(pl.heroId);

  if (failed) return <p className="dl-notice">{c.error}</p>;
  if (!rows) return <p className="box-empty">{c.loading}</p>;

  const orden = [match.winningTeam === 1 ? 1 : 0, match.winningTeam === 1 ? 0 : 1];

  // ── Lo del jugador elegido ──
  const mios = rows.filter((r) => r.from === slot);
  const aHeroes = mios.filter((r) => r.stat === "damage" && enemigo(r.from, r.to));
  const total = aHeroes.reduce((a, r) => a + r.value, 0);
  // Agrupadas por lo que se ve (el sangrado de Serrated Knives va con Serrated Knives).
  const fuentes = agrupar(aHeroes, lang, c);
  const mezcla = KINDS.map((k) => ({ k, v: fuentes.filter((f) => f.l.kind === k).reduce((a, f) => a + f.v, 0) })).filter((x) => x.v > 0);
  const victimas = sumBy(aHeroes, (r) => String(r.to), (r) => r.value);

  // Lo que sumó cada objeto: lo anotado a su nombre más lo estimado por sus stats.
  const directo = new Map<number, number>();
  for (const r of aHeroes) {
    const s = resolve(r.source);
    if (s?.[0] === "i") directo.set(s[1], (directo.get(s[1]) ?? 0) + r.value);
  }
  const deTipo = (...ks: Kind[]) => fuentes.filter((f) => ks.includes(f.l.kind)).reduce((a, f) => a + f.v, 0);
  const aporte = p
    ? itemImpact(
        {
          purchases: p.purchases,
          samples: p.samples,
          durationS: match.durationS,
          gun: deTipo("gun", "head"),
          ability: deTipo("ability"),
          direct: directo,
        },
        damageModsOf
      ).slice(0, 12)
    : [];
  const subDe = (a: (typeof aporte)[number]) => {
    const n = (v?: number) => (v ?? 0).toLocaleString(lang);
    const m = damageModsOf(a.itemId);
    const est = a.assumed
      ? c.itemAssumed
      : a.via === "weapon"
        ? c.itemWeapon(n(m?.weapon))
        : a.via === "spirit"
          ? c.itemSpirit(n(m?.spirit))
          : c.itemBoth;
    if (a.direct > 0 && a.bonus > 0) return c.itemMix(fmt(a.direct, lang), fmt(a.bonus, lang));
    return a.bonus > 0 ? est : c.itemOwn;
  };

  const recibido = rows.filter((r) => r.stat === "damage" && r.to === slot && enemigo(r.from, r.to));
  const quienes = porJugador(recibido, lang, c).slice(0, 8);

  const curas = mios.filter((r) => r.stat === "healing" && r.to > 0 && !enemigo(r.from, r.to));
  const curaPropia = curas.filter((r) => r.to === slot).reduce((a, r) => a + r.value, 0);
  const curaAliados = curas.filter((r) => r.to !== slot).reduce((a, r) => a + r.value, 0);
  const curaFuentes = agrupar(curas, lang, c).slice(0, 6);

  const control = sumBy(mios.filter((r) => r.stat === "crowd_control" && enemigo(r.from, r.to)), (r) => r.source, (r) => r.value);
  const resistido = sumBy(mios.filter((r) => r.stat === "mitigated_by_source"), (r) => r.source, (r) => r.value);
  const negada = sumBy(mios.filter((r) => r.stat === "heal_prevented"), (r) => r.source, (r) => r.value);

  // ── Lo de toda la partida ──
  const top = porJugador(
    rows.filter((r) => r.stat === "damage" && enemigo(r.from, r.to)),
    lang,
    c
  ).slice(0, 10);

  const ctrl = controlTable(rows, (x) => bySlot.get(x)?.team);
  const ctrlDealt = [...ctrl].filter((l) => l.dealt > 0).sort((a, b) => b.dealt - a.dealt).slice(0, 6);
  const ctrlTaken = [...ctrl].filter((l) => l.absorbed > 0).sort((a, b) => b.absorbed - a.absorbed).slice(0, 6);
  const seg = (v: number) => c.ctrlUnit(v.toLocaleString(lang, { maximumFractionDigits: 1 }));
  const ctrlList = (ls: typeof ctrl, val: (l: (typeof ctrl)[number]) => number) => (
    <ol className="dl-dmg-list is-ranked">
      {ls.map((l) => {
        const e = bySlot.get(l.slot);
        return (
          <BarRow
            key={l.slot}
            img={e ? heroImg(e.heroId) ?? null : null}
            name={e ? heroe(e.heroId) : String(l.slot)}
            sub={e ? nombre(e) : undefined}
            value={val(l)}
            max={val(ls[0])}
            color="var(--accent)"
            shown={seg(val(l))}
          />
        );
      })}
    </ol>
  );

  const colorOf = (l: Label) => (l.kind === "item" && l.slot ? SLOT_COLOR[l.slot] ?? KIND_COLOR.item : KIND_COLOR[l.kind]);

  return (
    <section className="dl-dmg">
      {/* Selector: los doce, el ganador arriba, con su daño a héroes. */}
      <div className="dl-dmg-pick" role="group" aria-label={c.pick}>
        {orden.map((t) => (
          <div className={`dl-dmg-team ${t === 0 ? "is-amber" : "is-sapphire"}`} key={t}>
            {match.players
              .filter((pl) => pl.team === t)
              .map((pl) => (
                <button
                  key={pl.slot}
                  type="button"
                  className="dl-dmg-chip"
                  aria-pressed={pl.slot === slot}
                  onClick={() => setSel(pl.slot)}
                  title={nombre(pl)}
                >
                  <GameImg src={heroImg(pl.heroId) ?? ""} alt={heroe(pl.heroId)} width={36} height={36} loading="lazy" decoding="async" />
                  <span>{fmt(dealt.get(pl.slot) ?? 0, lang)}</span>
                </button>
              ))}
          </div>
        ))}
      </div>

      {p && (
        <>
          <header className="dl-dmg-head">
            <GameImg src={heroImg(p.heroId) ?? ""} alt="" width={56} height={56} decoding="async" />
            <div>
              <p className="dl-dmg-who">{nombre(p)}</p>
              <p className="dl-dmg-hero">{heroe(p.heroId)}</p>
            </div>
            <p className="dl-dmg-total">
              <b>{fmt(total, lang)}</b>
              <span>{c.total}</span>
            </p>
          </header>

          <div className="box dl-dmg-box">
            <h2 className="box-title">{c.mixTitle}</h2>
            {total > 0 ? (
              <>
                <div className="dl-dmg-mix" aria-hidden="true">
                  {mezcla.map((x) => (
                    <span key={x.k} style={{ width: `${(x.v / total) * 100}%`, background: KIND_COLOR[x.k] }} />
                  ))}
                </div>
                <ul className="dl-dmg-legend">
                  {mezcla.map((x) => (
                    <li key={x.k}>
                      <i style={{ background: KIND_COLOR[x.k] }} aria-hidden="true" />
                      {c.kinds[x.k]} <b>{pct(x.v / total, lang)}</b>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="box-empty">{c.none}</p>
            )}
          </div>

          {aporte.length > 0 && (
            <div className="box dl-dmg-box">
              <h2 className="box-title">{c.itemsTitle}</h2>
              <p className="detail-note">{c.itemsLead}</p>
              <ol className="dl-dmg-list is-ranked">
                {aporte.map((a) => {
                  const it = itemOf(a.itemId) as { name: { en: string; es: string }; img: string; slot: string } | null;
                  return (
                    <BarRow
                      key={a.itemId}
                      img={it?.img ?? null}
                      name={it ? text(it.name, lang, "") : c.other}
                      sub={subDe(a)}
                      value={a.total}
                      estimated={a.bonus}
                      max={aporte[0].total}
                      color={(it && SLOT_COLOR[it.slot]) || KIND_COLOR.item}
                      shown={`${a.bonus > a.direct ? "≈ " : ""}${fmt(a.total, lang)}`}
                    />
                  );
                })}
              </ol>
              <p className="detail-note dl-dmg-foot">{c.itemNote}</p>
            </div>
          )}

          {/* Las seis cajas en dos columnas. Cada una va a la columna más corta según
              cuántas filas tiene, así una lista larga no deja un hueco al lado de
              una corta (con columnas de CSS quedaban 2 de un lado y 4 del otro). */}
          {(() => {
            const cajas: { peso: number; nodo: ReactNode }[] = [
              { peso: 3 + fuentes.length, nodo: (
            <div className="box dl-dmg-box" key="fuentes">
              <h2 className="box-title">{c.sourcesTitle}</h2>
              <p className="detail-note">{c.sourcesLead}</p>
              {fuentes.length ? (
                <ul className="dl-dmg-list">
                  {fuentes.map((f, i) => (
                    <BarRow
                      key={i}
                      img={f.l.img}
                      name={f.l.name}
                      sub={f.l.ultimate ? `${c.ult} · ${c.share(pct(f.v / total, lang))}` : c.share(pct(f.v / total, lang))}
                      value={f.v}
                      max={fuentes[0].v}
                      color={colorOf(f.l)}
                      shown={fmt(f.v, lang)}
                    />
                  ))}
                </ul>
              ) : (
                <p className="box-empty">{c.none}</p>
              )}
            </div>
              ) },
              { peso: 2 + victimas.length, nodo: (
              <div className="box dl-dmg-box" key="victimas">
                <h2 className="box-title">{c.victimsTitle}</h2>
                {victimas.length ? (
                  <ul className="dl-dmg-list">
                    {victimas.map(([s, v]) => {
                      const e = bySlot.get(Number(s));
                      return e ? (
                        <BarRow
                          key={s}
                          img={heroImg(e.heroId)}
                          name={nombre(e)}
                          sub={heroe(e.heroId)}
                          value={v}
                          max={victimas[0][1]}
                          color={p.team === 0 ? "var(--lead-amber)" : "var(--lead-sapphire)"}
                          shown={fmt(v, lang)}
                        />
                      ) : null;
                    })}
                  </ul>
                ) : (
                  <p className="box-empty">{c.none}</p>
                )}
              </div>
              ) },
              { peso: 3 + quienes.length, nodo: (
              <div className="box dl-dmg-box" key="recibido">
                <h2 className="box-title">{c.takenTitle}</h2>
                <p className="detail-note">{c.takenLead}</p>
                {quienes.length ? (
                  <ul className="dl-dmg-list">
                    {quienes.map(({ from, l, v }) => {
                      const e = bySlot.get(from);
                      return (
                        <BarRow
                          key={`${from}|${l.name}`}
                          img={l.img}
                          name={l.name}
                          sub={e ? heroe(e.heroId) : undefined}
                          value={v}
                          max={quienes[0].v}
                          color={colorOf(l)}
                          shown={fmt(v, lang)}
                        />
                      );
                    })}
                  </ul>
                ) : (
                  <p className="box-empty">{c.none}</p>
                )}
              </div>
              ) },
              { peso: 3 + curaFuentes.length, nodo: (
            <div className="box dl-dmg-box" key="cura">
              <h2 className="box-title">{c.healTitle}</h2>
              <p className="dl-dmg-split">
                <span>
                  {c.healSelf} <b>{fmt(curaPropia, lang)}</b>
                </span>
                <span>
                  {c.healAllies} <b>{fmt(curaAliados, lang)}</b>
                </span>
              </p>
              {curaFuentes.length ? (
                <ul className="dl-dmg-list is-small">
                  {curaFuentes.map(({ l, v }) => (
                    <BarRow key={l.name} img={l.img} name={l.name} value={v} max={curaFuentes[0].v} color="var(--dl-vitality)" shown={fmt(v, lang)} />
                  ))}
                </ul>
              ) : (
                <p className="box-empty">{c.none}</p>
              )}
            </div>
              ) },
              { peso: 2 + Math.max(1, control.length), nodo: (
            <div className="box dl-dmg-box" key="control">
              <h2 className="box-title">{c.ccTitle}</h2>
              {control.length ? (
                <ul className="dl-dmg-list is-small">
                  {control.map(([s, v]) => (
                    <BarRow
                      key={s}
                      img={null}
                      name={graphName(s, lang)}
                      value={v}
                      max={control[0][1]}
                      color="var(--accent)"
                      shown={c.ccUnit((v / 1000).toLocaleString(lang, { maximumFractionDigits: 1 }))}
                    />
                  ))}
                </ul>
              ) : (
                <p className="box-empty">{c.none}</p>
              )}
            </div>
              ) },
              { peso: 2 + Math.max(1, resistido.length) + (negada.length ? 2 + negada.length : 0), nodo: (
            <div className="box dl-dmg-box" key="resistido">
              <h2 className="box-title">{c.mitTitle}</h2>
              {resistido.length ? (
                <ul className="dl-dmg-list is-small">
                  {resistido.map(([s, v]) => (
                    <BarRow
                      key={s}
                      img={s.startsWith("Citadel_Graph") ? null : labelOf(s, lang, c).img}
                      name={s.startsWith("Citadel_Graph") ? graphName(s, lang) : labelOf(s, lang, c).name}
                      value={v}
                      max={resistido[0][1]}
                      color="var(--text-dim)"
                      shown={fmt(v, lang)}
                    />
                  ))}
                </ul>
              ) : (
                <p className="box-empty">{c.none}</p>
              )}
              {negada.length > 0 && (
                <>
                  <h3 className="dl-dmg-h3">{c.preventedTitle}</h3>
                  <ul className="dl-dmg-list is-small">
                    {negada.map(([s, v]) => {
                      const l = labelOf(s, lang, c);
                      return <BarRow key={s} img={l.img} name={l.name} value={v} max={negada[0][1]} color="var(--bad)" shown={fmt(v, lang)} />;
                    })}
                  </ul>
                </>
              )}
            </div>
              ) },
            ];
            const cols: ReactNode[][] = [[], []];
            const alto = [0, 0];
            for (const k of cajas) {
              const i = alto[0] <= alto[1] ? 0 : 1;
              cols[i].push(k.nodo);
              alto[i] += k.peso;
            }
            return (
              <div className="dl-dmg-flow">
                {cols.map((col, i) => (
                  <div className="dl-dmg-stack" key={i}>
                    {col}
                  </div>
                ))}
              </div>
            );
          })()}
        </>
      )}

      {(ctrlDealt.length > 0 || ctrlTaken.length > 0) && (
        <div className="box dl-dmg-box">
          <h2 className="box-title">{c.ctrlTitle}</h2>
          <p className="detail-note">{c.ctrlLead}</p>
          <div className="dl-dmg-flow">
            <div className="dl-dmg-stack">
              <h3 className="dl-dmg-subtitle">{c.ctrlDealt}</h3>
              {ctrlList(ctrlDealt, (l) => l.dealt)}
            </div>
            <div className="dl-dmg-stack">
              <h3 className="dl-dmg-subtitle">{c.ctrlTaken}</h3>
              {ctrlList(ctrlTaken, (l) => l.absorbed)}
            </div>
          </div>
        </div>
      )}

      <div className="box dl-dmg-box">
        <h2 className="box-title">{c.matchTitle}</h2>
        <p className="detail-note">{c.matchLead}</p>
        <ol className="dl-dmg-list is-ranked">
          {top.map(({ from, l, v }) => {
            const e = bySlot.get(from);
            return (
              <BarRow
                key={`${from}|${l.name}`}
                img={l.img}
                name={l.name}
                sub={e ? `${heroe(e.heroId)} · ${nombre(e)}` : undefined}
                value={v}
                max={top[0].v}
                color={colorOf(l)}
                shown={fmt(v, lang)}
              />
            );
          })}
        </ol>
      </div>
    </section>
  );
}
