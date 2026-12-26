/**
 * Qué archivos de publicaciones anteriores se conservan en `dist/assets` (2026-12-26).
 *
 * Cada publicación le cambia el nombre a casi todos los pedazos de JS y CSS (llevan un hash) y `wrangler deploy`
 * borra los que ya no están. Google baja el HTML de una página y vuelve por sus archivos horas o días después:
 * en 90 días, el 30 % de sus pedidos al sitio fueron 404 de `/assets/*.js` viejos. Con esto un archivo sigue
 * publicado `KEEP_DAYS` días después de la última publicación que lo usó.
 *
 * La memoria es un archivo del propio sitio, `/deploy-assets.json`: cada nombre con la fecha de la última
 * publicación que lo usó. Vive fuera de `/assets/` porque ahí todo se guarda un año como "immutable".
 *
 * Acá sólo las cuentas, para probarlas sin red (`test/keepAssets.test.ts`); lo que baja y escribe es
 * `scripts/keep-assets.mjs`.
 */
export const MANIFEST = "deploy-assets.json";
/** Cuánto sigue publicado un archivo que ya nadie usa. */
export const KEEP_DAYS = 14;
/** El tope de archivos de un Worker de Cloudflare (ver CLAUDE.md) y el aire que se le deja. */
export const FILE_LIMIT = 100_000;
export const FILE_MARGIN = 2_000;

const DAY_MS = 86_400_000;
/** Un nombre de archivo suelto: sin barras ni punto inicial, así nada de lo que diga el manifiesto sale de `assets/`. */
const SAFE_NAME = /^[\w-][\w.-]*$/;

/** Lo que dice un `deploy-assets.json`, o nada si no tiene la forma esperada. */
export function readManifest(json) {
  const files = json && typeof json === "object" && json.v === 1 && json.files;
  return files && typeof files === "object" && !Array.isArray(files) ? files : {};
}

/**
 * De lo publicado antes, qué se conserva: lo que la publicación nueva no trae, se usó hace `keepDays` o menos y
 * entra en el lugar que queda (`room`). Si no entra todo, se queda lo más reciente.
 */
export function planKeep({ current, previous, now, keepDays = KEEP_DAYS, room = Infinity }) {
  const cur = new Set(current);
  const dropped = { old: 0, noRoom: 0, invalid: 0 };
  const candidates = [];
  for (const [name, date] of Object.entries(previous)) {
    if (cur.has(name)) continue;
    const at = typeof date === "string" ? Date.parse(date) : NaN;
    if (!SAFE_NAME.test(name) || Number.isNaN(at)) dropped.invalid++;
    else if (now - at > keepDays * DAY_MS) dropped.old++;
    else candidates.push({ name, date, at });
  }
  candidates.sort((a, b) => b.at - a.at || (a.name < b.name ? -1 : 1));
  const fit = Math.max(0, Math.min(candidates.length, room));
  dropped.noRoom = candidates.length - fit;
  return { keep: candidates.slice(0, fit).map(({ name, date }) => ({ name, date })), dropped };
}

/** El manifiesto de esta publicación: lo suyo con la fecha de hoy, lo conservado con la fecha que traía. */
export function buildManifest({ current, kept, now }) {
  const stamp = new Date(now).toISOString();
  const files = {};
  for (const name of [...current].sort()) files[name] = stamp;
  for (const { name, date } of [...kept].sort((a, b) => (a.name < b.name ? -1 : 1))) files[name] = date;
  return { v: 1, files };
}
