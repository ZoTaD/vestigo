import type { Game } from "./Nav";

/** Las categorías en las que se reparten los juegos, en el menú de la barra y en la portada. */
export type GameGroup = "survival" | "shooters" | "rts";

/**
 * Qué juego va en qué categoría y en qué orden (2026-10-12). Un juego nuevo se suma acá y a `GAME_LOGOS`, y aparece
 * solo en el menú "Games" de la barra; en la portada además hay que escribirle el panel.
 *
 * Rust y Terraria no están desde el 2026-11-02: quedaron congelados (sin actualizar), para dejar tres survival. Sus páginas siguen publicadas y en el sitemap,
 * así lo que Google ya conoce no da 404, pero no se ofrece en el menú ni en la portada. Para volver a mostrarlo, va
 * de nuevo acá y en `Home.tsx` (ver el historial de git).
 *
 * PoE2, Diablo II y Warframe (la categoría ARPG) salieron del sitio el 2026-12-11: sus direcciones van con 301 a la
 * portada (`netlify.toml`).
 */
/**
 * Age of Empires II sale oculto (2026-11-26): publicado para que el colector diario junte partidas antes de anunciarlo,
 * pero fuera del menú, de la portada, del menú de la cuenta y del sitemap. Para mostrarlo, esto va en `false`.
 */
export const AOE2_OCULTO = false;

export const GAME_GROUPS: { id: GameGroup; games: Game[] }[] = [
  { id: "survival", games: ["valheim", "zomboid", "stardew"] },
  { id: "shooters", games: ["deadlock", "cs2"] },
  // RTS (2026-11-04): el género nuevo arranca con Company of Heroes 3.
  { id: "rts", games: AOE2_OCULTO ? ["coh3"] : ["coh3", "aoe2"] },
];

/**
 * El logo de cada juego en el menú (2026-10-26): `public/logos/<juego>.png`, sólo la forma (un canal alfa) para que
 * el CSS lo pinte del color del texto, como hace Mobalytics. Ancho y alto a 1x (el PNG está a 2x): todos ocupan la
 * misma superficie, así un logo ancho como el de Deadlock no se come a uno alto como el de Zomboid. Los arma
 * `scripts/game_logos.py`, que imprime estos números.
 */
export const GAME_LOGOS: Record<Game, [w: number, h: number]> = {
  deadlock: [123, 28],
  valheim: [95, 36],
  zomboid: [61, 40],
  stardew: [86, 39],
  rust: [119, 29],
  terraria: [121, 28],
  cs2: [88, 34],
  coh3: [66, 40],
  aoe2: [59, 40],
};

/** El archivo del logo de un juego en `public/logos/`. */
export const logoFile = (game: Game): string => `${game}.png`;
