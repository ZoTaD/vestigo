#!/usr/bin/env node
/**
 * Prepara `dist/` para publicarlo en Cloudflare (2026-12-02, mudanza desde Netlify).
 *
 * Las reglas siguen escritas en `netlify.toml` y en el `_redirects` que arma Vite: una sola fuente para los dos
 * servidores mientras dure la mudanza. Esto las traduce a lo que entiende el Worker `vestigo-site` (`worker/`):
 *
 *  - Las redirecciones van a `worker/rules.json`, no a un `_redirects` de Cloudflare. Allá una regla se aplica aunque
 *    exista el archivo, y acá muchas son "sólo si no hay archivo" (`/deadlock/*` → `/en/deadlock/:splat`, con los
 *    íconos viviendo en `/deadlock/game/...`). El Worker sólo corre cuando no hay archivo, que es justo eso.
 *  - Las cabeceras van a `dist/_headers`, que Cloudflare aplica a los archivos.
 *  - El `_redirects` de Netlify se borra de `dist/` (ya está en `rules.json`): Cloudflare lo leería y aplicaría sus
 *    reglas aunque exista el archivo, y `.assetsignore` no alcanza para que no lo lea. Por eso esto corre después de
 *    publicar en Netlify.
 *
 * Uso: `node scripts/cloudflare.mjs`, después de `npm run build`. Sin dependencias.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { blocks, field, redirectRules } from "./redirectRules.mjs";

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(SITE, "dist");

if (!existsSync(DIST)) {
  console.error("cloudflare: no hay dist/. Corré `npm run build` antes.");
  process.exit(1);
}

const toml = readFileSync(join(SITE, "..", "netlify.toml"), "utf-8");

const redirectsFile = join(DIST, "_redirects");
const { rules, skipped } = redirectRules(toml, existsSync(redirectsFile) ? readFileSync(redirectsFile, "utf-8") : "");

/** Las cabeceras: `/*` también las pone el Worker en lo que contesta él (los `_headers` sólo tocan archivos). */
const headerRules = blocks(toml, "headers").map((b) => {
  const path = field(b, "for");
  const values = {};
  const body = b.split(/\[headers\.values\]/)[1] ?? "";
  for (const m of body.matchAll(/^\s*([A-Za-z-]+)\s*=\s*"((?:[^"\\]|\\.)*)"/gm)) values[m[1]] = m[2].replace(/\\"/g, '"');
  return { path, values };
});
if (headerRules.length > 100) throw new Error(`cloudflare: ${headerRules.length} reglas de cabeceras, el tope es 100`);

writeFileSync(
  join(DIST, "_headers"),
  headerRules.map((r) => [r.path, ...Object.entries(r.values).map(([k, v]) => `  ${k}: ${v}`)].join("\n")).join("\n\n") + "\n",
);
rmSync(redirectsFile, { force: true });
const global = headerRules.find((r) => r.path === "/*")?.values ?? {};
writeFileSync(join(SITE, "worker", "rules.json"), JSON.stringify({ rules, headers: global }));

console.log(`cloudflare: ${rules.length} redirecciones (${skipped} quedan en el Worker), ${headerRules.length} reglas de cabeceras.`);
