/**
 * Los títulos y descripciones de cada página, en los dos idiomas (2026-09-25).
 *
 * Los usan el prerender (en el build) y `PageMeta` (al navegar, un chunk
 * aparte): nada de esto hace falta para pintar la página, así que salió de
 * `i18n.ts` y del JS de entrada.
 */
import { COPY, useLang, type Lang } from "./i18n";

/**
 * El mes y el año en curso para los títulos de las tier lists (2026-11-10):
 * "Deadlock Tier List (November 2026)" es como se titulan los resultados que
 * Google pone arriba, y la nuestra se mide de nuevo todos los días, así que el
 * mes de hoy es el de los datos. En UTC para que el prerender y el navegador
 * digan lo mismo.
 */
export function monthYear(lang: Lang, now: Date = new Date()): string {
  return new Intl.DateTimeFormat(lang === "es" ? "es-AR" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(now)
    .replace(" de ", " ");
}

const EN = {
  /**
   * What search engines and link previews show.
   *
   * Titles use the words people actually search with — "deadlock item tier
   * list", "poe2 currency prices" — which is the phrase we can realistically
   * rank for against sites with years of authority.
   *
   * Kept near 60 characters: past that Google truncates the title in results.
   */
  seo: {
    poe2: {
      economy: {
        title: () => "Path of Exile 2 economy: currency and unique prices | Vestigo",
        description: () =>
          "Divine, chaos and exalted orb rates, and the price of every currency item and unique " +
          "this league — with what is rising, falling and trading most this week.",
      },
      encyclopedia: {
        title: () => "Path of Exile 2 encyclopedia: gems, uniques, bases and currency | Vestigo",
        description: () =>
          "Every skill and support gem, unique, base type and currency item in Path of Exile 2, " +
          "with the game's own art and tooltips and the stats of each gem at every level.",
      },
      patches: {
        title: () => "Path of Exile 2 patch notes, patch by patch | Vestigo",
        description: () =>
          "Every Path of Exile 2 patch, sorted into buffs, nerfs, fixes and new content, with the " +
          "gems and uniques it touches shown as in the game.",
      },
      tree: {
        title: () => "Path of Exile 2 passive tree planner, level by level | Vestigo",
        description: () =>
          "Plan your Path of Exile 2 passive tree point by point with the official tree and art: see it " +
          "at every level, add your gems and export the .build file for the in-game Build Planner.",
      },
      regex: {
        title: () => "Path of Exile 2 regex generator for waystones, tablets and vendors | Vestigo",
        description: () =>
          "Build the in-game search regex for waystones, tablets, gear, vendors and relics, with minimum values, " +
          "for the game in English or Spanish. Copy it and paste it into the stash or vendor search.",
      },
      /** Las páginas con detalle: una liga, una categoría, una ficha, una edición. */
      detail: {
        league: (name: string) => ({
          title: `Path of Exile 2 economy in ${name}: currency and unique prices | Vestigo`,
          description: `What every currency item and unique is worth in the ${name} league of Path of Exile 2, and what is rising, falling and trading most this week.`,
        }),
        cat: (cat: string) =>
          ({
            gems: { title: "Path of Exile 2 gems: every skill, support and spirit gem | Vestigo", description: "Every skill, support and spirit gem in Path of Exile 2 with the game's own tooltip and its stats at every level." },
            uniques: { title: "Path of Exile 2 uniques: every unique item and its mods | Vestigo", description: "Every unique item in Path of Exile 2 with its modifiers, base type and what it sells for this league." },
            bases: { title: "Path of Exile 2 base types: weapons, armour and jewellery | Vestigo", description: "Every weapon, armour, jewellery and flask base in Path of Exile 2 with its properties, requirements and implicits." },
            currency: { title: "Path of Exile 2 currency: orbs, runes, soul cores and omens | Vestigo", description: "Every currency item in Path of Exile 2 — orbs, runes, soul cores, omens and more — with what it does." },
          })[cat] ?? { title: "Path of Exile 2 encyclopedia | Vestigo", description: "" },
        entry: (name: string, cat: string) => {
          const kind = ({ gems: "gem", uniques: "unique", bases: "base type", currency: "currency" } as Record<string, string>)[cat] ?? "item";
          const extra = ({ gems: "its stats at every level", uniques: "its modifiers and price", bases: "its properties and the uniques built on it", currency: "what it does" } as Record<string, string>)[cat] ?? "";
          return {
            title: `${name} — Path of Exile 2 ${kind} | Vestigo`,
            description: `${name} in Path of Exile 2: the in-game tooltip, ${extra}, and every patch that changed it.`,
          };
        },
        edition: (version: string) => ({
          title: `Path of Exile 2 ${version} patch notes | Vestigo`,
          description: `Every change in Path of Exile 2 patch ${version}: buffs, nerfs, fixes and new content, with each gem and unique shown as in the game.`,
        }),
      },
    },
    home: {
      title: () => "Vestigo — Tier lists, builds and data for the games you play",
      description: () =>
        "Tier lists, builds, guides, maps and planners for Deadlock, Counter-Strike 2, Company of Heroes 3, Age of Empires II, " +
        "Valheim, Stardew Valley and Project Zomboid, in English and Spanish.",
    },
    deadlock: {
      heroes: {
        title: () => "Deadlock Heroes List: Health, Weapon DPS and Stats | Vestigo",
        description: () =>
          "All Deadlock heroes side by side with the game's own numbers: health, speed, weapon " +
          "DPS, clip, reload and what each boon adds. Sort by any column.",
      },
      "street-brawl": {
        title: () => `Deadlock Street Brawl Tier List (${monthYear("en")}) | Vestigo`,
        description: () =>
          "Which Deadlock heroes win Street Brawl, the 4v4 mode. Win rate and pick rate measured " +
          "on real Street Brawl matches, with who moved since the patch.",
      },
      meta: {
        title: () => `Deadlock Tier List (${monthYear("en")}): Best Heroes by Rank | Vestigo`,
        description: () =>
          "Deadlock tier list updated daily: which heroes are winning at your rank, with win rate, " +
          "pick rate and ban rate measured on real ranked matches this season.",
      },
      items: {
        title: () => `Deadlock Item Tier List (${monthYear("en")}): Best Items | Vestigo`,
        description: () =>
          "Which Deadlock items are actually worth their souls. Every item measured against " +
          "what its own price is worth, so a 6400 item is not called good just for being late.",
      },
      builds: {
        title: () => "Deadlock Builds: Best Builds for Every Hero by Win Rate | Vestigo",
        description: () =>
          "Every Deadlock build that gets played, for all heroes, with its real win rate and matches this month. " +
          "Copy the build ID and paste it in the game, or upload yours with Steam.",
      },
      builder: {
        title: () => "Deadlock Build Maker and Planner: Plan Your Items | Vestigo",
        description: () =>
          "Make a Deadlock build by stages: items, ability order, souls, investment bonus and stats, " +
          "and how close it is to the builds that win. Share it with a link.",
      },
      draft: {
        title: () => "Deadlock Draft Predictor — Team Builder and Win Chance | Vestigo",
        description: () =>
          "Pick both Deadlock teams and see the win chance of the draft: hero strength at your rank, " +
          "counters and synergies, and the best next pick for each side.",
      },
      ranks: {
        title: () => "Deadlock Ranks Explained: Distribution and Rank Points | Vestigo",
        description: () =>
          "How many players sit at every Deadlock rank, and how many rank points a win or a loss " +
          "gives by win streak, with demotion shields and calibration, measured on a million games.",
      },
      map: {
        title: () => "Deadlock Map — Jungle Camps, Spawn Timers and Farming Routes | Vestigo",
        description: () =>
          "Interactive Deadlock map: every jungle camp, Sinner's Sacrifice, crate and golden statue with " +
          "health, souls and spawn timers. Build a farming route and time it with any hero.",
      },
      dle: {
        title: () => "Deadlockdle — Daily Deadlock Guessing Game | Vestigo",
        description: () =>
          "Guess today's Deadlock hero, item and ability from their stats, with a daily ranking for each. " +
          "New puzzles every day at 00:00 UTC.",
      },
      roulette: {
        title: () => "Deadlock Build Roulette — Random Hero & Build Challenge | Vestigo",
        description: () =>
          "Spin a random Deadlock hero and a random build with real rules: one weapon, vitality and spirit item per stage. A new daily challenge for everyone, and a picture to share.",
      },
      duos: {
        title: () => "Deadlock Lane Duos Tier List — Best & Worst Lane Partners | Vestigo",
        description: () =>
          "Every Deadlock lane duo ranked by how often it wins when both heroes go to the same lane, by rank: the best and worst pairs, and the ones that are better together.",
      },
      records: {
        title: () => "Deadlock Records — Most Kills, Damage & Souls in One Match | Vestigo",
        description: () => "The best single-match performances of the Deadlock season: most kills, hero damage, souls, healing and more, for every hero, with a link to each match.",
      },
      live: {
        title: () => "Deadlock Live Matches — High-Level Games Right Now | Vestigo",
        description: () => "Watch what's being played in Deadlock right now: the top live matches, every hero, the soul lead and the match ID to spectate in game.",
      },
      questions: {
        title: () => "Deadlock Questions Answered with Data — Heroes, Ranks and Games | Vestigo",
        description: () =>
          "How many games it takes to learn a hero, which heroes win long games, which get better at high rank " +
          "and how games change by rank: answered with ranked Deadlock matches, updated daily.",
      },
      comebacks: {
        title: () => "Deadlock Comebacks — What a Soul Lead Is Worth | Vestigo",
        description: () =>
          "Lose your lane, lose the game? Win rate by soul lead or deficit at every minute of a " +
          "ranked Deadlock match, by rank.",
      },
      ladder: {
        title: () => "Deadlock Leaderboard: Best Players by Hero and Rank | Vestigo",
        description: () =>
          "The best Deadlock players on each hero, at every rank, with the number of matches " +
          "behind every win rate so a new account never passes for a veteran.",
      },
      patches: {
        title: () => "Deadlock Patch Notes, Nerfs and Buffs | Vestigo News",
        description: () =>
          "Every change in the latest Deadlock patch at a glance: which heroes and items were " +
          "nerfed or buffed, ability by ability, and what the numbers say since it landed.",
      },
      player: {
        title: () => "Deadlock Stats Tracker: Match History and Player Stats | Vestigo",
        description: () =>
          "Search your Deadlock matches and see what each one cost you: the items you skipped, " +
          "bought late or never upgraded, against the players who won from the same spot.",
      },
      /**
       * Cada partida es una URL propia, así que este título es el que ve alguien
       * que abre un link compartido en Discord — y también el que Google indexa.
       */
      match: {
        title: () => "Deadlock Match Report | Vestigo",
        description: () =>
          "A Deadlock match, player by player: a grade for all twelve and what the shopping " +
          "cost the one you pick, measured against the players who won from the same spot.",
      },
      detail: {
        /**
         * "Counters" salió del título el 2026-09-18: la página no los tiene
         * todavía, y prometer en el título lo que la página no da es la clase
         * de clic que se va a los tres segundos. Volvió el 2026-09-22 sólo a
         * la ficha de Héroes, que ya muestra contra quién pierde cada uno.
         */
        title: (name: string, dlSection: string) =>
          dlSection === "items"
            ? `${name} – Deadlock Item: Stats, Win Rate and Best Heroes | Vestigo`
            : dlSection === "patches"
              ? `Deadlock ${name}: Every Nerf, Buff and Change | Vestigo News`
              : dlSection === "heroes"
                ? `${name} Counters & Guide – Deadlock Matchups, Abilities and Stats | Vestigo`
                : `${name} Build (${monthYear("en")}) – Best Deadlock ${name} Items and Win Rate | Vestigo`,
        description: (name: string, dlSection: string) =>
          dlSection === "patches"
            ? `Every hero and item change in Deadlock's ${name}, ability by ability and marked as ` +
              "nerf or buff, with the official notes and what the numbers say since it landed."
            : dlSection === "heroes"
            ? `${name} in Deadlock: every ability with the game's numbers and clips, base stats, ` +
              "the heroes that counter them, the ones they beat, and who they pair best with."
            : dlSection === "items"
            ? `How ${name} performs in Deadlock: win rate against its own price, pick rate, ` +
              "and the heroes that carry it best."
            : `How to play ${name} in Deadlock: win rate, pick rate, the recommended build ` +
              "order, and the matchups that change it.",
      },
      /** Builds (2026-11-15): la biblioteca de un héroe y la ficha de una build. */
      /** Ranking (2026-11-17): el de cada héroe y las sub-pestañas, cada una con su título. */
      /** Dúos de línea (2026-11-25): los de un héroe. */
      duosHero: (hero: string) => ({
        title: `Best Lane Partners for ${hero} – Deadlock Lane Duos | Vestigo`,
        description: `Who to lane with as ${hero} in Deadlock: the win rate of every lane partner when both start in the same lane, from the best duo to the worst, by rank.`,
      }),
      /** Récords (2026-11-18): los de un héroe. */
      recordsHero: (hero: string) => ({
        title: `${hero} Records – Most Kills, Damage & Souls in One Deadlock Match | Vestigo`,
        description: `The best ${hero} matches of the Deadlock season: most kills, hero damage, souls, healing and more in a single game, with the player and a link to each match.`,
      }),
      ladderHero: (hero: string) => ({
        title: `${hero} Leaderboard – Best Deadlock ${hero} Players | Vestigo`,
        description:
          `The best ${hero} players in Deadlock ranked this season, with a hero score, win rate, ` +
          "kills, deaths and souls per minute, top heroes and region.",
      }),
      ladderTab: {
        stats: {
          title: "Deadlock Stat Leaderboards – Most Kills, Souls and Damage | Vestigo",
          description: "Who leads every number in Deadlock ranked this season: kills, deaths, souls, damage, last hits and single-match records, by hero and region.",
        },
        "one-tricks": {
          title: "Deadlock One-Tricks – The Best Player on Every Hero | Vestigo",
          description: "The highest-ranked Deadlock player on every hero, with their matches and win rate on it in the last 30 days.",
        },
        check: {
          title: "Am I on the Deadlock Leaderboard? Check Your Rank | Vestigo",
          description: "Search your Steam name and see where you stand on the Deadlock world and hero leaderboards, and how many ranked matches you still need.",
        },
      } as Record<string, { title: string; description: string }>,
      buildsHero: (hero: string) => ({
        title: `${hero} Build Codes – Top Community ${hero} Builds for Deadlock | Vestigo`,
        description:
          `The most played ${hero} builds in Deadlock this month, with their real win rate, matches and items. ` +
          "Copy the build ID and paste it in the game.",
      }),
      buildsOne: (build: string, hero: string) => ({
        title: `${build} – ${hero} Build for Deadlock: Items and Win Rate | Vestigo`,
        description:
          `${build}, a ${hero} build for Deadlock: what to buy and when, the ability order, its win rate and matches ` +
          "this month. Copy the ID and paste it in the game.",
      }),
    },
    privacy: {
      title: () => "Privacy Policy | Vestigo",
      description: () => "What Vestigo collects, why, and what it never touches.",
    },
    terms: {
      title: () => "Terms of Service | Vestigo",
      description: () => "The rules for using Vestigo, and the limits of what it promises.",
    },
  },
};

const ES: typeof EN = {
  // Los títulos en español no son traducciones literales: se escriben con las
  // palabras que la gente busca de verdad ("mejores objetos", "tier list"),
  // que no siempre coinciden con las del inglés. Es también donde hay menos
  // competencia, así que vale la pena tratarlos como texto original.
  seo: {
    poe2: {
      economy: {
        title: () => "Economía de Path of Exile 2: precios de orbes y únicos | Vestigo",
        description: () =>
          "Cuánto vale el divino en caos y exaltados, y el precio de cada moneda y cada único de " +
          "la liga, con lo que más sube, baja y se comercia esta semana.",
      },
      encyclopedia: {
        title: () => "Enciclopedia de Path of Exile 2: gemas, únicos, bases y monedas | Vestigo",
        description: () =>
          "Todas las gemas de habilidad y de apoyo, los únicos, las bases y las monedas de Path of " +
          "Exile 2, con el arte y los textos oficiales del juego en español y cada gema nivel por nivel.",
      },
      patches: {
        title: () => "Notas de parche de Path of Exile 2, parche por parche | Vestigo",
        description: () =>
          "Cada parche de Path of Exile 2 ordenado en mejoras, nerfeos, arreglos y contenido nuevo, " +
          "con las gemas y los únicos que toca tal como se ven en el juego.",
      },
      tree: {
        title: () => "Árbol de pasivas de Path of Exile 2: planificador nivel por nivel | Vestigo",
        description: () =>
          "Armá tu árbol de pasivas de Path of Exile 2 punto por punto con el árbol y el arte oficiales, " +
          "en español: miralo en cada nivel, sumá tus gemas y exportá el .build para el Build Planner del juego.",
      },
      regex: {
        title: () => "Generador de regex de Path of Exile 2 en español: piedras guía, tablillas y vendedores | Vestigo",
        description: () =>
          "Armá el regex de la búsqueda del juego para piedras guía, tablillas, equipo, vendedores y reliquias, con " +
          "valores mínimos, para el juego en español o en inglés. Copialo y pegalo en el alijo o en el vendedor.",
      },
      detail: {
        league: (name: string) => ({
          title: `Economía de Path of Exile 2 en ${name}: orbes y únicos | Vestigo`,
          description: `Cuánto vale cada moneda y cada único en la liga ${name} de Path of Exile 2, y lo que más sube, baja y se comercia esta semana.`,
        }),
        cat: (cat: string) =>
          ({
            gems: { title: "Gemas de Path of Exile 2: habilidad, apoyo y espíritu | Vestigo", description: "Todas las gemas de habilidad, de apoyo y de espíritu de Path of Exile 2, con el tooltip oficial en español y sus números en cada nivel." },
            uniques: { title: "Únicos de Path of Exile 2: todos, con sus modificadores | Vestigo", description: "Todos los objetos únicos de Path of Exile 2 con sus modificadores en español, su base y lo que valen esta liga." },
            bases: { title: "Bases de Path of Exile 2: armas, armaduras y joyería | Vestigo", description: "Todas las bases de armas, armaduras, joyería y frascos de Path of Exile 2 con sus propiedades, requisitos e implícitos." },
            currency: { title: "Monedas de Path of Exile 2: orbes, runas, núcleos y presagios | Vestigo", description: "Todas las monedas de Path of Exile 2 —orbes, runas, núcleos de alma, presagios y más— con lo que hace cada una." },
          })[cat] ?? { title: "Enciclopedia de Path of Exile 2 | Vestigo", description: "" },
        entry: (name: string, cat: string) => {
          const kind = ({ gems: "gema", uniques: "único", bases: "base", currency: "moneda" } as Record<string, string>)[cat] ?? "objeto";
          const extra = ({ gems: "sus números en cada nivel", uniques: "sus modificadores y su precio", bases: "sus propiedades y los únicos que la usan", currency: "lo que hace" } as Record<string, string>)[cat] ?? "";
          return {
            title: `${name} — ${kind} de Path of Exile 2 | Vestigo`,
            description: `${name} en Path of Exile 2: el tooltip oficial en español, ${extra} y cada parche que lo cambió.`,
          };
        },
        edition: (version: string) => ({
          title: `Notas del parche ${version} de Path of Exile 2 | Vestigo`,
          description: `Todos los cambios del parche ${version} de Path of Exile 2: mejoras, nerfeos, arreglos y lo nuevo, con cada gema y único como en el juego.`,
        }),
      },
    },
    home: {
      title: () => "Vestigo — Tier lists, builds y datos de tus juegos",
      description: () =>
        "Tier lists, builds, guías, mapas y planificadores de Deadlock, Counter-Strike 2, Company of Heroes 3, Age of Empires II, " +
        "Valheim, Stardew Valley y Project Zomboid, en español y en inglés.",
    },
    deadlock: {
      heroes: {
        title: () => "Héroes de Deadlock: vida, DPS del arma y atributos | Vestigo",
        description: () =>
          "Todos los héroes de Deadlock lado a lado con los números del juego: vida, velocidad, " +
          "DPS del arma, cargador, recarga y lo que suma cada bendición. Ordena por cualquier columna.",
      },
      "street-brawl": {
        title: () => `Tier list de Street Brawl de Deadlock (${monthYear("es")}) | Vestigo`,
        description: () =>
          "Qué héroes de Deadlock ganan en la pelea callejera, el modo 4 contra 4. Victorias y uso " +
          "medidos sobre partidas reales de Street Brawl, con quién se movió desde el parche.",
      },
      meta: {
        title: () => `Tier list de Deadlock (${monthYear("es")}): mejores héroes por rango | Vestigo`,
        description: () =>
          "Tier list de Deadlock actualizada todos los días: qué héroes ganan en tu rango, con " +
          "victorias, uso y baneos medidos sobre clasificatorias reales de esta temporada.",
      },
      items: {
        title: () => `Tier list de objetos de Deadlock (${monthYear("es")}): los mejores | Vestigo`,
        description: () =>
          "Qué objetos de Deadlock valen de verdad sus almas. Cada uno medido contra lo que " +
          "rinde su propio precio, para que uno de 6400 no parezca bueno sólo por ser tardío.",
      },
      builds: {
        title: () => "Builds de Deadlock: las mejores de cada héroe por % de victoria | Vestigo",
        description: () =>
          "Todas las builds de Deadlock que se juegan, de cada héroe, con su % de victoria real y sus partidas del mes. " +
          "Copiá el ID y pegalo en el juego, o subí la tuya con Steam.",
      },
      builder: {
        title: () => "Armador de builds de Deadlock — planeá tus objetos | Vestigo",
        description: () =>
          "Armá una build de Deadlock por etapas: objetos, orden de habilidades, almas, bonificación de inversión y stats, " +
          "y cuánto se parece a las builds que ganan. Compartila con un link.",
      },
      draft: {
        title: () => "Predictor de draft de Deadlock — Armador de equipo y chance de ganar | Vestigo",
        description: () =>
          "Elegí los dos equipos de Deadlock y mirá la chance de ganar del draft: la fuerza de cada héroe " +
          "en tu rango, counters, sinergias y el mejor próximo héroe para cada lado.",
      },
      ranks: {
        title: () => "Rangos de Deadlock: distribución y puntos por partida | Vestigo",
        description: () =>
          "Cuánta gente hay en cada rango de Deadlock y cuántos puntos da ganar o perder según la " +
          "racha, con escudos de descenso y calibración, medido en un millón de partidas.",
      },
      map: {
        title: () => "Mapa de Deadlock — Campamentos, tiempos y rutas de farmeo | Vestigo",
        description: () =>
          "Mapa interactivo de Deadlock: cada campamento de la jungla, Sacrificio del Pecador, caja y " +
          "estatua dorada con su vida, sus almas y sus tiempos. Armá una ruta de farmeo y medila con cualquier héroe.",
      },
      dle: {
        title: () => "Deadlockdle — el juego diario de Deadlock | Vestigo",
        description: () =>
          "Adiviná el héroe, el objeto y la habilidad de Deadlock del día por sus stats, con un ranking diario " +
          "para cada uno. Nuevos todos los días a las 00:00 UTC.",
      },
      roulette: {
        title: () => "Ruleta de builds de Deadlock — héroe y build al azar | Vestigo",
        description: () =>
          "Girá un héroe y una build al azar de Deadlock con reglas de verdad: un objeto de arma, vitalidad y espíritu por etapa. Un desafío nuevo cada día, igual para todos, con imagen para compartir.",
      },
      duos: {
        title: () => "Tier list de dúos de línea de Deadlock — mejores y peores parejas | Vestigo",
        description: () =>
          "Todos los dúos de línea de Deadlock ordenados por cuánto ganan cuando los dos héroes van a la misma línea, por rango: las mejores y peores parejas, y las que rinden más juntas.",
      },
      records: {
        title: () => "Récords de Deadlock — más kills, daño y almas en una partida | Vestigo",
        description: () => "Las mejores partidas de la temporada de Deadlock: más kills, daño a héroes, almas, curación y más, de cada héroe, con el enlace a cada partida.",
      },
      live: {
        title: () => "Partidas en vivo de Deadlock — las de mayor nivel ahora | Vestigo",
        description: () => "Qué se está jugando en Deadlock ahora: las mejores partidas en vivo, cada héroe, la ventaja de almas y el ID para espectarla desde el juego.",
      },
      questions: {
        title: () => "Preguntas de Deadlock contestadas con datos: héroes, rangos y partidas | Vestigo",
        description: () =>
          "Cuántas partidas lleva aprender un héroe, qué héroes ganan las partidas largas, cuáles mejoran en rangos altos " +
          "y cómo cambian las partidas según el rango: con partidas clasificatorias de Deadlock, al día.",
      },
      comebacks: {
        title: () => "Remontadas en Deadlock — cuánto vale una ventaja de almas | Vestigo",
        description: () =>
          "Si perdés la línea, ¿perdiste? El porcentaje de victorias según la ventaja o desventaja de " +
          "almas en cada minuto de una clasificatoria de Deadlock, por rango.",
      },
      ladder: {
        title: () => "Ranking de jugadores de Deadlock: los mejores por héroe | Vestigo",
        description: () =>
          "Los mejores jugadores de Deadlock con cada héroe y en cada rango, con las partidas " +
          "detrás de cada porcentaje para que una cuenta nueva no pase por veterana.",
      },
      player: {
        title: () => "Estadísticas de Deadlock: historial de partidas y perfil | Vestigo",
        description: () =>
          "Busca tus partidas de Deadlock y mira qué te costó cada una: los objetos que no " +
          "compraste, los que compraste tarde y los que no mejoraste, contra los que ganaron " +
          "desde la misma situación.",
      },
      match: {
        title: () => "Informe de partida de Deadlock | Vestigo",
        description: () =>
          "Una partida de Deadlock, jugador por jugador: una nota para los doce y qué le " +
          "costaron las compras al que elijas, medido contra los que ganaron desde la misma situación.",
      },
      patches: {
        title: () => "Notas del parche de Deadlock: nerfs y buffs | Vestigo News",
        description: () =>
          "Todos los cambios del último parche de Deadlock de un vistazo: qué héroes y objetos " +
          "se nerfearon o buffearon, habilidad por habilidad, y qué dicen los números desde que salió.",
      },
      detail: {
        title: (name: string, dlSection: string) =>
          dlSection === "items"
            ? `${name} – objeto de Deadlock: estadísticas y mejores héroes | Vestigo`
            : dlSection === "patches"
              ? `Deadlock ${name}: todos los nerfs, buffs y cambios | Vestigo News`
              : dlSection === "heroes"
                ? `Counters y guía de ${name} – Deadlock: enfrentamientos, habilidades y atributos | Vestigo`
                : `Build de ${name} (${monthYear("es")}) – Deadlock: mejores objetos y winrate | Vestigo`,
        description: (name: string, dlSection: string) =>
          dlSection === "patches"
            ? `Todos los cambios de héroes y objetos del ${name} de Deadlock, habilidad por habilidad ` +
              "y marcados como nerf o buff, con las notas oficiales y qué dicen los números desde que salió."
            : dlSection === "heroes"
            ? `${name} en Deadlock: cada habilidad con los números y clips del juego, atributos ` +
              "base, sus counters, a quién le gana y con quién combina mejor."
            : dlSection === "items"
            ? `Cómo rinde ${name} en Deadlock: victorias contra su propio precio, uso, y los ` +
              "héroes que mejor lo llevan."
            : `Cómo jugar ${name} en Deadlock: victorias, uso, el orden de compra recomendado ` +
              "y los enfrentamientos que lo cambian.",
      },
      duosHero: (hero: string) => ({
        title: `Mejores compañeros de línea de ${hero} – dúos de Deadlock | Vestigo`,
        description: `Con quién ir a la línea jugando ${hero} en Deadlock: las victorias con cada compañero cuando los dos empiezan en la misma línea, del mejor dúo al peor, por rango.`,
      }),
      recordsHero: (hero: string) => ({
        title: `Récords de ${hero} – más kills, daño y almas en una partida de Deadlock | Vestigo`,
        description: `Las mejores partidas de ${hero} en la temporada de Deadlock: más kills, daño a héroes, almas, curación y más en una sola partida, con el jugador y el enlace a cada partida.`,
      }),
      ladderHero: (hero: string) => ({
        title: `Ranking de ${hero} – los mejores jugadores de ${hero} en Deadlock | Vestigo`,
        description:
          `Los mejores con ${hero} en las clasificatorias de Deadlock esta temporada, con puntaje de héroe, ` +
          "victorias, kills, muertes y almas por minuto, sus héroes y su región.",
      }),
      ladderTab: {
        stats: {
          title: "Rankings por estadística de Deadlock – más kills, almas y daño | Vestigo",
          description: "Quién encabeza cada número en las clasificatorias de Deadlock esta temporada: kills, muertes, almas, daño, últimos golpes y récords de una partida, por héroe y región.",
        },
        "one-tricks": {
          title: "One-tricks de Deadlock – el mejor jugador de cada héroe | Vestigo",
          description: "El jugador de mejor rango con cada héroe de Deadlock, con sus partidas y victorias con él en los últimos 30 días.",
        },
        check: {
          title: "¿Estoy en el ranking de Deadlock? Revisá tu puesto | Vestigo",
          description: "Buscá tu nombre de Steam y mirá dónde estás en el ranking mundial y por héroe de Deadlock, y cuántas clasificatorias te faltan.",
        },
      } as Record<string, { title: string; description: string }>,
      buildsHero: (hero: string) => ({
        title: `Códigos de builds de ${hero} – las mejores de la comunidad en Deadlock | Vestigo`,
        description:
          `Las builds de ${hero} más jugadas de Deadlock este mes, con su % de victoria real, partidas y objetos. ` +
          "Copiá el ID y pegalo en el juego.",
      }),
      buildsOne: (build: string, hero: string) => ({
        title: `${build} – build de ${hero} para Deadlock: objetos y % de victoria | Vestigo`,
        description:
          `${build}, una build de ${hero} para Deadlock: qué comprar y cuándo, el orden de habilidades, su % de victoria ` +
          "y sus partidas del mes. Copiá el ID y pegalo en el juego.",
      }),
    },
    privacy: {
      title: () => "Política de Privacidad | Vestigo",
      description: () => "Qué recolecta Vestigo, por qué, y qué nunca toca.",
    },
    terms: {
      title: () => "Términos del Servicio | Vestigo",
      description: () => "Las reglas para usar Vestigo y los límites de lo que promete.",
    },
  },
};

export const SEO_COPY: Record<Lang, typeof EN> = { en: EN, es: ES };

/** La copia del sitio con la de este módulo adentro, un objeto por idioma. */
const WITH: Record<Lang, (typeof COPY)[Lang] & typeof EN> = {
  en: { ...COPY.en, ...EN },
  es: { ...COPY.es, ...ES },
};

export const copyFor = (lang: Lang) => WITH[lang];
export const useCopy = () => WITH[useLang().lang];
