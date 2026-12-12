/**
 * La regla de redirección que le toca a una dirección. Aparte del Worker para poder probarla sin `rules.json`, que sale
 * del build (`test/redirects.test.ts`).
 */
export type Rule = { from: string; to: string; status: number };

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

/** La primera regla que coincide, con su destino ya armado; `null` si ninguna (o si la que coincide es un 404). */
export function ruleFor(rules: Rule[], pathname: string): { to: string; status: number } | null {
  const path = clean(decodeURIComponent(pathname));
  for (const rule of rules) {
    const vars = match(rule, path);
    if (vars) return rule.status === 404 ? null : { to: fill(rule.to, vars), status: rule.status };
  }
  return null;
}
