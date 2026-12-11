# Mudanza de vestigo.gg a Cloudflare (2026-12-02)

## Por qué

El 2/12 las Netlify Functions (intermediarios de AoE2, CoH y CS2) llegaron a 162 mil pedidos en dos días, con un tope
de 125 mil por mes en el plan gratis viejo, y Netlify avisó que pausaba la cuenta entera hasta el 1/1. Sus planes
nuevos cobran en créditos: con el tráfico de noviembre (50 GB, 5,3 M pedidos, ~60 publicaciones) son ~3.300 créditos
por mes, y el Personal de US$ 9 trae 1.000. La cuenta de Cloudflare ya está en Workers Paid (US$ 5): los archivos
estáticos no se cobran y los Workers traen 10 M pedidos por mes.

## Cómo queda

- **Worker `vestigo-site`** (`site/wrangler.jsonc`, `site/worker/index.ts`): sirve `site/dist` como archivos
  estáticos. El código corre sólo para `/api/*` y para las direcciones sin archivo.
- **API**: `/api/aoe2/*`, `/api/coh3/*`, `/api/cs2/*` usan los mismos `handler.ts` que las Netlify Functions, con
  la caché de Cloudflare según su `Netlify-CDN-Cache-Control`. Login, Deadlockdle, builds y seguidos pasan a
  `vestigo-api` por service binding.
- **Reglas**: `netlify.toml` sigue siendo la fuente. `scripts/cloudflare.mjs` arma `worker/rules.json` (redirecciones,
  aplicadas sólo si no hay archivo, como en Netlify) y `dist/_headers` (CSP y cachés).
- **Tope de archivos**: 100 mil por versión. El build del 2/12 tenía 108.877, y sin Rust y Terraria (sacados ese día,
  ver abajo) quedó en 86.420. **Cada juego nuevo tiene que medir esto.**
- **Publicación**: `deploy.yml` publica en Netlify (con `continue-on-error`) y después en Cloudflare con `wrangler`.
  Necesita los secretos `CLOUDFLARE_API_TOKEN` (plantilla "Edit Cloudflare Workers") y `CLOUDFLARE_ACCOUNT_ID`.

## Rust y Terraria

Salieron el mismo día, como estaba previsto (issue 55): sin datos en el sitemap ni prerender, sin sus assets públicos,
y 301 de `/en|es/rust*`, `/en|es/terraria*`, `/rust*` y `/terraria*` a la portada. El código y los datos siguen en el
repo.

## DNS sin corte

1. **Sumar la zona** vestigo.gg en Cloudflare (plan Free). Revisar que importe todo lo de Namecheap, con la nube gris
   (sólo DNS): A `@` → 75.2.60.5 y 99.83.231.61 (Netlify), CNAME `www` → vestigostats.netlify.app, los 5 MX
   `eforward*.registrar-servers.com` y el TXT del SPF. Comparar con "Advanced DNS" en Namecheap.
2. **Namecheap → Nameservers → Custom DNS** con los dos de Cloudflare. Mientras se propaga, los dos DNS apuntan a
   Netlify: nadie nota nada.
3. Con la zona **activa**: sumar `"routes": [{ "pattern": "vestigo.gg", "custom_domain": true }]` a
   `site/wrangler.jsonc` y publicar. Cloudflare reemplaza el registro A por el Worker, y el cambio es inmediato.
4. **www**: CNAME `www` → `vestigo.gg` con la nube naranja y una Redirect Rule `www.vestigo.gg/*` →
   `https://vestigo.gg/${1}` (301).
5. Probar login con Steam, Deadlockdle, una partida de AoE2 y el ranking de CoH. Después, sacar el paso de Netlify de
   `deploy.yml` y `site/netlify/functions`, y dar de baja el sitio en Netlify. **Hecho el 2026-12-11** (paso y
   funciones fuera; el paso de Netlify llegó a colgar un deploy 30 min). Falta dar de baja el sitio en Netlify y
   borrar los secretos `NETLIFY_AUTH_TOKEN` y `NETLIFY_SITE_ID` del repo.
