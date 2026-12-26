#!/usr/bin/env node
/**
 * Baja del sitio publicado los archivos de `/assets/` que esta publicación ya no trae y los deja en `dist/assets`,
 * para que sigan contestando unos días (ver `keepAssets.mjs`). Corre después de `npm run build` y antes de
 * `wrangler deploy`.
 *
 * Nunca frena una publicación: si el sitio no contesta o un archivo no baja, avisa y sigue. Lo peor que pasa es lo
 * que pasaba siempre, que esos archivos dejan de estar.
 *
 * Uso: `node scripts/keep-assets.mjs`. `VESTIGO_ORIGIN` cambia de dónde se baja (por defecto, https://vestigo.gg).
 */
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildManifest, FILE_LIMIT, FILE_MARGIN, KEEP_DAYS, MANIFEST, planKeep, readManifest } from "./keepAssets.mjs";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const ASSETS = join(DIST, "assets");
const ORIGIN = (process.env.VESTIGO_ORIGIN || "https://vestigo.gg").replace(/\/$/, "");
const PARALLEL = 16;

/** En Actions sale como aviso de la corrida; en la terminal, como una línea más. */
const warn = (msg) => console.log(`${process.env.GITHUB_ACTIONS ? "::warning::" : "aviso: "}keep-assets: ${msg}`);

async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (res.status < 500 || i === tries) return res;
    } catch (e) {
      if (i === tries) throw e;
    }
    await new Promise((r) => setTimeout(r, 1000 * i));
  }
}

/** El manifiesto publicado. Sin manifiesto (la primera vez) no hay nada que conservar. */
async function previousFiles() {
  try {
    const res = await get(`${ORIGIN}/${MANIFEST}`);
    if (res.status === 404) return console.log("keep-assets: el sitio todavía no tiene manifiesto; se empieza de cero."), {};
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return readManifest(await res.json());
  } catch (e) {
    warn(`no se pudo leer ${ORIGIN}/${MANIFEST} (${e.message}); esta publicación no conserva archivos viejos.`);
    return {};
  }
}

const countFiles = (dir) => readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile()).length;

if (!existsSync(ASSETS)) {
  console.error("keep-assets: no hay dist/assets. Corré `npm run build` antes.");
  process.exit(1);
}

async function main() {
  const now = Date.now();
  const current = readdirSync(ASSETS, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
  const room = FILE_LIMIT - FILE_MARGIN - countFiles(DIST) - 1;
  const { keep, dropped } = planKeep({ current, previous: await previousFiles(), now, room });

  const kept = [];
  const failed = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      while (next < keep.length) {
        const file = keep[next++];
        try {
          const res = await get(`${ORIGIN}/assets/${file.name}`);
          // Un 200 con HTML sería la página de error de alguien, no el archivo.
          if (!res.ok || (res.headers.get("content-type") ?? "").startsWith("text/html")) throw new Error(`HTTP ${res.status}`);
          writeFileSync(join(ASSETS, file.name), Buffer.from(await res.arrayBuffer()));
          kept.push(file);
        } catch (e) {
          failed.push(`${file.name} (${e.message})`);
        }
      }
    }),
  );

  writeFileSync(join(DIST, MANIFEST), JSON.stringify(buildManifest({ current, kept, now })));
  // Un solo aviso, no uno por archivo: si el sitio no contesta, serían miles.
  if (failed.length) warn(`${failed.length} archivos viejos no se pudieron bajar y dejan de conservarse: ${failed.slice(0, 5).join(", ")}${failed.length > 5 ? "…" : ""}`);
  if (dropped.noRoom) warn(`${dropped.noRoom} archivos viejos no entran sin pasar el tope de ${FILE_LIMIT} archivos.`);
  console.log(
    `keep-assets: ${current.length} archivos de esta publicación, ${kept.length} conservados de las anteriores ` +
      `(${dropped.old} con más de ${KEEP_DAYS} días se van, ${failed.length} no bajaron).`,
  );
}

// Un error acá no puede dejar el sitio sin publicar: se avisa y la publicación sigue sin archivos viejos.
await main().catch((e) => warn(`falló (${e?.stack ?? e}); esta publicación no conserva archivos viejos.`));
