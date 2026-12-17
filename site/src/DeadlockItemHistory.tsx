import { useEffect, useMemo, useState } from "react";
import type { Lang } from "./i18n";
import { text } from "./localized";
import { BRAWL_GAME_MODE, fetchMatch, fetchMatrix, type HistoryRow } from "./deadlockMatch";
import { itemImpact } from "./deadlockItemImpact";
import { damageModsOf, heroImg, heroName, itemOf } from "./deadlockReportData";
import { playerDamage } from "./deadlockSources";
import GameImg from "./GameImg";

/**
 * Tus objetos y habilidades, en el perfil (2026-12-17).
 *
 * Cuánto daño a héroes te dio cada objeto y cada habilidad, en promedio, en
 * tus últimas partidas: lo de la pestaña Daño de cada partida, juntado. Igual
 * que "Tu impacto, partida a partida", se calcula **a pedido** (la metadata y la
 * matriz de cada partida) y se guarda en el navegador.
 */

const BATCH = 10;
const KEY = (account: number) => `vg_itemdmg_v1:${account}`;

interface Saved {
  heroId: number;
  /** Daño total a héroes rivales. */
  dealt: number;
  /** [id, total, estimado] por objeto. */
  items: [number, number, number][];
  /** [clave, héroe, nombre en, nombre es, imagen, daño] por habilidad. */
  abilities: [string, number, string, string, string, number][];
}

function load(account: number): Record<string, Saved | null> {
  try {
    return JSON.parse(localStorage.getItem(KEY(account)) ?? "{}") as Record<string, Saved | null>;
  } catch {
    return {};
  }
}

function save(account: number, data: Record<string, Saved | null>) {
  try {
    localStorage.setItem(KEY(account), JSON.stringify(data));
  } catch {
    // Sin lugar: se recalcula la próxima vez.
  }
}

const COPY = {
  en: {
    title: "Your items and abilities",
    lead: "How much hero damage each item and ability gave you per match, on average, over your recent matches. Weapon damage and spirit items are estimated (≈): the share of your bullets or abilities that came from their bonus while you owned them.",
    first: (n: number) => `Measure my last ${n} matches`,
    more: (n: number) => `Measure ${n} more`,
    working: (d: number, n: number) => `Measuring… ${d} of ${n}`,
    weight: "Downloads two files per match from deadlock-api; it's saved in this browser.",
    over: (n: number) => `over ${n} ${n === 1 ? "match" : "matches"}`,
    items: "Items",
    abilities: "Abilities",
    perMatch: "per match",
    inMatches: (n: number) => `in ${n} ${n === 1 ? "match" : "matches"}`,
    share: (p: string) => `${p} of your damage`,
    note: "≈ = estimated. Level-up boons also add damage and aren't counted, so the real figure is a bit lower. Items whose bonus needs a condition (Close Quarters, Intensifying Magazine…) only count the damage they deal on their own.",
    none: "Nothing measured yet.",
  },
  es: {
    title: "Tus objetos y habilidades",
    lead: "Cuánto daño a héroes te dio cada objeto y cada habilidad por partida, en promedio, en tus últimas partidas. Los de daño de arma y espíritu son estimados (≈): la parte de tus balas o habilidades que salió de su bonus mientras los tenías.",
    first: (n: number) => `Medir mis últimas ${n} partidas`,
    more: (n: number) => `Medir ${n} más`,
    working: (d: number, n: number) => `Midiendo… ${d} de ${n}`,
    weight: "Baja dos archivos por partida de deadlock-api; se guarda en este navegador.",
    over: (n: number) => `en ${n} ${n === 1 ? "partida" : "partidas"}`,
    items: "Objetos",
    abilities: "Habilidades",
    perMatch: "por partida",
    inMatches: (n: number) => `en ${n} ${n === 1 ? "partida" : "partidas"}`,
    share: (p: string) => `${p} de tu daño`,
    note: "≈ = estimado. Las mejoras por nivel también suman daño y no se cuentan, así que la cifra real es algo menor. Los objetos cuyo bonus depende de una condición (Close Quarters, Intensifying Magazine…) sólo cuentan el daño que hacen por su cuenta.",
    none: "Todavía no hay nada medido.",
  },
};

