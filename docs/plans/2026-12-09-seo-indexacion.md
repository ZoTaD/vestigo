# SEO: que Google indexe lo que importa (2026-12-09)

## Por qué

Google conoce muchas más direcciones del sitio de las que indexa, y casi todas quedan
como "Descubierta: actualmente sin indexar". Con un dominio nuevo, miles de fichas
parecidas hacen que Google no visite casi ninguna, tampoco las que importan.

## Lo que se vio

- La base técnica está bien: título, descripción, canonical, hreflang y cuerpo
  prerenderizado en cada página.
- El sitemap pedía unas 30 mil direcciones, la mayoría fichas de pocas palabras
  (objetos, recetas, skins, armas) y builds sueltas de Deadlock, que cambian cada día.
- Tres páginas por héroe peleaban por "<héroe> build": `/deadlock/<héroe>`,
  `/deadlock/builds/<héroe>` y cada build suelta.
- Las páginas de un héroe casi no se enlazaban entre sí.
- En récords y dúos de un héroe, `PageMeta` cambiaba el título por el de la lista de
  Héroes apenas cargaba la página.

## Qué se hace

1. **Una sola regla de qué se indexa** (`site/src/indexPolicy.ts`). Lo que no pasa
   la regla sale del sitemap y lleva `<meta name="robots" content="noindex, follow">`
   en el prerender. Las páginas siguen publicadas, se pueden visitar y sus enlaces
   se siguen. Sale:
   - Deadlock: builds sueltas y dúos por héroe.
   - Valheim: materiales y construcción.
   - Zomboid: objetos y recetas.
   - Stardew: objetos.
   - CS2: skins y jugadores.
   - CoH3/2/1: armas; CoH2 y CoH1 además unidades y mapas.
   - AoE2: tecnologías.
   - Todo lo demás (portadas, pestañas, herramientas, héroes, objetos de Deadlock,
     parches, criaturas, rasgos, cajas, unidades de CoH3, civilizaciones…) sigue.
2. **Un objetivo por página de héroe**, sin repetir:
   - `/deadlock/<héroe>`: "<Héroe> Build (<mes año>)", la build recomendada y su tier.
   - `/deadlock/builds/<héroe>`: "<Héroe> Build Codes", las de la comunidad para importar.
   - `/deadlock/heroes/<héroe>`: "<Héroe> Counters & Guide".
3. **Barra de páginas del héroe** (`DeadlockHeroLinks`) en build, códigos, counters,
   ranking, récords y dúos.
4. `PageMeta` nombra récords y dúos por el héroe, igual que el prerender.
5. Publicar, reenviar el sitemap y pedir la indexación de las páginas de héroes.

## Qué no se hace (por ahora)

- No se borra ninguna página ni se redirige nada.
- No se escriben páginas nuevas: primero hay que ver cómo responde Google.
- Las fichas que salen pueden volver cuando el dominio tenga más peso: se cambia una
  línea en `indexPolicy.ts`.
