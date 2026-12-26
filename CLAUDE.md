# Vestigo

Sitio de datos de juegos (https://vestigo.gg): Vite + React en `site/`, datos de
cada juego en `games/<juego>/data`, publicado en Netlify desde `main`.
Se escribe en español (código, comentarios, commits y docs).

## Rendimiento: reglas para cada página y cada juego nuevo

Salen del plan `docs/plans/2026-10-06-optimizacion-sitio.md`, medido en
producción. Antes de publicar un juego o una pestaña nueva:

1. **Medir.** Sumar las páginas nuevas a `PAGES` en `site/scripts/perf.mjs`,
   compilar y correr `npm run perf` contra `vite preview` (puerto 4173). Falla
   si una página pasa el presupuesto (`BUDGET` en el script, igual al de acá).
   No corre en CI: los minutos de Actions están contados. Presupuesto por
   página al abrir, en frío:
   - ≤ 250 pedidos y ≤ 200 imágenes pedidas.
   - ≤ 3.000 nodos de DOM.
   - Sin errores de JS ni respuestas 4xx/5xx.
2. **Listas largas con `LazyRows`** (`site/src/LazyRows.tsx`). Toda lista o
   tabla que pueda pasar de ~150 filas se dibuja de a tandas: `tag="li"` en una
   `<ul>`, `tag="tr"` en un `<tbody>` y `div` en una grilla. `rowHeight` es el
   alto real de la fila, medido en el navegador. `eager` va sólo en la primera
   lista de la página. En el prerender dibuja todo, así que el SEO no cambia.
3. **Imágenes de lista**: `loading="lazy"`, `decoding="async"` y tamaño fijo
   (`width`/`height` o una caja de tamaño fijo), así no corren la página al
   llegar. Sólo la imagen principal de arriba de una ficha va sin `lazy`.
4. **Datos**: nunca en el chunk de entrada. Cada pestaña importa los suyos con
   `import()`; los archivos grandes van partidos (como las fichas de Zomboid en
   `store.ts`) para que una ficha baje sólo su pedazo.
5. **Publicación**: desde el 2026-10-21 el sitio se compila en GitHub Actions
   (`.github/workflows/deploy.yml`); desde el 2026-12-02 se sirve desde un
   Worker de Cloudflare (`site/wrangler.jsonc`, ver
   `docs/plans/2026-12-02-mudanza-cloudflare.md`). **Tope: 100 mil archivos en
   `site/dist`** (86 mil el 2/12): un juego nuevo lo mide. Una función nueva va
   en `site/worker/index.ts`, no en Netlify Functions. Sumar `games/<juego>/data` a los `paths` de
   `deploy.yml` (y al `ignore` de `netlify.toml`, por si se vuelve a compilar
   allá); si no, los cambios de datos no se publican. Si el juego tiene una
   Action de publicación, sumarla también a `workflow_run`.
6. **Build**: el tope de memoria de node en Actions es 10 GB (`NODE_OPTIONS` en
   `deploy.yml`; la máquina tiene 16 GB). En Netlify sigue en 6 GB
   (`netlify.toml`), su límite real, por si se vuelve a compilar allá. Medir el pico de RAM y el tiempo de `npm run build` antes y
   después de sumar un juego, y anotarlo en el plan del juego. Referencia del
   2026-10-06: `vite build` 93 s y 2,3 GB, con 22.222 páginas prerenderizadas.
7. **Los JSON se importan enteros** (`import data from "./x.json"`), nunca una
   clave suelta: Vite los compila como `JSON.parse` (`json.stringify` en
   `vite.config.ts`), que es lo que mantiene el build en 2,3 GB.
8. **El HTML no nombra JS con hash.** Carga `/app.js`, que genera el prerender
   con la entrada y los `modulepreload` de cada pestaña. Así una publicación de
   datos de un juego no cambia el HTML de los otros (antes cambiaban los 22 mil
   en cada publicación). Una pestaña nueva se suma a `areaFiles.ts` y el
   prerender la precarga sola.
9. **Un archivo de `/assets/` no desaparece al publicar.** `scripts/keep-assets.mjs`
   baja del sitio los de las publicaciones anteriores y los vuelve a publicar
   14 días (la lista vive en `/deploy-assets.json`): Google pide el JS horas
   después que el HTML, y un 404 ahí le gasta las visitas. Cuentan para el tope
   de 100 mil archivos; si no entran, se conservan los más recientes.
