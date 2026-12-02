/**
 * vestigo.gg en Cloudflare (2026-12-02, mudanza desde Netlify).
 *
 * Los archivos de `dist/` los sirve Cloudflare sin pasar por acá. Este Worker sólo corre en dos casos:
 *
 *  1. `/api/*` (`run_worker_first`): los intermediarios de AoE2, CoH y CS2 (antes Netlify Functions, la misma lógica de
 *     `src/**\/handler.ts`) y el reenvío al Worker `vestigo-api` (login, Deadlockdle, builds, seguidos), que antes
 *     hacía `netlify.toml` con un 200.
 *  2. Una dirección sin archivo: las redirecciones de `netlify.toml` y del `_redirects` de Vite (`rules.json`, lo arma
 *     `scripts/cloudflare.mjs`), `shell.html` para las páginas que no se prerenderizan, o el 404.
 */
import { handleAoe2 } from "../src/aoe2/api/handler";
import { handleCoh3 } from "../src/coh3/api/handler";
import { handleMatches } from "../src/cs2/esports/handler";
import { handleInventory } from "../src/cs2/inventory/handler";
import compiled from "./rules.json";

interface Fetcher {
  fetch(req: Request): Promise<Response>;
}
interface Env {
  ASSETS: Fetcher;
  API: Fetcher;
}
interface Ctx {
  waitUntil(p: Promise<unknown>): void;
}
type Rule = { from: string; to: string; status: number };

const { rules, headers: siteHeaders } = compiled as { rules: Rule[]; headers: Record<string, string> };
const API_ORIGIN = "https://vestigo-api.vestigo-gg.workers.dev";
/** Lo que atiende `vestigo-api`, igual que las reglas con 200 de netlify.toml. */
const API_PATHS = [/^\/api\/auth\//, /^\/api\/me$/, /^\/api\/dle\//, /^\/api\/follows$/, /^\/api\/builds(\/.*)?$/];
/** `fetch` suelto (sin `this`) falla en Workers con "Illegal invocation". */
const doFetch: typeof fetch = (input, init) => fetch(input, init);

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) return api(req, url, env, ctx);
    return withSiteHeaders(await missing(req, url, env));
  },
};

async function api(req: Request, url: URL, env: Env, ctx: Ctx): Promise<Response> {
  const p = url.pathname;
  if (API_PATHS.some((re) => re.test(p))) {
    // La misma dirección que le llegaba desde Netlify; `cf-connecting-ip` viaja con el pedido.
    return env.API.fetch(new Request(API_ORIGIN + p + url.search, req));
  }
  let run: (() => Promise<Response>) | null = null;
  if (p.startsWith("/api/aoe2/")) run = () => handleAoe2(url, doFetch, req.method);
  else if (p.startsWith("/api/coh3/")) run = () => handleCoh3(url, doFetch, req.method);
  else if (p === "/api/cs2/matches") run = () => handleMatches(doFetch, url);
  else if (p === "/api/cs2/inventory") run = () => handleInventory(url);
  if (!run) return new Response(JSON.stringify({ error: "notfound" }), { status: 404, headers: { "Content-Type": "application/json" } });
  if (req.method !== "GET") return run();
  return cached(req, run, ctx);
}

/**
 * La caché de Netlify, con la caché de Cloudflare: los handlers marcan cuánto guardar con `Netlify-CDN-Cache-Control`
 * (`s-maxage`), y eso es lo que manda acá. Sin esa cabecera, o con `no-store`, no se guarda.
 */
async function cached(req: Request, run: () => Promise<Response>, ctx: Ctx): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(req.url, { method: "GET" });
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await run();
  const cdn = res.headers.get("netlify-cdn-cache-control") ?? "";
  const ttl = Number(cdn.match(/s-maxage=(\d+)/)?.[1] ?? 0);
  if (ttl > 0 && !/no-store/.test(cdn)) {
    const copy = new Response(res.clone().body, res);
    copy.headers.set("Cache-Control", `public, max-age=${ttl}`);
    ctx.waitUntil(cache.put(key, copy));
  }
  return res;
}

/** Netlify compara sin la barra final. */
const clean = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

/** La regla de Netlify contra la dirección: `*` al final se lleva el resto (`:splat`), `:nombre` un segmento. */
function match(rule: Rule, path: string): Record<string, string> | null {
  const from = rule.from.split("/");
  const segs = path.split("/");
  const out: Record<string, string> = {};
  for (let i = 0; i < from.length; i++) {
    const f = from[i];
    if (f === "*" && i === from.length - 1) {
      out.splat = segs.slice(i).join("/");
      return out;
    }
    if (i >= segs.length) return null;
    if (f.startsWith(":")) out[f.slice(1)] = segs[i];
    else if (f !== segs[i]) return null;
  }
  return from.length === segs.length ? out : null;
}

const fill = (to: string, vars: Record<string, string>) => to.replace(/:([A-Za-z]\w*)/g, (m, k) => vars[k] ?? m);

/** Un archivo de `dist/` por su nombre: `/shell.html` se pide como `/shell` (si no, Cloudflare redirige a la forma sin `.html`). */
const asset = (env: Env, url: URL, file: string) =>
  env.ASSETS.fetch(new Request(new URL(file.replace(/\.html$/, "").replace(/\/index$/, "/"), url.origin)));

async function missing(req: Request, url: URL, env: Env): Promise<Response> {
  const path = clean(decodeURIComponent(url.pathname));
  for (const rule of rules) {
    const vars = match(rule, path);
    if (!vars) continue;
    const to = fill(rule.to, vars);
    if (rule.status === 200) {
      const r = await asset(env, url, to);
      return new Response(r.body, { status: 200, headers: r.headers });
    }
    if (rule.status === 404) break;
    const dest = new URL(to, url.origin);
    if (!dest.search) dest.search = url.search;
    return new Response(null, { status: rule.status, headers: { Location: dest.origin === url.origin ? dest.pathname + dest.search : dest.href } });
  }
  const r = await asset(env, url, "/404.html");
  return new Response(req.method === "HEAD" ? null : r.body, { status: 404, headers: r.headers });
}

/** Las cabeceras de `/*` en netlify.toml (CSP y compañía), que `_headers` no le pone a lo que contesta el Worker. */
function withSiteHeaders(res: Response): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(siteHeaders)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
}
