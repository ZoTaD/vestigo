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
   * list" — which is the phrase we can realistically
   * rank for against sites with years of authority.
   *
   * Kept near 60 characters: past that Google truncates the title in results.
   */
  seo: {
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
      christmasNews: {
        title: () => "Deadlock Christmas Update: The Broker and His 67 Free Items | Vestigo News",
        description: () =>
          "The Broker is back in Deadlock with 67 free Christmas items: the wildest ones, when his booth opens, what changes in your match and the drawbacks.",
      },
      christmas: {
        title: () => "Deadlock Christmas Items — All 67 Broker Items & Drawbacks | Vestigo",
        description: () =>
          "All 67 Deadlock Christmas items from The Broker: what each one does, stats, cooldowns, the minute each tier shows up and every drawback it can roll.",
      },
      duos: {
        title: () => "Deadlock Lane Duos Tier List — Best & Worst Lane Partners | Vestigo",
        description: () =>
          "Every Deadlock lane duo ranked by how often it wins when both heroes go to the same lane, by rank: the best and worst pairs, and the ones that are better together.",
      },
      lane: {
        title: () => "Deadlock Lane Matchups — Every Hero vs Every Hero | Vestigo",
        description: () =>
          "Who wins the lane in Deadlock: every hero against every lane opponent, with the soul lead at minute 15, lane kills and deaths, the win rate and the best lane partner, by rank.",
      },
      week: {
        title: () => "Best Deadlock Games of the Week — Top Match Grades in Ranked | Vestigo",
        description: () =>
          "The highest match grades of the last 7 days in Deadlock ranked, by rank and by hero: who carried, how, and a link to every match. Updated several times a day.",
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
      laneHero: (hero: string) => ({
        title: `${hero} Lane Matchups – Hardest & Easiest Lanes in Deadlock | Vestigo`,
        description: `Every lane opponent for ${hero} in Deadlock, from the hardest to the easiest: the soul lead at minute 15, lane kills and deaths and the win rate of each matchup, by rank.`,
      }),
      laneVs: (x: string, y: string) => ({
        title: `${x} vs ${y} in Lane – Deadlock Matchup Stats | Vestigo`,
        description: `Who wins the lane when ${x} faces ${y} in Deadlock: the soul lead at minute 15, lane kills and deaths, the win rate and the best lane partners for each side, by rank.`,
      }),
      weekHero: (hero: string) => ({
        title: `Best ${hero} Games of the Week – Deadlock Match Grades | Vestigo`,
        description: `The best ${hero} games of the last 7 days in Deadlock ranked, graded A+ to D: damage, deaths and the match behind every grade.`,
      }),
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
          "Copia el ID y pégalo en el juego, o sube la tuya con Steam.",
      },
      builder: {
        title: () => "Armador de builds de Deadlock — planea tus objetos | Vestigo",
        description: () =>
          "Arma una build de Deadlock por etapas: objetos, orden de habilidades, almas, bonificación de inversión y stats, " +
          "y cuánto se parece a las builds que ganan. Compártela con un link.",
      },
      draft: {
        title: () => "Predictor de draft de Deadlock — Armador de equipo y chance de ganar | Vestigo",
        description: () =>
          "Elige los dos equipos de Deadlock y mira la chance de ganar del draft: la fuerza de cada héroe " +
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
          "estatua dorada con su vida, sus almas y sus tiempos. Arma una ruta de farmeo y mídela con cualquier héroe.",
      },
      dle: {
        title: () => "Deadlockdle — el juego diario de Deadlock | Vestigo",
        description: () =>
          "Adivina el héroe, el objeto y la habilidad de Deadlock del día por sus stats, con un ranking diario " +
          "para cada uno. Nuevos todos los días a las 00:00 UTC.",
      },
      roulette: {
        title: () => "Ruleta de builds de Deadlock — héroe y build al azar | Vestigo",
        description: () =>
          "Girá un héroe y una build al azar de Deadlock con reglas de verdad: un objeto de arma, vitalidad y espíritu por etapa. Un desafío nuevo cada día, igual para todos, con imagen para compartir.",
      },
      christmasNews: {
        title: () => "Actualización navideña de Deadlock: el Broker y sus 67 objetos gratis | Vestigo News",
        description: () =>
          "El Broker volvió a Deadlock con 67 objetos navideños gratis: los más locos, cuándo abre su puesto, qué cambia en tu partida y las desventajas.",
      },
      christmas: {
        title: () => "Objetos navideños de Deadlock — los 67 del Broker y sus desventajas | Vestigo",
        description: () =>
          "Los 67 objetos navideños del Broker en Deadlock: qué hace cada uno, sus stats y recargas, en qué minuto aparece cada nivel y qué desventajas le pueden tocar.",
      },
      duos: {
        title: () => "Tier list de dúos de línea de Deadlock — mejores y peores parejas | Vestigo",
        description: () =>
          "Todos los dúos de línea de Deadlock ordenados por cuánto ganan cuando los dos héroes van a la misma línea, por rango: las mejores y peores parejas, y las que rinden más juntas.",
      },
      lane: {
        title: () => "Cruces de línea de Deadlock — cada héroe contra cada héroe | Vestigo",
        description: () =>
          "Quién gana la línea en Deadlock: cada héroe contra cada rival de línea, con la ventaja de almas al minuto 15, las kills y muertes de la línea, el % de victoria y el mejor compañero, por rango.",
      },
      week: {
        title: () => "Mejores partidas de Deadlock de la semana — las notas más altas en rankeadas | Vestigo",
        description: () =>
          "Las notas más altas de los últimos 7 días en las rankeadas de Deadlock, por rango y por héroe: quién la llevó, cómo, y el enlace a cada partida. Se actualiza varias veces por día.",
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
          "Si pierdes la línea, ¿perdiste? El porcentaje de victorias según la ventaja o desventaja de " +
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
      laneHero: (hero: string) => ({
        title: `Cruces de línea de ${hero} – las líneas más difíciles y más fáciles en Deadlock | Vestigo`,
        description: `Todos los rivales de línea de ${hero} en Deadlock, del más difícil al más fácil: la ventaja de almas al minuto 15, las kills y muertes de la línea y el % de victoria de cada cruce, por rango.`,
      }),
      laneVs: (x: string, y: string) => ({
        title: `${x} vs ${y} en línea – estadísticas del cruce en Deadlock | Vestigo`,
        description: `Quién gana la línea cuando ${x} se cruza con ${y} en Deadlock: la ventaja de almas al minuto 15, las kills y muertes de la línea, el % de victoria y los mejores compañeros de cada lado, por rango.`,
      }),
      weekHero: (hero: string) => ({
        title: `Las mejores partidas de ${hero} de la semana – notas de Deadlock | Vestigo`,
        description: `Las mejores partidas de ${hero} de los últimos 7 días en las rankeadas de Deadlock, con nota de A+ a D: daño, muertes y la partida detrás de cada nota.`,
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
          title: "¿Estoy en el ranking de Deadlock? Revisa tu puesto | Vestigo",
          description: "Busca tu nombre de Steam y mira dónde estás en el ranking mundial y por héroe de Deadlock, y cuántas clasificatorias te faltan.",
        },
      } as Record<string, { title: string; description: string }>,
      buildsHero: (hero: string) => ({
        title: `Códigos de builds de ${hero} – las mejores de la comunidad en Deadlock | Vestigo`,
        description:
          `Las builds de ${hero} más jugadas de Deadlock este mes, con su % de victoria real, partidas y objetos. ` +
          "Copia el ID y pégalo en el juego.",
      }),
      buildsOne: (build: string, hero: string) => ({
        title: `${build} – build de ${hero} para Deadlock: objetos y % de victoria | Vestigo`,
        description:
          `${build}, una build de ${hero} para Deadlock: qué comprar y cuándo, el orden de habilidades, su % de victoria ` +
          "y sus partidas del mes. Copia el ID y pégalo en el juego.",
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
