/**
 * Qué es cada fuente de la matriz de daño de una partida.
 *
 * La matriz (`include_player_damage_matrix` en `/v1/matches/metadata`) nombra
 * las fuentes por su nombre interno: `citadel_ability_tengu_urn`,
 * `upgrade_chain_lightning`, `citadel_weapon_tengu_set_crit`. La pestaña
 * "Daño" de la partida necesita saber qué es cada una y cómo se llama.
 *
 * - Habilidad: nombre (en/es) e ícono salen de `hero-kit/<héroe>.json`, que ya
 *   está traducido; el cruce es por id.
 * - Objeto: sólo el id; nombre e ícono están en `catalog.json`.
 * - Arma y melee: el héroe. `_crit` es el daño de los tiros a la cabeza.
 *
 * Lo que no cruza (jefes, tropas, efectos sueltos) no se escribe: la pestaña
 * lo suma en "Otros". Las sub-partes (`citadel_ability_shiv_dagger_dot`, el
 * sangrado de Serrated Knives) no son assets: la pestaña las resuelve por
 * prefijo, sacando `_algo` del final hasta dar con una conocida. Medido sobre
 * 20 mil partidas del 2026-12-09: sin nombre queda el 0,03 % del daño.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DATA = join(import.meta.dirname, "../../data");
const ASSETS = "https://api.deadlock-api.com/v1/assets/items";

interface Asset {
  id: number;
  class_name?: string;
  type?: string;
  hero?: number;
  name?: string;
  image_webp?: string;
  image?: string;
  ability_type?: string;
}
interface KitAbility {
  id: number;
  name: string;
  img?: string;
  ultimate?: boolean;
}

/** [tipo, id del objeto o héroe, ...]: tupla corta, el archivo baja con la pestaña. */
type Source =
  | ["a", number, string, string, string, 0 | 1] // habilidad: héroe, en, es, ícono, definitiva
  | ["g", number] // arma (cuerpo)
  | ["h", number] // arma (cabeza)
  | ["m", number] // melee
  | ["i", number]; // objeto: id

const kit = new Map<number, { hero: number; en: KitAbility; es?: KitAbility }>();
for (const f of readdirSync(join(DATA, "hero-kit"))) {
  const k = JSON.parse(readFileSync(join(DATA, "hero-kit", f), "utf8")) as {
    heroId: number;
    abilities: Record<string, KitAbility[]>;
  };
  const es = new Map((k.abilities.es ?? []).map((a) => [a.id, a]));
  for (const a of k.abilities.en ?? []) kit.set(a.id, { hero: k.heroId, en: a, es: es.get(a.id) });
}

const catalog = JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")) as { items: Record<string, unknown> };

const res = await fetch(ASSETS);
if (!res.ok) throw new Error(`assets: HTTP ${res.status}`);
const assets = (await res.json()) as Asset[];

// Las armas segundas (la ballesta de Paradox, las garras de Silver) no traen héroe:
// se toma el del arma principal con el mismo nombre en clave (`citadel_weapon_priest_…`).
const claveHeroe = new Map<string, number>();
for (const a of assets) {
  const m = a.type === "weapon" && a.hero ? /^citadel_weapon_([a-z]+)_/.exec(a.class_name ?? "") : null;
  if (m) claveHeroe.set(m[1], a.hero!);
}
for (const a of assets) {
  const m = a.type === "weapon" && !a.hero ? /^citadel_weapon_([a-z]+)_/.exec(a.class_name ?? "") : null;
  if (m && claveHeroe.has(m[1])) a.hero = claveHeroe.get(m[1]);
}

const out: Record<string, Source> = {};
for (const a of assets) {
  const c = a.class_name;
  if (!c) continue;
  if (a.type === "upgrade") {
    if (catalog.items[String(a.id)]) out[c] = ["i", a.id];
    continue;
  }
  // Toda arma de héroe, no sólo las `_set`: Paradox tiene `_crossbow`, Silver `_rifle` y `_claws`.
  if (a.type === "weapon" && a.hero) {
    out[c] = ["g", a.hero];
    out[`${c}_crit`] = ["h", a.hero];
    continue;
  }
  if (a.type !== "ability") continue;
  if (/^citadel_ability_melee_|^ability_melee_/.test(c) && a.hero) {
    out[c] = ["m", a.hero];
    continue;
  }
  const k = kit.get(a.id);
  if (k) out[c] = ["a", k.hero, k.en.name, k.es?.name ?? k.en.name, k.en.img ?? "", k.en.ultimate ? 1 : 0];
  // Las del héroe que el kit no lista (el arma del familiar de Doorman, etc.): el nombre del asset.
  else if (a.hero && a.name && a.ability_type !== "innate")
    out[c] = ["a", a.hero, a.name, a.name, a.image_webp ?? a.image ?? "", a.ability_type === "ultimate" ? 1 : 0];
}

const cuenta = { a: 0, g: 0, h: 0, m: 0, i: 0 };
for (const s of Object.values(out)) cuenta[s[0]]++;
console.log("fuentes", cuenta);
if (cuenta.a < 100 || cuenta.i < 100) throw new Error("faltan fuentes: no se escribe");

writeFileSync(join(DATA, "damage-sources.json"), JSON.stringify(out));
