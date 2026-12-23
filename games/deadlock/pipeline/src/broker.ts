import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildDetail, unidad, type ItemDetail } from "./catalog";

/**
 * Los objetos navideños del Broker (22/12/2026), listos para la página.
 *
 *   python games/deadlock/tools/broker.py intermedio.json
 *   npm run build:broker -- intermedio.json
 *
 * Van aparte del catálogo: no se compran con almas ni están en la tienda, y
 * cuando el evento termine el catálogo no tiene que enterarse.
 */

type RawItem = Parameters<typeof buildDetail>[0] & { class_name: string; image: string };
type RawProp = NonNullable<RawItem["properties"]>[string] & { prefix?: string; disable_value?: string };
type Slot = "weapon" | "vitality" | "spirit";

export interface RawBroker {
  items: {
    en: RawItem;
    es: RawItem;
    tier: number;
    excluded: string[];
    noBrawl: boolean;
    onePerTeam: boolean;
    trailingOnly: boolean;
    weight: number;
    disabledHeroes: string[];
    brawl: Record<string, string>;
  }[];
  penalties: { key: string; weight: number; effects: number[][] }[];
}

export interface BrokerItem {
  slug: string;
  name: { en: string; es: string };
  tier: 1 | 2 | 3 | 4;
  slot: Slot;
  img: string;
  active?: true;
  imbue?: true;
  /** Contras que a este objeto no le pueden tocar. */
  excluded: string[];
  noBrawl?: true;
  onePerTeam?: true;
  trailingOnly?: true;
  /** Se ofrece menos seguido que el resto de su nivel. */
  rare?: true;
  disabledHeroes: number[];
  /** Los números que cambian en Street Brawl. */
  brawl: { en: string; es: string; from: string; to: string }[];
  detail: { en: ItemDetail; es: ItemDetail };
}

export interface BrokerData {
  /** El valor de cada contra en los niveles 1 a 4; `null` si en ese nivel no va. */
  penalties: { key: string; weight: number; values: (number | null)[] }[];
  items: BrokerItem[];
}

const HEROES: Record<string, number> = { hero_drifter: 64, hero_necro: 76, hero_deadpack: 78 };

/** La marca con la que un salto de línea doble del juego atraviesa `parseLoc`, que colapsa los espacios. */
const PARRAFO = "¶";

export const slugDe = (name: string): string =>
  name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Erratas y huecos de la traducción del juego, corregidos sólo para la página:
 * se cambia lo que está mal escrito o dice otra cosa que el inglés.
 */
const ARREGLOS_ES: [string, string][] = [
  ["os tocan a ti", "te tocan a ti"],
  ["estrellapasa", "estrella pasa"],
  ["un campazo", "un campanazo"],
  ["tortolas", "tórtolas"],
  ["Rompelos", "Rómpelos"],
  ["máx..", "máx."],
  ["durante corto momento", "durante un corto momento"],
  ["Después de breve retraso", "Después de un breve retraso"],
  ["Si contrataca tu", "Si contratacan tu"],
  ["que puede cambiar por un poco de Espíritu", "que solo le da un poco de Espíritu"],
];
const ETIQUETAS_ES: Record<string, string> = {
  ColdBuildUpBonusPercent: "Acumulación extra en enemigos con frío",
  BulletBlowAwayChance: "Probabilidad de desviar balas",
  SpiritResistPerSecond: "Resistencia espiritual por segundo adentro",
  CrashDuration: "Duración del bajón",
  BellRingTime: "Duración del campaneo",
};

/** El valor con el signo que le pone la tarjeta del juego: "+25%", "−35%". */
export function conSigno(p: RawProp): string {
  const v = String(p.value).trim();
  const n = parseFloat(v);
  if (n < 0) return v.replace("-", "−");
  if (n > 0 && (p.prefix === "+" || p.prefix === "{s:sign}") && !v.startsWith("+")) return `+${v}`;
  // La lentitud la firma la página por su ícono (`signed` en DeadlockItemCard).
  if (n > 0 && p.prefix === "-" && p.css_class !== "slow") return `−${v}`;
  return v;
}

const OTRA_RECARGA = "otra_recarga";

