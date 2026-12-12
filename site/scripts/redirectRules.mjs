/**
 * Las redirecciones del sitio, leídas de `netlify.toml` y del `_redirects` que arma Vite, como las espera el Worker
 * (`worker/index.ts`). Aparte de `cloudflare.mjs` para poder probarlas sin compilar (`test/redirects.test.ts`).
 */
const API = "https://vestigo-api.vestigo-gg.workers.dev";

/** Los bloques `[[redirects]]` / `[[headers]]` de netlify.toml, en orden. Alcanza con esto: el archivo es plano. */
export const blocks = (toml, kind) =>
  toml
    .split(/^\s*\[\[/m)
    .filter((b) => b.startsWith(`${kind}]]`))
    .map((b) => b.replace(/^\s*#.*$/gm, ""));
export const field = (block, name) => block.match(new RegExp(`^\\s*${name}\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"`, "m"))?.[1];

/** Reglas en el orden en que las mira Netlify: primero `_redirects`, después netlify.toml. */
export function redirectRules(toml, redirects = "") {
  const rules = [];
  for (const line of redirects.split("\n")) {
    const [from, to, code = "301"] = line.trim().split(/\s+/);
    if (!from || from.startsWith("#") || !to) continue;
    rules.push({ from, to, status: Number(code.replace("!", "")) });
  }
  let skipped = 0;
  for (const b of blocks(toml, "redirects")) {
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
  return { rules, skipped };
}
