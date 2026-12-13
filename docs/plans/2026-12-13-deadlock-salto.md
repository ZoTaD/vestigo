# Deadlock: el siguiente salto (13/12)

Sale del informe `reports/Próximo salto de Vestigo.md`. ZoTaD aprobó los 5
puntos; se hacen en local (worktree `deadlock-salto`, rama
`claude/deadlock-salto`) y se publican cuando él diga.

Relevamiento previo: varias cosas del informe ya existían (nota con letra en el
informe de partida, Impacto, tarjeta de Impacto, calculadora de rango, "¿Entro?").
Cada punto se recortó a lo que falta de verdad.

## 1. Mejores notas de la semana + tarjeta con la nota

- Pipeline `weeklyBest.ts` (`build:weekly-best`): pide a `matches/metadata` en
  bloque las rankeadas de las últimas 24 h (info + kda + final_stats), calcula la
  MISMA nota (`gradeOf`, compuesto continuo) de cada jugador y guarda las mejores
  por banda y por héroe. Fusiona con el archivo anterior y tira lo de más de 7 días.
  Sale `weekly-best.json`.
- Página `/deadlock/heroes/week` (sub-pestaña de Héroes junto a Dúos y Récords):
  ranking por banda y por héroe, con link a cada partida.
- En el informe de partida: "Tu nota en la semana" (puesto/percentil contra el
  ranking) y tarjeta PNG para compartir con letra + de qué está hecha.

## 2. Cruces de línea X vs Y

- Pipeline `laneMatchups.ts`: `analytics/lane-matchup-stats` por héroe
  (dúo contra dúo, almas y kills/muertes al min 10 y 15), se marginaliza a
  héroe contra héroe y se guarda el mejor compañero para cada cruce.
- Página `/deadlock/heroes/<x>/vs/<y>` con quién gana la línea, por cuánto,
  qué compañero rinde más y qué objetos counter; índice desde la ficha.
- En la pestaña Líneas de la partida: tu línea contra lo esperable de ese cruce.

## 3. Momentos clave por héroe y rango

- Curva de poder: % de victoria según duración de la partida, por banda
  (`hero-stats` con `min/max_duration_s`).
- Dónde muere por fase (línea / medio / final) y por banda
  (`kill-death-stats` con `min/max_game_time_s`).
- Sección en la ficha del héroe con una frase que resume cuándo pega fuerte.

## 4. Tu semana

- Tarjeta en el resumen del perfil: últimos 7 días contra los 7 anteriores
  (partidas, % de victoria, KDA, nota media, mejor partida, héroes), objetivos
  ("te faltan N victorias para…", "N partidas para entrar a la escalera de…")
  y PNG para compartir.

## 5. Día 1 de parche y de héroe nuevo

- Edición de parche con menos de 7 días: bloque "Primeras horas" en vivo
  (`hero-stats` / `item-stats` desde la hora del parche contra la semana previa).
- Héroe nuevo (primeros 14 días): aviso en su ficha con datos en vivo desde que
  salió (% de victoria por día, objetos más comprados).

## Reglas

Presupuesto de `CLAUDE.md` (≤250 pedidos, ≤200 imágenes, ≤3.000 nodos),
`LazyRows` en listas largas, datos por `import()`, estilo Mixto, ES/EN,
capturas a 1440 y 375 px con zoom antes de mostrar.

## Estado (2026-12-13, en la rama, sin publicar)

Los 5 puntos hechos y probados en localhost (capturas en `docs/maquetas/2026-12-13-salto/`):

1. Mejores de la semana (`/deadlock/heroes/week`), "Esta partida en la semana" en el informe y tarjeta de la nota.
2. Cruces de línea (`/deadlock/heroes/lane[/<x>[-vs-<y>]]`), enlazados desde la ficha y la pestaña Líneas.
3. "Cuándo pega más fuerte" en la ficha (`hero-moments.json`).
4. "Tu semana" en el resumen del perfil, con imagen.
5. "Quién se movió" en vivo la primera semana del parche (en desarrollo, `?ahora=<ISO>` lo simula) y aviso de héroe nuevo (`?heroeNuevo=<días>`).

Mediciones:

- Build (`npm run build`, pico sumando todos los `node`): 189 s y 4,84 GB con los cruces; 175 s y 4,8 GB sin ellos. 34.446 páginas (+3.772 de los cruces), prerender 88 s. 0 enlaces rotos.
- Presupuesto en `vite preview`: cruce 129 pedidos / 67 imágenes / 768 nodos; héroe 76/51/675; índice 74/52/313; semana 75/48/739. Sin 4xx/5xx.
- La ficha de Abrams da 3.197 nodos: la curva suma 60; el resto ya estaba (la sección Build tiene 1.662).
- Pipeline nuevo en la publicación: `build:weekly-best` (cada corrida, ~85 s), `build:hero-moments` (cada corrida, ~45 s), `build:lane-matchups` (una vez por día, ~8 min).
