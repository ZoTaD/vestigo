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

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(SITE, "dist");
const API = "https://vestigo-api.vestigo-gg.workers.dev";

if (!existsSync(DIST)) {
  console.error("cloudflare: no hay dist/. Corré `npm run build` antes.");
  process.exit(1);
}

const toml = readFileSync(join(SITE, "..", "netlify.toml"), "utf-8");

/** Los bloques `[[redirects]]` / `[[headers]]` de netlify.toml, en orden. Alcanza con esto: el archivo es plano. */
const blocks = (kind) =>
  toml
    .split(/^\s*\[\[/m)
    .filter((b) => b.startsWith(`${kind}]]`))
    .map((b) => b.replace(/^\s*#.*$/gm, ""));
const field = (block, name) => block.match(new RegExp(`^\\s*${name}\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"`, "m"))?.[1];

/** Reglas en el orden en que las mira Netlify: primero `_redirects`, después netlify.toml. */
const rules = [];
const redirectsFile = join(DIST, "_redirects");
if (existsSync(redirectsFile)) {
  for (const line of readFileSync(redirectsFile, "utf-8").split("\n")) {
    const [from, to, code = "301"] = line.trim().split(/\s+/);
    if (!from || from.startsWith("#") || !to) continue;
    rules.push({ from, to, status: Number(code.replace("!", "")) });
  }
}
let skipped = 0;
for (const b of blocks("redirects")) {
  const from = field(b, "from");
  const to = field(b, "to");
  const status = Number(b.match(/^\s*status\s*=\s*(\d+)/m)?.[1] ?? 301);
  if (!from || !to) continue;
  // La API la atiende el Worker antes de mirar archivos (`run_worker_first`), y el 404 final es lo que hace cuando
  // ninguna regla coincide.
  if (to.startsWith(API) || from === "/*") {
    skipped++;
    continue;
  }
  rules.push({ from, to, status });
}

/** Las cabeceras: `/*` también las pone el Worker en lo que contesta él (los `_headers` sólo tocan archivos). */
const headerRules = blocks("headers").map((b) => {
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