export default function DeadlockItemHistory({ accountId, history, lang }: { accountId: number; history: HistoryRow[]; lang: Lang }) {
  const c = COPY[lang];
  const [saved, setSaved] = useState<Record<string, Saved | null>>({});
  const [working, setWorking] = useState<{ done: number; of: number } | null>(null);

  useEffect(() => setSaved(load(accountId)), [accountId]);

  const medibles = useMemo(
    () => history.filter((r) => r.gameMode !== BRAWL_GAME_MODE).sort((a, b) => b.startTime - a.startTime),
    [history]
  );
  const pendientes = medibles.filter((r) => !(String(r.matchId) in saved)).slice(0, BATCH);
  const hechas = medibles.map((r) => saved[String(r.matchId)]).filter((s): s is Saved => !!s);

  const calcular = async () => {
    const lote = pendientes;
    setWorking({ done: 0, of: lote.length });
    const next = { ...load(accountId) };
    for (let i = 0; i < lote.length; i++) {
      const r = lote[i];
      try {
        const [m, rows] = await Promise.all([fetchMatch(r.matchId), fetchMatrix(r.matchId)]);
        const yo = m.players.find((p) => p.accountId === accountId);
        if (yo) {
          const team = new Map(m.players.map((p) => [p.slot, p.team]));
          const d = playerDamage(rows, yo.slot, (a, b) => team.get(a) !== undefined && team.get(b) !== undefined && team.get(a) !== team.get(b));
          const imp = itemImpact(
            { purchases: yo.purchases, samples: yo.samples, durationS: m.durationS, gun: d.gun, ability: d.ability, direct: d.direct },
            damageModsOf
          );
          next[String(r.matchId)] = {
            heroId: yo.heroId,
            dealt: Math.round(d.total),
            items: imp.map((x) => [x.itemId, Math.round(x.total), Math.round(x.bonus)]),
            abilities: [...d.abilities.entries()].map(([k, { s, v }]) => [k, s[1], s[2], s[3], s[4], Math.round(v)]),
          };
        } else next[String(r.matchId)] = null;
      } catch {
        // Se la saltea esta vez; queda pendiente.
      }
      save(accountId, next);
      setSaved({ ...next });
      setWorking({ done: i + 1, of: lote.length });
    }
    setWorking(null);
  };

  const n = hechas.length;
  const dañoTotal = hechas.reduce((a, s) => a + s.dealt, 0);

  // Por objeto: el promedio en las partidas en que lo tuviste.
  const objetos = useMemo(() => {
    const m = new Map<number, { n: number; v: number; est: number }>();
    for (const s of hechas)
      for (const [id, v, est] of s.items) {
        const e = m.get(id) ?? { n: 0, v: 0, est: 0 };
        e.n++;
        e.v += v;
        e.est += est;
        m.set(id, e);
      }
    return [...m.entries()]
      .map(([id, e]) => ({ id, n: e.n, avg: e.v / e.n, est: e.est / e.n, sum: e.v }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, medibles]);

  const habilidades = useMemo(() => {
    const m = new Map<string, { hero: number; en: string; es: string; img: string; n: number; v: number }>();
    for (const s of hechas)
      for (const [k, hero, en, es, img, v] of s.abilities) {
        const e = m.get(k) ?? { hero, en, es, img, n: 0, v: 0 };
        e.n++;
        e.v += v;
        m.set(k, e);
      }
    return [...m.values()]
      .map((e) => ({ ...e, avg: e.v / e.n }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, medibles]);

  const fmt = (v: number) => Math.round(v).toLocaleString(lang);
  const pct = (v: number) => `${Math.round(v * 100)}${lang === "es" ? " %" : "%"}`;
  const SLOT: Record<string, string> = { weapon: "var(--dl-weapon)", vitality: "var(--dl-vitality)", spirit: "var(--dl-spirit)" };

  const fila = (key: string | number, img: string | null, name: string, sub: string, avg: number, est: number, max: number, color: string) => (
    <li className="dl-dmg-row" key={key}>
      {img ? (
        <GameImg src={img} alt="" width={28} height={28} loading="lazy" decoding="async" className="dl-dmg-icon" />
      ) : (
        <span className="dl-dmg-icon is-blank" aria-hidden="true" />
      )}
      <span className="dl-dmg-name">
        <span className="dl-dmg-label">{name}</span>
        <span className="dl-dmg-sub">{sub}</span>
      </span>
      <span className={`dl-dmg-bar${est > 0 ? " is-split" : ""}`} aria-hidden="true">
        {avg > est && <span style={{ width: `${((avg - est) / max) * 100}%`, background: color }} />}
        {est > 0 && <span className="is-est" style={{ width: `${Math.max(1.5, (est / max) * 100)}%`, color }} />}
      </span>
      <span className="dl-dmg-val">{`${est > avg - est ? "≈ " : ""}${fmt(avg)}`}</span>
    </li>
  );

  return (
    <section className="box dl-rep-block dl-itemh">
      <div className="box-head">
        <h2 className="box-title">{c.title}</h2>
      </div>
      <p className="detail-note">{c.lead}</p>

      {pendientes.length > 0 && (
        <p className="dl-imph-go">
          <button type="button" onClick={calcular} disabled={working !== null}>
            {working ? c.working(working.done, working.of) : n === 0 ? c.first(pendientes.length) : c.more(pendientes.length)}
          </button>
          <small>{c.weight}</small>
        </p>
      )}

      {n > 0 && (
        <>
          <p className="dl-itemh-over">{c.over(n)}</p>
          <div className="dl-dmg-flow">
            <div className="dl-dmg-stack">
              <h3 className="dl-dmg-subtitle">
                {c.items} <small>{c.perMatch}</small>
              </h3>
              <ol className="dl-dmg-list">
                {objetos.map((o) => {
                  const it = itemOf(o.id) as { name: { en: string; es: string }; img: string; slot: string } | null;
                  return fila(
                    o.id,
                    it?.img ?? null,
                    it ? text(it.name, lang, "") : String(o.id),
                    `${c.inMatches(o.n)} · ${c.share(pct(dañoTotal ? o.sum / dañoTotal : 0))}`,
                    o.avg,
                    o.est,
                    objetos[0].avg,
                    (it && SLOT[it.slot]) || "#8fd3c7"
                  );
                })}
              </ol>
            </div>
            <div className="dl-dmg-stack">
              <h3 className="dl-dmg-subtitle">
                {c.abilities} <small>{c.perMatch}</small>
              </h3>
              <ol className="dl-dmg-list">
                {habilidades.map((h) => {
                  const hn = heroName(h.hero);
                  return fila(
                    `${h.hero}|${h.en}`,
                    h.img || heroImg(h.hero),
                    lang === "es" ? h.es : h.en,
                    `${hn ? text(hn, lang, "") : ""} · ${c.inMatches(h.n)}`,
                    h.avg,
                    0,
                    habilidades[0].avg,
                    "var(--dl-spirit)"
                  );
                })}
              </ol>
            </div>
          </div>
          <p className="detail-note dl-dmg-foot">{c.note}</p>
        </>
      )}
    </section>
  );
}
