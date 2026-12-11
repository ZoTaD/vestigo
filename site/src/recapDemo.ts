/**
 * Modo demo del Recap 2026, para grabar el video de anuncio (ZoTaD, 2026-12-11).
 *
 * Usa los números de una cuenta real, pero nada que la identifique: el nombre
 * pasa a ser "Vestigo.gg" y el amuleto y la némesis llevan nombres inventados y
 * la cara de un héroe en vez de la foto de Steam. Muestra sólo algunas
 * pantallas, más rápido, para que el video no sea eterno.
 *
 * **Sólo existe en `npm run dev`**: en el build `import.meta.env.DEV` es
 * `false` y todo esto se va. Se prende entrando a cualquier página con `?demo`
 * y queda prendido en esa pestaña (sessionStorage), así sobrevive a la
 * navegación hasta el recap.
 */
import type { RecapSlide } from "./deadlockYearRecapData";

const CLAVE = "vg_recap_demo";

function prendido(): boolean {
  if (!import.meta.env.DEV || typeof window === "undefined") return false;
  try {
    if (new URLSearchParams(window.location.search).has("demo")) sessionStorage.setItem(CLAVE, "1");
    return sessionStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}

// `import.meta.env.DEV` va primero y suelto: en el build es `false` y el minificador borra el objeto entero.
export const RECAP_DEMO = import.meta.env.DEV && prendido()
  ? {
      name: "Vestigo.gg",
      /** Pantallas que entran en el video, en orden. */
      slides: ["intro", "year", "months", "main", "style", "ranked", "social", "bye"] as RecapSlide[],
      slideMs: 3400,
      // Héroes por id (los de la API): Lady Geist y Haze.
      amulet: { name: "SoulBanker", heroId: 11 },
      nemesis: { name: "pocket_main_77", heroId: 13 },
    }
  : null;