/** Las stats de la ficha: con signo, y sin las que valen 0 (el juego no las muestra). */
function preparar(i: RawItem, en: RawItem, lang: "en" | "es"): RawItem {
  const properties = Object.fromEntries(
    Object.entries(i.properties ?? {})
      .filter(([, p]) => parseFloat(String(p.value)) !== 0)
      .map(([k, p]) => [
        k,
        {
          ...p,
          label: (lang === "es" && ETIQUETAS_ES[k]) || p.label,
          // El signo sale siempre del inglés: en español faltan algunos.
          value: conSigno({ ...p, prefix: (en.properties?.[k] as RawProp | undefined)?.prefix }),
          // A la pastilla de recarga va sólo la del objeto; "corta 60 % la definitiva" es una stat.
          ...(p.css_class === "cooldown" && k !== "AbilityCooldown" ? { css_class: OTRA_RECARGA } : {}),
          // Un tope de velocidad no es una lentitud: con ese ícono saldría en negativo.
          ...(k === "MoveSpeedMax" ? { css_class: "move_speed" } : {}),
        },
      ])
  );
  const tooltip_sections = i.tooltip_sections?.map((s) => ({
    ...s,
    section_attributes: s.section_attributes?.map((a) => ({
      ...a,
      loc_string: (lang === "es" ? ARREGLOS_ES : [])
        .reduce((t, [mal, bien]) => t.replaceAll(mal, bien), a.loc_string ?? "")
        .replace(/(<br\s*\/?>\s*)+/gi, PARRAFO),
    })),
  }));
  return { ...i, properties, tooltip_sections };
}

function ficha(i: RawItem, en: RawItem, lang: "en" | "es"): ItemDetail {
  const d = buildDetail(preparar(i, en, lang));
  for (const s of d.sections)
    for (const b of s.blocks) {
      for (const st of [...b.stats, ...b.boxed]) if (st.icon === OTRA_RECARGA) st.icon = "cooldown";
      for (const sp of b.text) sp.t = sp.t.replace(/ *¶ */g, "\n\n");
      const z = b.text.at(-1);
      if (z) z.t = z.t.replace(/\n+$/, "");
      b.text = b.text.filter((sp) => sp.t !== "");
    }
  return d;
}

export function buildBroker(raw: RawBroker): BrokerData {
  const items = raw.items.map((r): BrokerItem => {
    const heroes = r.disabledHeroes.map((h) => {
      if (!HEROES[h]) throw new Error(`héroe sin id: ${h}`);
      return HEROES[h];
    });
    return {
      slug: slugDe(r.en.name),
      name: { en: r.en.name, es: r.es.name },
      tier: r.tier as BrokerItem["tier"],
      slot: r.en.item_slot_type as Slot,
      img: `/deadlock/game/broker-xmas-2026/${r.en.image.split("/").pop()!.replace(".png", ".webp")}`,
      ...(r.en.is_active_item ? { active: true as const } : {}),
      ...(r.en.imbue ? { imbue: true as const } : {}),
      excluded: r.excluded,
      ...(r.noBrawl ? { noBrawl: true as const } : {}),
      ...(r.onePerTeam ? { onePerTeam: true as const } : {}),
      ...(r.trailingOnly ? { trailingOnly: true as const } : {}),
      ...(r.weight < 1 ? { rare: true as const } : {}),
      disabledHeroes: heroes,
      brawl: r.noBrawl ? [] : Object.entries(r.brawl).flatMap(([k, to]) => {
        const p = r.en.properties?.[k];
        // Sólo lo que la ficha muestra.
        if (!p?.label || !JSON.stringify(r.en.tooltip_sections).includes(`"${k}"`)) return [];
        const con = (v: string) => { const u = unidad(v, p.postfix); return `${u.value}${u.unit}`; };
        return [{ en: p.label, es: r.es.properties?.[k]?.label ?? p.label, from: con(String(p.value)), to: con(to) }];
      }),
      detail: { en: ficha(r.en, r.en, "en"), es: ficha(r.es, r.en, "es") },
    };
  });
  const orden: Slot[] = ["weapon", "vitality", "spirit"];
  items.sort((a, b) => a.tier - b.tier || orden.indexOf(a.slot) - orden.indexOf(b.slot) || a.name.en.localeCompare(b.name.en));
  return {
    penalties: raw.penalties.map((p) => {
      // La stamina son dos efectos: recuperación en los niveles 1 a 3 y una carga entera en el 4.
      if (p.key === "Stamina") {
        const [carga, recuperacion] = p.effects;
        return { key: "Stamina", weight: p.weight, values: recuperacion.map((v, i) => v || carga[i] || null) };
      }
      return { key: p.key, weight: p.weight, values: p.effects[0].map((v) => v || null) };
    }),
    items,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = buildBroker(JSON.parse(readFileSync(process.argv[2], "utf8")) as RawBroker);
  if (data.items.length !== 67 || new Set(data.items.map((i) => i.slug)).size !== 67)
    throw new Error(`esperaba 67 objetos distintos y hay ${data.items.length}`);
  writeFileSync("../data/broker-xmas-2026.json", JSON.stringify(data));
  console.log(`${data.items.length} objetos y ${data.penalties.length} contras → ../data/broker-xmas-2026.json`);
}
