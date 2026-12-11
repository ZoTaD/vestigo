// Los promedios contra los que el Recap 2026 mide el estilo de juego de cada
// jugador: por héroe, sobre las partidas 6v6 del año (todos los rangos).
//
// Por héroe y no por rango (ZoTaD, 2026-12-11): contra el promedio general,
// quien juega un héroe que cura "curaba mucho" y quien juega uno de balas
// "apuntaba a la cabeza", aunque lo hicieran igual que cualquiera con ese
// héroe. Cada partida se compara con las de su héroe: cuántos desvíos (std)
// arriba o abajo del promedio quedó.
//
// La consulta de deadlock-api tarda unos segundos por héroe y a veces corta con
// 504, así que se calcula una vez acá y se publica como archivo. Correr de nuevo
// sólo si cambia la ventana del año (RECAP_FROM/RECAP_TO en
// site/src/deadlockYearRecapData.ts) o sale un héroe nuevo.
//
//   node scripts/recap-baselines.mjs
import { writeFileSync } from "node:fs";

const API = "https://api.deadlock-api.com/v1";
// 1/1/2026 → 1/12/2026, hora de Argentina (UTC-3): el año del recap.
const FROM = Date.UTC(2026, 0, 1, 3) / 1000;
const TO = Date.UTC(2026, 11, 1, 3) / 1000;
// Los rasgos de STYLE_KEYS (site/src/deadlockYearRecapData.ts), con el nombre que les da la API.
const KEYS = [
  "player_healing_per_min",
  "teammate_healing",
  "player_damage_taken_per_min",
  "player_damage_per_min",
  "boss_damage_per_min",
  "neutral_damage_per_min",
  "crit_shot_rate",
  "accuracy",
  "assists",
  "kills",
  "deaths",
  "net_worth_per_min",
  "denies",
];

async function pedir(path) {
  for (let intento = 1; intento <= 4; intento++) {
    const res = await fetch(`${API}${path}`, { headers: { "user-agent": "vestigo-recap" } });
    if (res.ok) return res.json();
    console.warn(`  HTTP ${res.status}, intento ${intento}`);
    await new Promise((r) => setTimeout(r, 5000 * intento));
  }
  throw new Error("la API no contestó");
}

const r3 = (v) => Math.round(v * 1000) / 1000;

async function heroe(id) {
  // Con tope de partidas: sin él, los héroes más jugados cortan con 504. 30 mil alcanzan.
  const q = new URLSearchParams({ game_mode: "normal", hero_ids: String(id), min_unix_timestamp: String(FROM), max_unix_timestamp: String(TO), max_matches: "30000" });
  const m = await pedir(`/analytics/player-stats/metrics?${q}`);
  // [promedio, desvío] de cada rasgo.
  return Object.fromEntries(KEYS.filter((k) => m[k]).map((k) => [k, [r3(m[k].avg), r3(m[k].std)]]));
}

// Los héroes del sitio (los de la tier list), no un pedido aparte: el listado de la API cambió de lugar.
const { default: lista } = await import("../../games/deadlock/data/heroes.json", { with: { type: "json" } });
const heroes = lista.heroes.map((h) => ({ id: h.heroId, name: String(h.heroId) }));
const out = { from: FROM, to: TO, generatedAt: new Date().toISOString(), heroes: {} };
for (const h of heroes) {
  process.stdout.write(`${h.name} `);
  try {
    out.heroes[h.id] = await heroe(h.id);
  } catch (e) {
    console.warn(`\n  ${h.name}: ${e.message}`);
  }
}
const dest = new URL("../../games/deadlock/data/recap-2026-baselines.json", import.meta.url);
writeFileSync(dest, JSON.stringify(out) + "\n");
console.log("\nlisto:", Object.keys(out.heroes).length, "héroes →", dest.pathname);
