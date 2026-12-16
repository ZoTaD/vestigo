/**
 * La copia de Deadlock, en los dos idiomas (2026-09-25).
 *
 * Vivía en `i18n.ts` con la de todo el sitio: dos tercios del JS de
 * traducciones, y lo bajaba también quien sólo miraba Valheim. Ahora viaja con
 * el chunk de Deadlock (`areas.ts`). Las mismas reglas que `i18n.ts`: el inglés
 * manda y el español se tipa contra su forma.
 *
 * Las pantallas de Deadlock importan `useCopy` de acá y no de `i18n.ts`: da la
 * copia del sitio con `deadlock` adentro, así que `copy.deadlock.x` y
 * `copy.games.x` siguen escribiéndose igual.
 */
import { COPY, useLang, type Lang } from "./i18n";
import { DL_BAND_NAMES } from "./deadlockBandNames";

const EN = {
  deadlock: {
    eyebrow: "Vestigo · Deadlock",
    /** La página de un héroe, propia desde el rediseño del 2026-09-06. */
    heroPage: {
      back: "Back to the tier list",
      /** El salto a la ficha entera del héroe, en la pestaña Héroes. */
      full: (name: string) => `All about ${name}`,
      prev: "Previous",
      next: "Next",
      rank: (n: string, total: string) => `#${n} of ${total}`,
      tabs: { build: "Build", skills: "Abilities", buy: "Buy order", counters: "Matchups", mastery: "Mastery" },
      kpis: { winRate: "Win rate", pickRate: "Pick rate", skillGap: "Skill gap", trend: "Since the patch" },
      /**
       * Los "Popular Items" de la tienda del juego (City Never Sleeps, 2026-09-29):
       * el dato es del juego, y los textos repiten los suyos.
       */
    },
    /**
     * La pestaña Héroes (2026-09-22): los 38 en una tabla con los atributos
     * base del juego, ordenable por columna. Cada fila abre la página del héroe.
     */
    heroes: {
      subtabs: { label: "Heroes", stats: "Hero stats", duos: "Lane duos", records: "Records", week: "Best of the week", lane: "Lane matchups" },
      title: "Deadlock heroes",
      accent: "side by side",
      lead:
        "Every hero's base numbers exactly as the game client ships them — health, speed, weapon, " +
        "what each boon adds — next to their win rate and pick rate in the rank band you pick. " +
        "Click a column to sort by it; click a hero to open their page.",
      source: "Base values: the game client, via deadlock-api. Win rate and pick rate: the tier list.",
      meta: (n: number, band: string) => `${n} heroes · base values from the game · win rate in ${band}`,
      loading: "Loading the heroes…",
      sortBy: (col: string) => `Sort by ${col}`,
      groups: {
        play: "In matches",
        vitality: "Vitality",
        movement: "Movement",
        weapon: "Weapon",
        boon: "Per boon",
        melee: "Melee",
      },
      cols: {
        name: "Hero",
        winRate: "Win rate",
        pickRate: "Pick rate",
        banRate: "Banned",
        health: "Health",
        healthRegen: "Regen",
        healthPerBoon: "Health",
        moveSpeed: "Speed",
        sprintSpeed: "Sprint",
        stamina: "Stamina",
        dps: "DPS",
        sustainedDps: "Sustained",
        bulletDamage: "Per shot",
        fireRate: "Shots/s",
        clip: "Clip",
        reload: "Reload",
        bulletPerBoon: "Bullet",
        spiritPerBoon: "Spirit",
        heavyMelee: "Heavy",
      },
      tips: {
        winRate: "Share of matches won in the selected band, from the tier list.",
        pickRate: "Share of matches where someone played the hero, in the selected band.",
        banRate:
          "Share of ranked matches in the selected band where the hero was banned. Only matches " +
          "whose demo was analysed carry bans — about one in a hundred — so it has no decimals.",
        health: "Base health at the start of the match.",
        healthRegen: "Health regenerated per second.",
        healthPerBoon: "Health gained with each boon (level up).",
        moveSpeed: "Base movement speed, in meters per second.",
        sprintSpeed: "Extra speed while sprinting, in meters per second.",
        stamina: "Stamina charges (dashes).",
        dps: "Weapon damage per second while firing, as the game computes it.",
        sustainedDps: "Weapon damage per second counting the reload.",
        bulletDamage: "Damage per shot. Heroes that fire several pellets show the total, with the pellets beside it.",
        fireRate: "Shots per second.",
        clip: "Bullets per magazine.",
        reload: "Seconds to reload. Sorted shortest first.",
        bulletPerBoon: "Bullet damage gained with each boon.",
        spiritPerBoon: "Spirit power gained with each boon: what makes abilities hit harder as you level.",
        heavyMelee: "Damage of the heavy melee attack.",
      },
      pellets: (n: number) => `×${n}`,
      pelletsTip: (n: number, each: string) => `${n} pellets of ${each}`,
    },
    /** La página de cada héroe, en la dirección "C · Cartel" elegida el 2026-09-22. */
    hero: {
      back: "Deadlock heroes",
      kicker: (rank: number, total: number, band: string) => `#${rank} of ${total} in ${band}`,
      complexity: "Complexity",
      complexityTip: (n: number) => `The game rates this hero's complexity at ${n}.`,
      cta: { kit: "See the kit", build: "Best build" },
      kpis: {
        winRate: "Win rate",
        pickRate: "Pick rate",
        mastery: "Rewards practice",
        masteryTip: "Win-rate points between the players with the most matches on the hero and those with the fewest, in this band.",
        trend: "Since the patch",
      },
      anchors: { kit: "Kit", numbers: "Numbers", playstyle: "Playstyle", matchups: "Matchups", build: "Build", lore: "Lore" },
      kit: {
        kicker: "The kit",
        title: "Abilities",
        lead:
          "What each ability does, in the game's own words and numbers. T1, T2 and T3 are the " +
          "three upgrades you buy with ability points.",
        ability: (n: number) => `Ability ${n}`,
        ultimate: "Ultimate",
        passive: "Passive",
        cooldown: "Cooldown",
        charges: "Charges",
        spirit: (x: string) => `+${x} per spirit power`,
        spiritTip: (x: string) => `The game scales this number by ${x} for every point of spirit power.`,
        upgrades: "Upgrades",
        noVideo: "The game has no clip for this ability",
        tree: {
          title: "Ability tree",
          kicker: "Every rank · 30 days",
          maxTitle: "Which ability they max first",
          pathTitle: "Point by point",
          pathLead:
            "What players actually do with each point, and how it goes. Tap another option to see where that path leads; it then follows what most players do.",
          reset: "Back to the most played",
          unlock: (a: string) => `Unlock ${a}`,
          upgrade: (a: string, n: number) => `${a} upgrade ${n}`,
          wins: (wr: string) => `wins ${wr}`,
          note:
            "Compare win rates only within the same point: further down more players win simply because getting that many points means you were ahead. The highlighted option wins at least 1 point more than the next one with 5,000+ matches.",
        },
        order: "What to level first",
        orderLead: (n: string) => `The most common path in its most played build · ${n} matches`,
        orderSteps: "Point 1 → 15",
        unlock: "unlocks",
        upgrade: "upgrades",
        loading: "Loading the kit…",
        missing: "The game has not published this hero's abilities yet.",
      },
      numbers: {
        kicker: "In numbers",
        title: "How it plays",
        lead: (band: string, from: string, to: string) =>
          `Per-match averages in ${band}, ${from} to ${to}, against the other heroes in the same band.`,
        metrics: {
          kills: "kills",
          deaths: "deaths",
          assists: "assists",
          netWorth: "souls",
          playerDamage: "damage to heroes",
          damageTaken: "damage taken",
          objectiveDamage: "objective damage",
          lastHits: "last hits",
          accuracy: "accuracy",
        },
        /** Los mismos, como rótulo de fila. */
        names: {
          kills: "Kills",
          deaths: "Deaths",
          assists: "Assists",
          netWorth: "Souls",
          playerDamage: "Damage to heroes",
          damageTaken: "Damage taken",
          objectiveDamage: "Objective damage",
          lastHits: "Last hits",
          accuracy: "Accuracy",
        },
        perMatch: "per match",
        above: (p: number) => `More than ${p}% of heroes`,
        below: (p: number) => `Less than ${p}% of heroes`,
        profile: "Against the other heroes",
        profileAxis: { less: "less", avg: "average", more: "more" },
        avg: "avg.",
        timeline: "Win rate over time",
        timelineLead: (band: string) => `${band} · last 30 days`,
        timelineAria: (name: string) => `${name}'s daily win rate over the last 30 days`,
        patch: "Patch",
        before: "before",
        after: "after",
        byBand: "By rank",
        byBandNote: "line = 50%",
        rankOf: (n: number, total: number) => `#${n} of ${total}`,
        mastery: "Mastery",
        masteryAxis: "matches with the hero",
        masteryAria: (name: string) => `${name}'s win rate by matches played with the hero`,
        empty: "Not enough matches in this band to compare yet.",
      },
      topBuilds: {
        title: "Builds the best players use",
        lead: (n: number) => `The builds this hero's top ${n} on the ladder had picked when their matches started, last 30 days.`,
        untitled: "Untitled build",
        by: (name: string) => `by ${name}`,
        stats: (players: number, of: number, n: string, wr: string) => `${players} of the top ${of} · ${n} matches · ${wr} won`,
        open: "Open in Build maker",
      },
      flow: {
        title: "What gets bought, stage by stage",
        lead: (hero: string) =>
          `The items ${hero} players buy in each stage of the match. The number is how much more or less it wins than that stage's usual, adjusted for souls: buyers are compared as if they had the same souls, so it doesn't reward whoever was already ahead.`,
        stages: ["0–9 min", "9–20 min", "20–30 min", "30+ min"],
        everyone: "Every match",
        reached: (p: string) => `${p} of matches get here`,
        buy: (p: string) => `${p} buy it`,
        after: (p: string) => `${p} buy it next`,
        tap: "Tap an item to see what people buy next.",
        selected: (item: string) => `Showing what people bought after ${item}. Tap it again to clear.`,
        method:
          "Every rank, last 30 days. Only items at least 4% of players buy in that stage. Green and red from 1.5 points against the stage.",
      },
      itemWpa: {
        title: "Which items help it win",
        lead: (hero: string, from: string, to: string) =>
          `How many points of win chance each ${hero} purchase adds, compared with other items bought in the same spot: same minute, same item tier, same lead or deficit. Every rank, ${from} to ${to}, recent days weigh more.`,
        good: "Help it win",
        bad: "Hurt it",
        count: (n: number) => (n === 1 ? "1 item" : `${n} items`),
        noneGood: "No item clearly helps yet.",
        noneBad: "No item clearly hurts.",
        grade: ["Clearly hurts", "Likely hurts", "Unclear", "Likely helps", "Clearly helps"],
        legend: "The dot is the estimate, the bar how far it could really be. Tap an item to see when it pays off.",
        showAll: (n: number) => `See all ${n} items`,
        hideAll: "Show fewer",
        whenTitle: "Depending on when you buy it",
        minutes: (m: number) => (m >= 60 ? "60+ min" : `${m}–${m + 10} min`),
        whenNote: "Faded rows could go either way.",
        matchTitle: "What your items usually add",
        matchLead: "For each item, how much it usually adds to win chance on this hero when bought at that minute. It says how it went for everyone else, not how it went in this match.",
        matchBest: "Your best buys",
        matchWorst: "Your weakest buys",
        matchNoneBest: "None of your buys usually adds.",
        matchNoneWorst: "None of your buys usually hurts.",
        boughtAt: (m: number) => `Bought at minute ${m}`,
        method:
          "Points of win chance: +2 means teams that bought it won 2 more matches out of 100 than teams that bought something else in the same situation. That separates the item from who is already ahead when buying it. Only items with 300+ purchases.",
      },
      proMatches: {
        title: (hero: string) => `Pro matches with ${hero}`,
        lead: (n: number, days: number) => `The latest matches of this hero's top ${n} on the ladder, last ${days} days: what they ended up buying and which ability they maxed first.`,
        filters: "Filter matches",
        all: "All",
        winsOnly: "Wins only",
        onlyPlayer: (name: string) => `Only ${name}`,
        showing: (n: number, of: number) => `${n} of ${of}`,
        filterBy: "Show only this player's matches",
        win: "Win",
        loss: "Loss",
        souls: (k: string) => `${k}k souls`,
        finalItems: "Items at the end of the match",
        maxOrder: "Order in which the abilities were maxed",
        open: "Match",
        more: (n: number) => `Show ${n} more`,
        summary: "What the pros do",
        wr: (n: number) => `won, in ${n} matches`,
        topPros: "Who plays it most",
        proStats: (n: number, wr: number) => `${n} matches · ${wr} %`,
        core: "What almost all of them buy",
        maxFirst: "Most common max order",
        orderShare: (p: number) => `${p} % of matches`,
      },
      matchups: {
        killMap: {
          title: "Where it gets kills and dies",
          lead: (kills: string, deaths: string) =>
            `${kills} kills and ${deaths} deaths over the last two weeks, every rank. Your base is always at the bottom.`,
          kills: "Kills",
          deaths: "Deaths",
          alt: (layer: string) => `Heat map of ${layer.toLowerCase()} on the Deadlock map`,
          yours: "Your base",
          theirs: "Enemy base",
        },
        kicker: "Matchups",
        title: "Who to fear",
        hard: "Struggles against",
        easy: "Does well against",
        with: "Best alongside",
        lead: (min: number, from: string, to: string) =>
          `Win rate in the matches where each hero was on the other team (or the same one), ${from} to ${to}. Only pairs with ${min}+ matches.`,
        matches: (n: string) => `${n} m.`,
        none: "Not enough matches in this band yet.",
        lane: "In lane",
        laneLead:
          "Souls ahead or behind at 10:00 against each enemy in your lane. It is the lead of your lane pair over theirs, " +
          "so your lane partner counts too.",
        laneEasy: "Wins the lane against",
        laneHard: "Loses the lane against",
        laneWin: (wr: string) => `${wr}% won`,
        laneWinTitle: "Win rate of those matches, start to end",
        mates: "Lane partners",
        matesLead: (min: number) => `Win rate when this hero and each ally start in the same lane. Only partners with ${min}+ matches together.`,
        matesBest: "Best lane partners",
        matesWorst: "Worst lane partners",
        matesAll: (h: string) => `All of ${h}'s lane duos`,
      },
      build: {
        kicker: (wr: string, n: string) => `Build · ${wr} in ${n} matches`,
        title: "Minute by minute",
        lead: "When each item of the recommended build is finished, on the median.",
        minute: (m: number) => `${m}′`,
        full: "The full build",
      },
      lore: {
        kicker: "Lore",
        base: "Base attributes",
        weapon: "Weapon",
        attrs: {
          health: "Health",
          healthRegen: "Health regen",
          moveSpeed: "Move speed",
          sprintSpeed: "Sprint speed",
          stamina: "Stamina",
          melee: "Melee",
          spiritPerBoon: "Spirit power",
          bulletDamage: "Bullet damage",
          fireRate: "Fire rate",
          dps: "DPS",
          clip: "Clip",
          reload: "Reload",
          magazine: "Damage per clip",
        },
        perBoon: (x: string) => `+${x} per boon`,
        perBoonShort: "per boon",
        lightHeavy: "light / heavy",
        withReload: (x: string) => `${x} with reload`,
      },
    },
    /** El rail de la tier list: lo que cambió, lo más jugado, el registro. */
    rail: {
      movers: "Since the patch",
      moversLead: "Who moved most, in win-rate points.",
      /** La caja de los héroes en votación (City Never Sleeps). */
      vote: {
        title: "On the ballot",
        lead: "Six new heroes. Vote in the pregame; the first one arrives October 2.",
        cta: "See the special edition",
      },
      moversNone: "No hero moved enough yet to call it a change.",
      mostPlayed: "Most played",
      /**
       * Los baneos (2026-09-24). Sólo en la rankeada: Street Brawl no banea.
       * La bajada dice de cuántas partidas sale, porque es poca muestra y
       * viene de las demos analizadas, no de todas.
       */
      banned: "Most banned",
      bannedLead: (matches: string) =>
        `Share of ranked matches where each hero was banned, out of ${matches} matches with known ` +
        "bans (last 15 days). Each one bans three heroes.",
      changelog: "Patch log",
      allPatches: "All patches",
      legend:
        "Under each hero: win rate, then pick rate. ◆ hard · ◇ easy — how much skill pays: " +
        "win-rate points between the top band and the bottom one.",
    },
    /** La columna de la letra, en la tier list (rediseño del 2026-09-16). */
    tierCount: (n: number) => `${n} ${n === 1 ? "hero" : "heroes"}`,
    next: {
      label: "Keep reading",
      items: "Item tier list",
      profile: "Your profile",
      topHero: (name: string) => `Why ${name} is S`,
      ranked: "Ranked tier list",
      brawl: "Street Brawl tier list",
      comebacks: "Lose the lane, lose the game?",
    },
    /** Rankeadas o Street Brawl: la cabecera de la tier list elige el modo. */
    mode: { label: "Game mode", ranked: "Ranked", brawl: "Street Brawl" },
    /** La tier list de Street Brawl (2026-09-24), `/deadlock/street-brawl`. */
    brawl: {
      title: "Deadlock Street Brawl",
      titleBreak: " tier list",
      lead:
        "Win rates in Street Brawl, the 4v4 mode that lasts about 13 minutes. It has no ranked " +
        "queue and the game gives its matches no rank, so this is one list for everyone who " +
        "plays it — there is no band to pick.",
      note:
        "It is a different game from ranked: a hero that runs Street Brawl can be average in a " +
        "full match, which is why it gets a list of its own.",
      legend:
        "Under each hero: win rate, then pick rate out of 8 heroes per match. ▲ ▼ moved a point " +
        "or more since the patch.",
      footnote:
        "Deadlock is a Valve game and Vestigo is not affiliated with Valve. Street Brawl matches " +
        "come from deadlock-api.com's live API; every figure on this page is our own.",
    },
    title: "Deadlock",
    titleBreak: " tier list",
    /** El H1 de la build de un héroe (2026-11-10): lo que se busca es "abrams build". */
    buildOf: (hero: string) => `${hero} build`,
    lead:
      "Every Deadlock hero ranked by win rate on real ranked matches, updated every day and cut by " +
      "the rank the match was played at. Heroes move — a hero that carries at Phantom can be the " +
      "worst pick below Sentinel — so pick the band you actually play in.",
    /**
     * "Patches" y no "Updates": el sitio ya se actualiza solo, así que
     * "Actualizaciones" se leería como novedades del producto. Lo que hay ahí
     * son los parches del juego, que es la palabra que usa el jugador.
     */
    live: {
      title: "Deadlock live matches",
      lead: "The highest-level Deadlock matches being played right now, with every hero, who's ahead on souls and the match ID to spectate it in the game.",
      loading: "Looking for matches in progress…",
      error: "Couldn't get the live matches. Try again in a minute.",
      none: "No matches in progress with these filters.",
      modeLabel: "Game mode",
      modes: { all: "All", ranked: "Ranked", unranked: "Unranked", brawl: "Street Brawl" },
      region: "Region",
      allRegions: "All",
      regions: { europe: "Europe", row: "North America", russia: "Russia", s_america: "South America", se_asia: "Southeast Asia", oceania: "Oceania" } as Record<string, string>,
      updated: (min: number) => (min < 1 ? "Updated just now" : `Updated ${min} min ago`),
      watching: (n: number) => `${n} watching`,
      teams: ["Hidden King", "Archmother"],
      soulsAria: (a: string, b: string) => `Souls: Hidden King ${a}, Archmother ${b}`,
      even: "Even on souls",
      ahead: (team: string, k: string) => `${team} ahead by ${k}k souls`,
      copy: (id: number) => `Match ID ${id} · copy`,
      copied: "Copied: paste it in Watch in the game",
      copyTip: "Copy the ID and paste it in the game's Watch menu to spectate",
      more: (n: number) => `Show ${n} more`,
    },
    duos: {
      title: "Lane duos",
      accent: "tier list",
      heroTitle: (h: string) => h,
      heroAccent: "lane partners",
      lead: "How often each pair of heroes wins when they go to the same lane, from the best duos to the worst.",
      leadHero: (h: string) => `How often ${h} wins with each lane partner, from the best to the worst.`,
      meta: (n: number, band: string) => `${n} duos · ${band}`,
      loading: "Loading duos…",
      all: "All heroes",
      pickHero: "Show the duos of one hero",
      tierCount: (n: number) => (n === 1 ? "1 duo" : `${n} duos`),
      games: (n: string) => `${n} games`,
      winTitle: "Win rate when both heroes go to the same lane",
      together: (a: string, b: string) => `${a} and ${b}`,
      synergyUp: (pts: string) => `+${pts} vs. alone`,
      synergyDown: (pts: string) => `−${pts} vs. alone`,
      synergyTip: (pts: string, up: boolean) =>
        up
          ? `They win ${pts} points more together than you'd expect from how each one does on their own.`
          : `They win ${pts} points less together than you'd expect from how each one does on their own.`,
      best: "Best duos",
      worst: "Worst duos",
      synergy: "Better together",
      synergyLead: "Duos that win clearly more than each hero would on their own: the pair itself makes the difference.",
      synergyNone: "In this rank group no duo is clearly better than its two heroes on their own. Pick All ranks for a bigger sample.",
      none: "Not enough games yet for this hero's duos in this rank group.",
      note: (min: string, from: string, to: string) =>
        `Ranked matches from ${from} to ${to} where both heroes started in the same lane. Only duos with ${min}+ games together. Letters: S 57%+, A 54–57%, B 50–54%, C 46–50%, D under 46%.`,
      synergyNote:
        "\"vs. alone\" compares the duo with what its two heroes win on their own in the same games; it only shows when the gap is bigger than the sample's margin of error.",
    },
    records: {
      title: "Deadlock records",
      accent: "in one match",
      lead: "The best single-match performances of the season in ranked: most kills, damage, souls and more, for every hero, with the match to prove it.",
      season: (n: number) => `Season ${n}`,
      updated: (d: string) => `Updated ${d}`,
      world: "All heroes",
      pickHero: "Hero",
      metrics: {
        kills: "Most kills",
        assists: "Most assists",
        player_damage: "Most hero damage",
        net_worth: "Most souls",
        last_hits: "Most last hits",
        player_healing: "Most healing",
        boss_damage: "Most objective damage",
        damage_taken: "Most damage taken",
      } as Record<string, string>,
      units: {
        kills: "kills",
        assists: "assists",
        player_damage: "damage",
        net_worth: "souls",
        last_hits: "last hits",
        player_healing: "healing",
        boss_damage: "damage",
        damage_taken: "damage",
      } as Record<string, string>,
      won: "Won",
      lost: "Lost",
      match: (id: number) => `Match ${id}`,
      minutes: (m: number) => `${m} min`,
      heroTitle: (h: string) => `${h} records`,
      none: "No records for this hero yet this season.",
      note: "Ranked matches of 15 minutes or more. Records only count once the match is processed, usually within a day.",
    },
    tabs: {
      meta: "Tier list",
      heroes: "Heroes",
      items: "Items",
      builds: "Builds",
      builder: "Build maker",
      draft: "Team builder",
      ranks: "Ranks",
      ladder: "Ladder",
      comebacks: "Comebacks",
      questions: "Questions",
      live: "Live",
      map: "Map",
      patches: "Patches",
      dle: "Deadlockdle",
      player: "Player",
      /** No se dibuja como pestaña: existe para titular `/deadlock/match/<id>`. */
      match: "Match",
      /** Tampoco: es la Tier list en otro modo. Titula la miga de pan. */
      "street-brawl": "Street Brawl",
    },

    /**
     * El Deadlockdle (2026-11-04): el juego diario por pistas. Los nombres del
     * juego van siempre en inglés; esto es lo que rodea al tablero.
     */
    dle: {
      title: "Deadlockdle",
      beta: "Beta",
      lead: "A new hero, item and ability to guess every day. Fewest guesses tops the ranking.",
      day: (n: number) => `#${n}`,
      nextIn: "New puzzles in",
      modes: { heroes: "Heroes", items: "Items", abilities: "Abilities", ranking: "Ranking" },
      ask: { heroes: "Guess today's hero", items: "Guess today's item", abilities: "Guess today's ability" },
      placeholder: { heroes: "Type a hero name…", items: "Type an item name…", abilities: "Type an ability name…" },
      guess: "Guess",
      guesses: (n: number, max: number) => `${n}/${max} guesses`,
      hintIn: (n: number) => `In ${n} ${n === 1 ? "guess" : "guesses"}`,
      hintOpen: "Unlocked",
      hints: {
        heroes: ["One of their abilities", "Their role in one line"],
        items: ["First line of its text", "What it builds from"],
        abilities: ["Whose ability it is", "What it does in one line"],
      },
      first: { heroes: "Hero", items: "Item", abilities: "Ability" },
      cols: {
        complexity: "Complexity",
        health: "Health",
        moveSpeed: "Move speed",
        clip: "Clip",
        gunDps: "Gun DPS",
        winRate: "Win rate",
        slot: "Slot",
        tier: "Tier",
        cost: "Cost",
        kind: "Kind",
        upgradeOf: "Upgrade of",
        gives: "Gives",
        hero: "Hero",
        ultimate: "Ultimate",
        cooldown: "Cooldown",
        effects: "Effects",
      } as Record<string, string>,
      itemSlot: "Category",
      legend:
        "Green: exact · Yellow: close (stats within 10%, win rate within 1 point) or partly shared · " +
        "Red: wrong · ▲▼ the answer is higher / lower",
      offline: "Couldn't reach the game server, try again",
      unknown: "That name isn't in this mode",
      duplicate: "You already tried that one",
      busy: "Too many guesses, wait a moment",
      over: "No guesses left for today",
      lost: (name: string) => `Out of guesses · it was ${name}`,
      solved: (n: number) => `Solved in ${n} ${n === 1 ? "guess" : "guesses"}`,
      see: "See it on Vestigo",
      share: "Share",
      copied: "Copied!",
      signIn: "Sign in with Steam to enter the ranking",
      todayRanking: "Today's ranking",
      players: (n: string, count: number) => `${n} ${count === 1 ? "player" : "players"} today`,
      resets: "resets 00:00 UTC",
      you: "(you)",
      yourRank: "Your rank",
      streak: "Day streak",
      winRate: "Win rate",
      notPlayed: "not played",
      playing: "playing",
      noOne: "Nobody solved it yet. Be the first.",
      colTries: "Tries",
      colTime: "Time",
      colPlayer: "Player",
      underConstruction: "Under construction",
      standingTitle: "Where you stand today",
      standingTop: (v: string) => `Top ${v}%`,
      standingPlace: (p: string, of: string) => `#${p} of ${of}`,
      standingSub: "of today's players",
      standingSolve: "Solve today's puzzle to see where you stand.",
      standingSignIn: "Sign in with Steam to see where you stand",
    },

    /**
     * El informe de partida.
     *
     * **Cada frase imprime el número que la respalda.** Es la misma regla que los
     * Player Tags de TFT: sin el número, un consejo es un horóscopo. Y por eso
     * las familias son funciones — reciben lo medido y lo meten adentro de la
     * oración, en vez de dejarlo colgado al lado.
     */
    report: {
      searchTitle: "Deadlock stats and match history",
      searchLead:
        "Search your Steam name and open a match. The report compares what you bought, and when, " +
        "against the players who won from the same spot — same hero, same kind of enemy team.",
      placeholder: "Steam name",
      search: "Search",
      searching: "Searching…",
      noAccounts: "No account by that name.",
      recent: (n: number) =>
        n === 1 ? "1 match in the last 30 days" : `${n} matches in the last 30 days`,
      history: "Recent matches",
      loadingMatch: "Loading the match…",
      notFound: "deadlock-api does not have that match yet.",
      apiDown:
        "deadlock-api is not answering. The match data comes from there, so there is nothing to show right now.",
      noReference:
        "Our reference table could not be loaded, so there is nothing to compare this match against.",
      win: "Win",
      loss: "Loss",
      reportTitle: "What this match cost you",
      /** Que pueda no haber nada que decir es parte del diseño, no un error. */
      clean:
        "Nothing to fix on the shopping side: what you bought, and when, matches the players who won from the same spot.",
      measured: (band: string, matches: string) =>
        `Measured against ${band} — ${matches} matches since the current patch.`,
      pickPlayer: "Pick a player",
      you: "Report shown for",
      grade: "Grade",
      noGrade: "Not enough matches on this hero to grade it.",
      gradeHow: (letter: string, hero: string) =>
        `${letter} is where this ${hero} lands among every ${hero} in matches this long, on souls, ` +
        "hero damage and deaths — each one as a share of their own team, so the team's luck cancels out.",
      signals: { souls: "Souls", damage: "Damage", deaths: "Deaths" },
      /** El "de lo típico" que va al lado de cada barra del desglose. */
      typical: (x: string) => `typical ${x}`,
      /**
       * El veredicto de la nota, en una oración.
       *
       * **Existe porque tres barras no contestan "¿por qué C+?".** Obligan a
       * saber para qué lado es bueno cada una y cuál pesa más; la oración lo
       * dice y las barras quedan como el detalle que la respalda.
       */
      costMost: (p: { signal: string; mine: string; typical: string; hero: string }) =>
        `What cost you most: ${p.signal.toLowerCase()}. Your share was ${p.mine} of the team's, ` +
        `where a typical ${p.hero} sits at ${p.typical}.`,
      helpedMost: (p: { signal: string; mine: string; typical: string; hero: string }) =>
        `Nothing dragged the grade down — all three landed on the good side. The one that helped ` +
        `most was ${p.signal.toLowerCase()}: ${p.mine} of the team's, against ${p.typical} for a typical ${p.hero}.`,
      backToMatches: "Back to the match list",
      backToSearch: "Search a player",
      noRank: "No ranked matches yet",
      /** Mientras el pedido del rango no volvio. NO afirma nada sobre el jugador. */
      rankUnknown: "Rank unavailable right now",
      /** Qué parte de los jugadores con rango está por debajo (2026-12-09, `badge-distribution` del sitio). */
      rankShare: (p: string) => `Above ${p} of ranked players`,
      calibrating: (done: number, total: number) => `Calibrating · ${done} of ${total}`,
      /** Debajo de la insignia de rango: cuántas de calibración faltan. */
      calibratingLeft: (left: number) =>
        left === 1 ? "1 placement match to go" : `${left} placement matches to go`,
      stats: {
        matches: "Matches",
        winRate: "Win rate",
        kda: "K/D/A",
        souls: "Souls per minute",
        top: "Most played",
        lastHitsDenies: "Last hits / denies",
      },
      /** Los títulos de las tarjetas de la columna lateral del perfil. */
      cards: {
        profile: "Player",
        heroes: "Most played",
        activity: "Activity",
        placings: "World ranking",
        climb: "Next rank",
      },
      /** La imagen para compartir el perfil. */
      share: {
        button: "Share card",
        making: "Drawing…",
        download: "Download image",
        copyLink: "Copy link",
        copied: "Link copied",
        alt: (name: string) => `${name}'s Deadlock card`,
        labels: {
          rank: "Current rank",
          peak: "Season peak",
          matches: "Matches",
          winRate: "Win rate",
          kda: "K/D/A",
          heroes: "Most played",
        },
      },
      /** Tu build contra la de tu banda con el mismo héroe. */
      buildVs: {
        title: "Your build vs your band",
        lead: (band: string) => `What you buy differently from ${band} players on the same hero, this season. Items of 1,600 souls and up.`,
        pick: "Hero",
        more: "You buy more often",
        skip: "You skip",
        later: "You buy later",
        earlier: "You buy earlier",
        rate: (mine: string, band: string) => `${mine} of your games · band ${band}`,
        minute: (mine: string, band: string) => `min ${mine} · band ${band}`,
        same: "Your buys match your band's on this hero.",
        none: "No item data for your matches this season yet.",
        loading: "Comparing your buys…",
        failed: "Could not compare your build right now.",
      },
      /** Tus héroes contra tu banda, cada uno contra el mismo héroe. */
      heroVs: {
        title: "Your heroes vs your band",
        lead: (band: string) =>
          `Ranked this season. Each hero against ${band} players on that same hero: 50 is their median, higher is better.`,
        cols: { souls: "Souls", damage: "Dmg", kda: "KDA", deaths: "Deaths" },
        colsFull: {
          souls: "Souls per minute",
          damage: "Damage per minute",
          kda: "KDA",
          deaths: "Deaths per match (fewer is better)",
        },
        overall: "Overall",
        matches: (n: number) => (n === 1 ? "1 match" : `${n} matches`),
        loading: "Measuring each hero…",
        failed: "Could not measure your heroes right now.",
        none: "Play 5 ranked matches with a hero this season to measure it.",
      },
      /** Suerte de rango: el rango de tus compañeros contra el de tus rivales. */
      luck: {
        title: "Rank luck",
        lead: (n: number) => `Your last ${n} ranked matches, by every player's current rank.`,
        mates: "Your teammates",
        enemies: "Your opponents",
        gap: (n: string, one: boolean, above: boolean) =>
          `Your side averaged ${n} ${one ? "sub-rank" : "sub-ranks"} ${above ? "above" : "below"} theirs`,
        even: "Even: both sides averaged the same rank.",
        lower: (k: number, n: number, w: number) => `Lower-ranked side in ${k} of ${n} · won ${w}`,
        higher: (k: number, n: number, w: number) => `Higher-ranked side in ${k} of ${n} · won ${w}`,
        loading: "Checking every player's rank…",
        failed: "Could not check the ranks right now.",
        thin: "Not enough ranked matches with known ranks yet.",
      },
      /** "Vos contra tu banda": tus promedios contra los de tu banda. */
      vsBand: {
        title: "You vs your band",
        lead: (band: string) =>
          `Your ranked averages this season against players in ${band} lobbies. The dot is you; the tick is the band's median.`,
        loading: "Measuring your band…",
        failed: "Could not measure your band right now.",
        /** Por debajo de la mediana se dice al revés: "mejor que el 32 %" suena a elogio y es lo contrario. */
        betterThan: (pct: number) => (pct >= 50 ? `better than ${pct}%` : `worse than ${100 - pct}%`),
        median: (v: string) => `median ${v}`,
        note: "Percentiles are interpolated from the band's published distribution (DDSketch, ≤1% relative error).",
        metrics: {
          net_worth_per_min: "Souls per minute",
          player_damage_per_min: "Damage per minute",
          kda: "KDA",
          last_hits: "Last hits per match",
          deaths: "Deaths per match",
          accuracy: "Accuracy",
          kills: "Kills per match",
          assists: "Assists per match",
          crit_shot_rate: "Headshot rate",
          denies: "Denies per match",
          neutral_damage_per_min: "Jungle damage per minute",
          boss_damage_per_min: "Objective damage per minute",
          self_healing_per_min: "Self-healing per minute",
        },
      },
      /** La pestaña Rendimiento: lo mismo que "vos contra tu banda", en más métricas. */
      performance: {
        standoutTitle: "What sets you apart",
        standoutLead: (band: string) => `Your ranked averages against players in ${band} lobbies, best and worst first.`,
        strengths: "Where you're ahead",
        weaknesses: "Where you fall behind",
        noWeakness: "Nothing below your band's median. Solid all around.",
        noStrength: "Nothing above your band's median yet.",
        line: (pct: number) => (pct >= 50 ? `better than ${pct}% of your band` : `worse than ${100 - pct}% of your band`),
        seeAll: "See all your numbers",
        noRank: "This needs a ranked badge: play ranked this season and your numbers show up here.",
        groups: {
          fight: { title: "Fighting", lead: "How much you hurt the enemy team and how often you take part in kills." },
          aim: { title: "Aim", lead: "How many of your shots land, and how often you hit the head." },
          souls: { title: "Souls", lead: "How fast you build your bank: troopers, denies and the jungle." },
          objectives: { title: "Objectives", lead: "Damage to guardians, walkers, shrines and the Patron, per minute of match." },
          survive: { title: "Staying alive", lead: "Deaths cost souls and map time. Fewer is better." },
        },
      },
      /**
       * "Rango en el tiempo": tu rango después de cada clasificatoria. El par
       * de `profile.lp` de TFT, con el neto en subniveles y no en LP.
       */
      rankHistory: {
        patch: (d: string) => `Big patch · ${d}`,
        title: "Rank over time",
        lead: "Your rank after every ranked match this season. Each dot is one match.",
        net: (n: number) =>
          n === 0
            ? "No change"
            : `${n > 0 ? "+" : "−"}${Math.abs(n)} ${Math.abs(n) === 1 ? "sub-rank" : "sub-ranks"}`,
        since: (matches: number, day: string) =>
          `over ${matches} ranked ${matches === 1 ? "match" : "matches"} since ${day}`,
        /** Sólo cuando el pico quedó atrás: si estás en él, ya se ve. */
        peak: (rank: string) => `Peak ${rank}`,
        point: (rank: string, day: string) => `${rank} · ${day}`,
        alt: (first: string, last: string) => `Rank over time, from ${first} to ${last}.`,
      },
      /**
       * La etiqueta del puesto mundial, al lado del rango.
       *
       * `worldTagLabel` es la palabra corta que precede al número: sin ella,
       * "#412" al lado de un rango se lee como un subnivel del rango.
       */
      worldTagLabel: "World",
      worldTagTitle: (of: string, min: number) =>
        `Out of ${of} players with ${min}+ ranked matches this season`,
      steamProfile: "Steam profile",
      /**
       * Los rótulos de la lista de partidas.
       *
       * **Existen porque una cifra sin rótulo no es un dato.** ZoTaD miró su
       * propio historial y no supo qué era "190/5" al lado del KDA: eran golpes
       * de gracia y denies.
       */
      histCols: {
        hero: "Hero",
        result: "Result",
        grade: "Grade",
        kda: "K/D/A",
        farm: "LH/DN",
        souls: "Souls",
        // "Time" y no "Length": el rótulo vive en una columna de 3,8rem y "Length"
        // pedía 69px de los 55 que tenía. Y para un mm:ss "Time" dice lo mismo.
        length: "Time",
        rank: "Rank",
        when: "When",
      },
      /** Los mismos rótulos, enteros, para el tooltip de la cabecera. */
      histColsFull: {
        kda: "Kills / Deaths / Assists",
        farm: "Last hits / Denies",
      },
      rankUp: "Rank up",
      rankUpTitle: (from: string, to: string) => `Rank up in this match: ${from} → ${to}`,
      /**
       * El filtro de modo, que manda sobre el perfil entero.
       *
       * Los `title` dicen **qué entra en cada uno**, porque "Normal" es el que
       * no se adivina: es todo lo que no es ranked ni pelea callejera, y ahí
       * caen también las partidas de `match_mode` 4 anteriores al reset.
       */
      scopes: {
        label: "Game mode",
        name: {
          all: "All",
          ranked: "Ranked",
          normal: "Normal",
          brawl: "Street Brawl",
        },
        title: {
          all: "Every match in the history",
          ranked: "Ranked matches since ranked opened",
          normal: "Everything that isn't ranked or Street Brawl",
          brawl: "Street Brawl matches",
        },
        /** Cuando el modo elegido no tiene ni una partida. */
        empty: "No matches in this mode.",
      },
      seasons: {
        label: "Season",
        name: (id: number) => `Season ${id}`,
        all: "All time",
        title: (id: number, current: boolean) =>
          current ? `Season ${id}, the current one` : `Season ${id}, already over`,
        allTitle: "Every match, every season",
        peak: "Season peak",
        final: (season: number) => `Season ${season} final`,
      },
      /**
       * Cuántos héroes lo tienen en el top 100 del mundo.
       *
       * Dice **cuántos**, no "estás rankeado": el número es el logro. Con uno
       * solo la frase cambia, porque "1 héroes" delata una plantilla.
       */
      placingsLead: (n: number, season: number, final: boolean) =>
        (n === 1 ? "Top 100 in the world with 1 hero" : `Top 100 in the world with ${n} heroes`) +
        ` · Season ${season}${final ? " final standings" : ""}.`,
      placingTitle: (hero: string, place: number) => `#${place} in the world with ${hero}`,
      /** El botón que alarga la lista de partidas. Copiado de op.gg, que corta en 20. */
      showMore: "Show more matches",
      /**
       * El calendario de actividad: doce semanas de puntos, uno por día.
       *
       * La leyenda nombra los dos extremos y nada más — un heatmap con cinco
       * rótulos explica menos que uno con dos.
       */
      activity: {
        weeks: (n: number) => `Last ${n} weeks`,
        won: "More wins",
        lost: "More losses",
        none: "Didn't play",
        day: (date: string, wins: number, losses: number) =>
          `${date} · ${wins}W ${losses}L`,
      },
      /**
       * Compañeros y rivales recurrentes.
       *
       * **El texto dice el piso** —dos partidas— porque sin eso la lista parece
       * "toda la gente con la que jugaste" y en realidad es la que se repite.
       */
      peers: {
        matesTitle: "Teammates",
        enemiesTitle: "Rivals",
        matesLead: "Who you've played with at least twice, and how it went.",
        enemiesLead: "Who you've run into at least twice, and how it went.",
        matches: (n: string) => `${n} together`,
        against: (n: string) => `${n} against`,
        rowTitle: (name: string, matches: number, wins: number, losses: number) =>
          `${name} · ${matches} matches · ${wins}W ${losses}L`,
      },
      /**
       * La carrera por héroe, que **no sigue al filtro de modo**.
       *
       * `lead` es la frase que lo dice. Sin ella, un winrate de carrera debajo
       * de un perfil filtrado a clasificatorias se lee como el de esa pestaña.
       */
      career: {
        title: "Your heroes",
        lead: (season: number | null) =>
          season ? `Each hero in Season ${season}, all modes, not just the matches listed.` : "Your whole career with each hero, not just the matches listed.",
        cols: { matches: "Games", winRate: "Win", accuracy: "Accuracy" },
        record: (wins: number, losses: number) => `${wins}W ${losses}L`,
        crit: (rate: string) => `${rate} crit shots`,
      },
      /** Los héroes con los que te va mejor que a tu rango. Ver `deadlockHeroFit.ts`. */
      heroFit: {
        title: "Heroes worth playing more",
        lead: (band: string, min: number) =>
          `Where your career win rate beats what each hero gets in ${band} lobbies. Heroes with ${min}+ games; ` +
          "more games weigh more.",
        you: (wr: string) => `You: ${wr}`,
        games: (n: number) => `${n} games`,
        band: (wr: string) => `vs ${wr} at your rank`,
        none: "No hero is clearly doing better for you than for your rank yet.",
      },
      /** El título de una fila del historial: qué son los dos números que van juntos. */
      farmTitle: (lastHits: number, denies: number) => `${lastHits} last hits, ${denies} denies`,
      /** El botón de un héroe en "Most played": filtra el historial a ese héroe. */
      filterByHero: (hero: string) => `Filter by ${hero}`,
      /**
       * Cuántas de las filas elegidas se están dibujando.
       *
       * El tope de 40 es de presentación, no de datos (ver `HISTORY_DISPLAY_CAP`
       * en `DeadlockPlayer.tsx`): el filtro y el resumen siguen mirando todo lo
       * elegido, sólo la lista visible se corta. La frase tiene que decirlo o el
       * "40" se lee como el total real.
       */
      shown: (visible: number, total: number) => {
        if (visible >= total) return total === 1 ? "1 match" : `${total} matches`;
        return `Showing the ${visible} most recent of ${total} matches`;
      },
      /**
       * La racha, la forma y de qué corpus salen.
       *
       * **Ranked abrió el 2026-07-30, hace 13 días a la fecha de este trabajo.**
       * Por eso casi todas las cuentas caen hoy en `fallback`, y la frase de
       * respaldo está escrita para que la lea un jugador cualquiera un día
       * cualquiera — no como una disculpa por falta de datos.
       */
      traits: {
        title: "Traits",
        lead: "What your matches say about how you play. Each tag comes from a fixed rule, with the number that triggered it.",
        list: {
          farmer: ["Strong farmer", (v: string) => `More souls per minute than ${v}% of your rank`],
          lowFarm: ["Low farm", (v: string) => `${v}% of your rank farms more souls per minute`],
          damageDealer: ["Heavy hitter", (v: string) => `More hero damage per minute than ${v}% of your rank`],
          lowDamage: ["Low damage", (v: string) => `${v}% of your rank deals more damage per minute`],
          sharpshooter: ["Sharpshooter", (v: string) => `More accurate than ${v}% of your rank`],
          sprayer: ["Wild aim", (v: string) => `${v}% of your rank is more accurate`],
          survivor: ["Hard to kill", (v: string) => `Dies less than ${v}% of your rank`],
          diesALot: ["Dies a lot", (v: string) => `${v}% of your rank dies less`],
          lastHitter: ["Clean last hits", (v: string) => `More last hits than ${v}% of your rank`],
          missesLastHits: ["Misses last hits", (v: string) => `${v}% of your rank gets more last hits`],
          cleanKda: ["Strong KDA", (v: string) => `Better KDA than ${v}% of your rank`],
          roughKda: ["Weak KDA", (v: string) => `${v}% of your rank has a better KDA`],
          hotStreak: ["On a streak", (v: string) => `${v} wins in a row`],
          coldStreak: ["Losing streak", (v: string) => `${v} losses in a row`],
          inForm: ["In form", (v: string) => `Won ${v} of your recent matches`],
          outOfForm: ["Out of form", (v: string) => `Won only ${v} of your recent matches`],
          climbing: ["Climbing", (v: string) => `Up ${v} sub-ranks this season`],
          falling: ["Sliding", (v: string) => `Down ${v} sub-ranks this season`],
          winning: ["Winning record", (v: string) => `${v} win rate over the matches measured`],
          losing: ["Losing record", (v: string) => `${v} win rate over the matches measured`],
          oneTrick: ["One-trick", (v: string, hero: string) => `${v} of your matches are on ${hero}`],
          specialist: ["Specialist", (v: string, hero: string) => `${v} win rate on ${hero}`],
          stubborn: ["Stubborn pick", (v: string, hero: string) => `${v} win rate on ${hero}, your most played`],
          widePool: ["Pool too wide", (v: string) => `${v} different heroes in your last 30 matches`],
          closer: ["Closes long games", (v: string) => `${v} win rate in matches over 40 minutes`],
          fadesLate: ["Fades late", (v: string) => `${v} win rate in matches over 40 minutes`],
          winsEarly: ["Fast finisher", (v: string) => `${v} win rate in matches under 25 minutes`],
          losesEarly: ["Folds early", (v: string) => `${v} win rate in matches under 25 minutes`],
          tilts: ["Tilts", (v: string) => `${v} win rate right after a loss`],
          bouncesBack: ["Bounces back", (v: string) => `${v} win rate right after a loss`],
          fadesInSessions: ["Runs out of steam", (v: string) => `${v} win rate from the fourth match of a session on`],
          warmsUp: ["Warms up", (v: string) => `${v} win rate from the fourth match of a session on`],
          duo: ["Better together", (v: string) => `${v} win rate with your best regular teammate (5+ games together)`],
          soloQueue: ["Solo player", (v: string) => `No regular teammate across ${v} matches`],
          grinder: ["Grinder", (v: string) => `${v} matches in the last two weeks`],
          mostSouls: ["Richest in the lobby", (v: string) => `${v} souls, the most in the match`],
          topDamage: ["Top damage", (v: string) => `${v} hero damage, the most in the match`],
          teamRichest: ["Richest on the team", (v: string) => `${v} of the team's souls`],
          teamTopDamage: ["Team's top damage", (v: string) => `${v} of the team's hero damage`],
          carriedDamage: ["Carried the damage", (v: string) => `${v} of the team's hero damage`],
          objectives: ["Objective taker", (v: string) => `${v} of the team's objective damage, the most in the match`],
          healer: ["Team healer", (v: string) => `${v} of the team's healing`],
          untouchable: ["Untouchable", (v: string) => `Only ${v} deaths`],
          killLeader: ["Kill leader", (v: string) => `${v} kills, the most in the match`],
          playmaker: ["Playmaker", (v: string) => `${v} assists, the most in the match`],
          everywhere: ["In every fight", (v: string) => `Took part in ${v} of the team's kills`],
          efficient: ["More with less", (v: string) => `${v} of the team's damage on a smaller share of its souls`],
          diedMost: ["Died the most", (v: string) => `${v} deaths, the most in the match`],
          lowImpact: ["Low impact", (v: string) => `Only ${v} of the team's hero damage`],
          farmedNotFought: ["Farmed, didn't fight", (v: string) => `Just ${v} of the team's damage on a bigger share of its souls`],
          poorest: ["Poorest in the lobby", (v: string) => `${v} souls, the fewest in the match`],
          absent: ["Missing from fights", (v: string) => `Took part in only ${v} of the team's kills`],
          noObjectives: ["Ignored objectives", (v: string) => `${v} of the team's objective damage`],
          fastStart: ["Fast start", (v: string) => `#${v} in souls at minute 10`],
          lateBloomer: ["Late bloomer", (v: string) => `Bottom half at minute 10, #${v} in souls at the end`],
          lostLead: ["Lost the lead", (v: string) => `Top 3 in souls at minute 10, #${v} at the end`],
          comeback: ["Comeback", (v: string) => `The team had ${v} fewer souls than the enemy at one point and still won`],
          threwLead: ["Threw a lead", (v: string) => `The team had ${v} more souls than the enemy at one point and lost`],
          focused: ["Enemy's target", (v: string) => `Took ${v} damage, the most in the match`],
        } as Record<string, [string, (v: string, hero: string) => string]>,
      },
      streakForm: {
        title: "Recent form",
        streakWin: (n: number) => `${n} wins in a row`,
        streakLoss: (n: number) => `${n} losses in a row`,
        window: (n: number) => (n === 1 ? "Last match" : `Last ${n}`),
        ranked: (n: number) => `Based on your ranked matches this season — ${n} so far.`,
        fallback: (n: number, min: number) => {
          const cuantas = n === 0 ? "no ranked matches yet" : n === 1 ? "only 1 ranked match" : `only ${n} ranked matches`;
          return `Ranked just opened this season, and you have ${cuantas} — this measures every match until you reach ${min}.`;
        },
        /**
         * Con un modo elegido a mano: dice cuál y sobre cuántas mide.
         *
         * **Una frase por modo y no una plantilla con el nombre adentro**: en
         * español "partidas de {Clasificatorias}" no se puede armar pegando el
         * rótulo de la pastilla, y forzarlo daba "partidas de clasificatorias".
         */
        scoped: {
          ranked: (n: number) =>
            n === 1 ? "Based on 1 ranked match." : `Based on your ${n} ranked matches.`,
          normal: (n: number) =>
            n === 1 ? "Based on 1 normal match." : `Based on your ${n} normal matches.`,
          brawl: (n: number) =>
            n === 1
              ? "Based on 1 Street Brawl match."
              : `Based on your ${n} Street Brawl matches.`,
        },
      },
      /**
       * Los rótulos del marcador.
       *
       * Cortos porque son encabezados de columna, y **no abreviados a una
       * letra**: "OBJ" se entiende, "O" no. El número exacto de cada celda vive
       * en su `title`, así que la columna puede ser corta sin perder nada.
       */
      cols: {
        player: "Player",
        souls: "Souls",
        kda: "K/D/A",
        damage: "Damage",
        obj: "Objectives",
        heal: "Healing",
        items: "Items",
      },
      soulsTitle: "Who was ahead on souls",
      soulsLead: (team: string, souls: string) => `${team} ahead by ${souls}`,
      soulsNote:
        "The chart is the gap between both teams' total souls: above the line Hidden King leads, below it Archmother. Move over it to read any moment; the bars show each player's souls at that time.",
      buildTitle: "What they bought, in order",
      boughtAt: (m: string) => `bought at minute ${m}`,
      adviceTitle: "What the shopping cost",
      /**
       * Las nueve familias. **Ninguna afirma sin decir contra qué**: siempre
       * aparece qué hicieron los que ganaron desde la misma situación, porque esa
       * comparación es lo único que convierte una observación en un consejo.
       */
      families: {
        resist: (p: { share: string; rate: string; item: string; spirit: boolean }) =>
          `${p.share} of the damage you took was ${p.spirit ? "spirit" : "bullet"}, and you finished ` +
          `without any ${p.spirit ? "spirit" : "bullet"} resist. ${p.rate} of the players who won ` +
          `against a team like that had ${p.item}.`,
        skipped: (p: { rate: string; item: string }) =>
          `${p.rate} of the players who won this matchup finished with ${p.item}, and you did not buy it.`,
        late: (p: { rate: string; item: string; mine: string; theirs: string }) =>
          `You bought ${p.item} at minute ${p.mine}. Among the ${p.rate} of winners who finish with it, ` +
          `the median buy is minute ${p.theirs}.`,
        unupgraded: (p: { rate: string; item: string; from: string }) =>
          `You finished the match still on ${p.from}. ${p.rate} of the winners upgraded it to ${p.item}.`,
        souls: (p: { mine: string; theirs: string }) =>
          `You ended the match sitting on ${p.mine} unspent souls. The winners on this hero ended on ${p.theirs}.`,
        slots: (p: { mine: string; theirs: string }) =>
          `You finished with ${p.mine} items. The winners on this hero finished with ${p.theirs}.`,
        split: (p: { weapon: string; vitality: string; spirit: string; theirs: string }) =>
          `You spent ${p.weapon} weapon, ${p.vitality} vitality, ${p.spirit} spirit. ` +
          `The winners on this hero spent ${p.theirs}.`,
        imbue: (p: { rate: string }) =>
          `You did not imbue any ability. ${p.rate} of the winners on this hero imbued one.`,
        sold: (p: { item: string; rate: string; at: string }) =>
          `You sold ${p.item} at minute ${p.at}. Only ${p.rate} of the winners who bought it sold it.`,
      },
    },

    /**
     * La escalera de rangos.
     *
     * **"Matches" y "Players" son dos preguntas distintas y por eso son un
     * toggle y no dos gráficos**: uno dice a qué nivel se está jugando y el otro
     * cuánta gente hay en cada escalón. Puestos uno al lado del otro, nadie
     * miraría el segundo.
     */
    /**
     * La curva de maestría, adentro de la fila del héroe.
     *
     * **El "caveat" no es una nota al pie que se pueda sacar.** La banda fija el
     * nivel de la sala, no la habilidad de la persona, así que parte de la subida
     * puede ser que quien acumuló partidas con un héroe sea además mejor jugador.
     * Lo que sostiene que igual mide al héroe es que el efecto **varía**: de −4,4
     * a +8,6 puntos entre los 38. Un sesgo global daría lo mismo para todos.
     */
    mastery: {
      title: "What practice buys",
      /**
       * **Dice los extremos en vez de afirmar una dirección**, y no es timidez.
       * La primera versión decía "gana X puntos más", que con un `boost` negativo
       * imprimía "gana −4,4 puntos más" — y encima no todas las curvas suben
       * parejo: McGinnis va 54,6 → 58,0 → 54,4 → 50,2. Resumir eso con una
       * flecha sería inventarle una tendencia que los cuatro tramos desmienten.
       */
      lead: (a: string, from: number, b: string, to: number) =>
        `Win rate goes from ${a} with ${from}+ games on this hero to ${b} with ${to}+.`,
      games: (from: number) => `${from}+ games`,
      caveat:
        "Measured inside one rank band, so the lobby level is held fixed. It does not separate " +
        "learning the hero from being a better player to begin with.",
    },

    /**
     * Remontadas (2026-09-30): cuánto vale ir adelante o atrás en almas en cada
     * minuto. La pregunta más repetida de los foros después del parche del 16/9.
     */
    map: {
      title: "Deadlock map,",
      accent: " minute by minute",
      lead:
        "Every jungle camp, crate, statue and objective on the Deadlock map: how much health it has, " +
        "how many souls it gives and when it spawns. Build a farming route and see how long it takes with each hero.",
      alt: "Deadlock map with jungle camps, crates and objectives",
      layers: "Layers",
      groups: { jungle: "Jungle", loot: "Loot", objectives: "Objectives", places: "Places" },
      kinds: {
        "camp-small": ["Small camp", "Small camps"],
        "camp-medium": ["Medium camp", "Medium camps"],
        "camp-large": ["Large camp", "Large camps"],
        vault: ["Sinner's Sacrifice", "Sinner's Sacrifices"],
        midboss: ["Mid Boss", "Mid Boss"],
        crate: ["Crate", "Crates"],
        "tough-crate": ["Reinforced crate", "Reinforced crates"],
        statue: ["Golden statue", "Golden statues"],
        health: ["Health pickup", "Health pickups"],
        buff: ["Bridge buff", "Bridge buffs"],
        walker: ["Walker", "Walkers"],
        "base-guardian": ["Base Guardian", "Base Guardians"],
        shrine: ["Shrine", "Shrines"],
        patron: ["Patron", "Patrons"],
        shop: ["Shop", "Shops"],
      },
      about: {
        "camp-small": "The first camps to spawn and the fastest to come back.",
        "camp-medium": "The bulk of the jungle: most camps on the map are this size.",
        "camp-large": "The toughest regular camps, and the most souls per clear.",
        vault: "A machine you punch for souls. Some are guarded by creatures.",
        midboss: "Spawns with the match and gains health every minute. Each respawn comes sooner, down to a floor.",
        crate: "Break it for souls; it does not always drop them. Crates come back in groups, each on its own clock.",
        "tough-crate": "Only a heavy melee hit breaks it. It always drops souls, twice as many as a regular crate.",
        statue: "Break it for a permanent stat boost. Statues come back in groups, each on its own clock.",
        health: "A floating heal that anyone can grab.",
        buff: "A temporary power-up that spawns on a timer.",
        walker: "The second objective of each lane.",
        "base-guardian": "Two guard each lane's entrance to the base.",
        shrine: "Both have to fall before the Patron can be damaged.",
        patron: "The final objective. It has several phases, so no single health figure is shown.",
        shop: "Where items are bought.",
      },
      units: {
        weak: (n: number) => `${n} small`,
        normal: (n: number) => `${n} medium`,
        strong: (n: number) => `${n} large`,
        vault: (n: number) => (n === 1 ? "1 machine" : `${n} machines`),
        boss: () => "1 boss",
      },
      mode: { label: "What a click does", inspect: "Look around", route: "Build a route" },
      panel: { info: "Info", route: "Route", layers: "Layers" },
      /** Las familias de criaturas de la jungla, por el nombre de su retrato. */
      creatures: {
        barrel: "Barrel mimic",
        book: "Cursed book",
        drain_creature: "Drain creature",
        lantern: "Lantern spirit",
        mushroom: "Mushroom",
        plant: "Carnivorous plant",
        specimen: "Specimen",
        stagehand: "Stagehand",
        underground: "Tunnel dweller",
      },
      ticks: { small: "Small", crates: "Crates", medium: "Medium", large: "Large + Sacrifices" },
      route: {
        title: "Your route",
        lead: "Switch to Build a route and click camps, crates or statues in the order you would take them. Each click adds a stop; clicking it again removes it.",
        hint: "Building a route: click a mark to add it as the next stop, click it again to remove it.",
        hero: "Hero",
        dps: "Damage per second",
        suggest: "Suggest a route for",
        side: "Side",
        west: "Left jungle",
        east: "Right jungle",
        speed: (v: string) =>
          `Running at ${v} m/s. Damage per second starts at the hero's base weapon, reloads included: type your own to match a real game.`,
        empty: "No stops yet. Build one by clicking the map, or ask for a suggested route.",
        notUp: "not up yet",
        walk: "walk",
        clear: "clear",
        time: "Total time",
        souls: "Souls",
        repeat: "Whole route back in",
        repeatNote: (wait: string, last: string) =>
          `Counted from when you start. After you finish, that is a ${wait} wait; the last stop to come back is the ${last}.`,
        remove: "Remove this stop",
        addStop: "Add to route",
        removeStop: "Remove from route",
        share: "Copy link to this route",
        copied: "Link copied",
        undo: "Remove last stop",
        clearAll: "Clear route",
        note:
          "Times are estimates: walking is the straight-line distance plus 35% for walls and stairs, with no ziplines; clearing is the stop's health divided by the damage per second above. Crate souls are the average drop. Each stop starts its respawn clock when you clear it. Suggested routes only use camps that are up at the chosen minute.",
      },
      heat: {
        title: "Heat map",
        modes: { off: "Off", deaths: "Where they die", kills: "Where they kill" },
        team: "Team",
        band: "Rank",
        allRanks: "Every rank",
        slice: (m: number) => (m >= 30 ? "after minute 30" : `between minutes ${m} and ${m + 10}`),
        lead: (mode: "off" | "deaths" | "kills", team: string, slice: string, n: string, from: string, to: string) =>
          `${mode === "kills" ? "Kills by" : "Deaths of"} ${team} ${slice}: ${n} from ${from} to ${to}, every hero. Move the match time to see it change.`,
        missing: "No data for this rank and time yet.",
      },
      ziplines: "Lanes and ziplines",
      /** Por número de carril del juego: 1 amarillo, 4 azul, 6 verde. */
      lanes: { "1": "Yellow lane", "4": "Blue lane", "6": "Green lane" },
      minute: "Match time",
      timeNote:
        "Faded icons have not spawned yet at that time. Scroll or use the buttons to zoom, drag to move, click an icon for its details.",
      fromStart: "From the start",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      zoomReset: "Reset the view",
      pickTitle: "Pick a mark",
      pick: "Click any mark on the map to see what it is, how tough it is and when it spawns.",
      facts: {
        units: "Creatures",
        health: "Health",
        healthAt: (t: string) => `Total health at ${t}`,
        soulsAt: (t: string) => `Souls at ${t}`,
        dropChance: "Chance to drop them",
        first: "First spawn",
        respawn: "Respawns every",
      },
      table: {
        title: "Everything on the map",
        lead: "Health and souls are for a whole camp at the start of the match; where camps of one size differ, the range is shown.",
        what: "What",
        count: "On the map",
        health: "Health",
        souls: "Souls",
        first: "First spawn",
        respawn: "Respawns every",
        crateSouls: (v: string, perMin: string, chance: number) => `${v} + ${perMin}/min${chance < 100 ? ` · ${chance}%` : ""}`,
        note: (a: string, b: string) =>
          `Objectives are coloured by side: amber for ${a}, blue for ${b}. Crates and statues list one time per respawn group; a percentage is the chance that a crate drops its souls.`,
      },
    },
    draft: {
      kicker: "Team builder",
      title: "Deadlock draft:",
      titleBreak: " who wins?",
      lead:
        "Pick the six heroes on each side and see which team the draft favours, and why: how strong " +
        "each hero is at your rank, who counters whom and which heroes play well together.",
      amber: "Hidden King",
      sapphire: "Archmother",
      pick: "Pick a hero",
      pickFor: (team: string) => `Adding to ${team}`,
      empty: "Empty",
      remove: (name: string) => `Remove ${name}`,
      clear: "Clear",
      swap: "Swap sides",
      share: "Copy link",
      copied: "Link copied",
      chance: "Win chance",
      even: "Pick heroes to see the odds",
      why: "What tips it",
      none: "Nothing tips it yet",
      hero: (name: string, wr: string) => `${name} wins ${wr} at this rank`,
      counter: (a: string, b: string) => `${a} beats ${b}`,
      synergy: (a: string, b: string) => `${a} and ${b} play well together`,
      clash: (a: string, b: string) => `${a} and ${b} don't mix`,
      best: (team: string) => `Best next pick for ${team}`,
      accuracy: (pct: string, n: string) =>
        `The draft alone calls the winner in ${pct} of ${n} recent games at this rank. Players decide the rest.`,
      noModel: "No model for this rank yet.",
    },
    comebacks: {
      title: "Deadlock comebacks:",
      titleBreak: " what a lead is worth",
      lead:
        "Lose your lane, lose the game? How often a team wins by how many souls ahead or behind " +
        "it was at each minute of a ranked match.",
      headline: (minute: number, from: string, to: string, pct: string) =>
        `At minute ${minute}, ${from}–${to} behind: you win ${pct}`,
      headlineDeep: (minute: number, over: string) => `of teams over ${over} behind at minute ${minute} win`,
      headlineEarly: (minute: number, from: string, to: string) =>
        `still win at minute ${minute} from ${from}–${to} behind: the early game forgives`,
      oneIn: (n: number) => `1 in ${n}`,
      boardTitle: "Win rate by soul lead",
      boardLead:
        "Each cell: how often the team with that soul lead (or deficit) at that minute went on to win. " +
        "The lead is relative: souls ahead over the average of both teams.",
      minute: "Minute",
      behind: "Behind",
      ahead: "Ahead",
      even: "Even",
      thin: "Too few games",
      cell: (minute: number, range: string, pct: string, n: string) =>
        `Minute ${minute}, ${range}: ${pct} won (${n} games)`,
      sample: (n: string, from: string, to: string) => `${n} ranked games · ${from} to ${to}`,
      read:
        "How to read it: find the minute on the left and how far ahead or behind your team was; " +
        "the number is how often teams in that spot won.",
      compare: {
        title: "Before and after the comeback nerf",
        lead: (date: string, days: number) =>
          `The ${date} patch cut the comeback mechanics. Same ${days} days on each side, at minute 20.`,
        before: "Before",
        after: "After",
        lopsided: "Games already lopsided (10%+ apart)",
        back10: "Comebacks from 10–20% behind",
        back20: "Comebacks from over 20% behind",
      },
    },
    /**
     * **Se llama `ladder` y no `ranks` porque `deadlock.ranks` ya existe**: es el
     * rótulo del filtro por rango de la tier list. La primera versión de esta
     * copia lo pisaba en silencio — TypeScript no se queja de una clave repetida
     * en un objeto literal, sólo lo avisa el bundler.
     */
    ladder: {
      title: "Deadlock",
      titleBreak: " ranks",
      lead:
        "Season 1 reset every rank on July 30. This is the ladder rebuilding itself, " +
        "day by day — how many players sit at each rank, and where the games are being played.",
      view: { matches: "Matches", players: "Players" },
      /** "¿Dónde estás vos?": la pregunta que trae a la gente a una página de rangos. */
      /** Cuántos puntos da cada partida, medido (2026-09-30). */
      points: {
        title: "How many points a game gives",
        lead: (n: string, from: string, to: string) =>
          `Measured over ${n} ranked games, ${from} to ${to}. The number is what most players got.`,
        streakHead: "Win in a row",
        nth: (k: number, last: boolean) => (last ? `${k + 1}th+` : ["1st", "2nd", "3rd", "4th", "5th"][k] ?? `${k + 1}th`),
        avg: (pts: string) => `Average ${pts}`,
        loss: "Loss",
        shield: "Loss with a demotion shield",
        shieldNote: "The shield takes the hit (average)",
        calibration: "Calibrating, win / loss",
      },
      mine: {
        title: "Where are you?",
        pick: "Your rank",
        none: "Pick your rank to see how many players sit below it and how many wins you need to climb.",
        above: (n: string) => `of the ${n} ranked players measured today sit below you`,
        sub: (tier: string, sub: number) => `${tier} ${sub}`,
      },
      calc: {
        title: "How many wins to rank up?",
        progress: "Points into this sub-rank",
        streak: "Wins in a row",
        streakN: (n: number, last: boolean) => (last ? `${n}+` : String(n)),
        nextSub: "Next sub-rank",
        nextTier: "Next rank",
        drop: "Losses to drop a sub-rank",
        wins: (n: number) => (n === 1 ? "1 win" : `${n} wins`),
        losses: (n: number) => (n === 1 ? "1 loss" : `${n} losses`),
        far: "200+ wins",
        to: (name: string) => `to ${name}`,
        eternus:
          "Eternus sub-ranks are percentile cuts redrawn every day, so there is no fixed number of wins to count.",
        note: (win: string, loss: string) =>
          `Counts straight wins at today's points: ${win} a win, more from the third in a row on; ${loss} a loss. Demotion shields are left out.`,
      },
      viewNote: {
        matches: "Where the games are being played, from each lobby's average rank.",
        players: "How many players we have seen at each rank, counted once, at their latest one.",
      },
      /**
       * El cartel de calibración. Lleva el número que lo respalda: una etiqueta
       * sin el dato que la sostiene es una opinión.
       */
      calibrating: (pct: string, ranked: string, seen: string) =>
        `Only ${pct} of players have finished placement so far (${ranked} of ${seen} accounts). ` +
        "The ones who finished first are the ones who play the most, who tend to sit higher — " +
        "so the top ranks look fuller than they are. This corrects itself as the rest calibrate.",
      players: "players",
      matches: "matches",
      /** El título de la caja del histograma (dirección A, 2026-09-16). */
      byRank: "By rank",
      day: "By day",
      empty: "No ranked matches yet.",
      /**
       * Los dos lados del mapa.
       *
       * **Cuál es cuál se verificó por dos caminos, porque suponerlo habría sido
       * publicar el resultado dado vuelta.** Los colores del juego
       * (`assets.deadlock-api.com/v2/colors`) traen `team1_color` en ámbar
       * (212,134,11) y `team2_color` en zafiro (77,117,195); el snapshot numera
       * desde cero, así que `Team0` es el ámbar. Lo confirma que nuestro `Team0`
       * dio 50,31% global y 52,44% en Eternus contra el 50,3% y 52,5% que
       * statlocker publica para Hidden King.
       *
       * **Los nombres van escritos acá y no bajados del catálogo**, al revés que
       * héroes, ítems y rangos: la API de assets no publica los nombres de los
       * patronos. Son nombres propios y no se traducen, como "Bebop". Ojo: "Amber
       * Hand" y "Sapphire Flame" son los nombres **viejos**, renombrados en el
       * update *Old Gods, New Blood*.
       */
      sides: {
        title: "Which side wins",
        lead:
          "Deadlock is not symmetrical, and the gap grows with rank. Measured on ranked matches only.",
        overall: (pct: string, err: string) => `${pct} ± ${err}`,
        team0: "Hidden King",
        team1: "Archmother",
        /** Cuando ningún rango llega solo: se dice qué falta, no se dibuja ruido. */
        thin: (min: string) =>
          `Not enough ranked games yet to break this down by rank — each one needs about ${min}. ` +
          "It fills in on its own as the ranked pool grows.",
      },
    },
    /**
     * La tarjeta de build. Los nombres de build ("Spirit DPS", "Weapon Vampiric")
     * son **vocabulario nuestro**, no del juego, así que viven acá y no se bajan
     * del catálogo — al revés que los nombres de héroes, ítems y habilidades.
     */
    /** El armador de builds (`/deadlock/builder`). Ver `DeadlockBuilder.tsx`. */
    builder: {
      kicker: "Build maker",
      title: "Deadlock build maker",
      lead:
        "Pick a hero and twelve items from the game's own shop. You get the souls, the investment " +
        "bonus and how close it is to the builds people actually win with.",
      pickHero: "Pick a hero",
      shop: "Shop",
      /** La pestaña "todo" de la barra lateral de la tienda nueva (City Never Sleeps). */
      all: "All items",
      /** Los filtros de la tienda nueva: se muestran los objetos con cualquiera de los elegidos. */
      filters: {
        label: "Filter the shop",
        clear: "Clear filters",
        count: (n: number) => (n === 1 ? "1 item" : `${n} items`),
      },
      cats: { weapon: "Weapon", vitality: "Vitality", spirit: "Spirit" },
      showValue: "Show measured value",
      valueNote: "The number on each card: win-rate points over what its price usually gives, from the item tier list.",
      yourBuild: "Your build",
      slotsUsed: (n: number, max: number) => `${n} / ${max}`,
      emptySlot: "Empty slot",
      remove: (item: string) => `Remove ${item}`,
      add: (item: string) => `Add ${item}`,
      investment: "Soul investment",
      damage: { weapon: "weapon damage", vitality: "bonus health", spirit: "spirit power" },
      next: (souls: string, bonus: string) => `next: ${souls} → ${bonus}`,
      maxed: "top of the ladder",
      similar: "Closest measured builds",
      similarRow: (games: string, wr: string) => `${games} games · ${wr} won`,
      noSimilar: "Add items to compare with the builds people play.",
      copyLink: "Copy link",
      copied: "Copied!",
      clear: "Clear",
      loadMostPlayed: "Start from the most played",
      upgradeSticker: "Upgrade",
      activeTag: "Active",
      imbueTag: "Imbue",
      owned: "Purchased",
      starred: (hero: string) => `In ${hero}'s most played build`,
      itemValue: "Item value",
      modes: { build: "Final build", guide: "Buy guide" },
      modeHint: {
        build: "Clicking an item adds it to your 12 slots.",
        guide: "Clicking an item adds it to the selected category.",
      },
      addedTo: (item: string, cat: string) => `${item} added to ${cat}.`,
      stats: {
        title: "Hero stats",
        note: "The game's base numbers plus what each item always gives. Conditional effects are not counted.",
        labels: {
          bulletDamage: "Bullet damage",
          pellets: "Bullets per shot",
          dps: "DPS",
          magazineDamage: "Damage per magazine",
          clip: "Ammo",
          fireRate: "Shots per second",
          reload: "Reload time",
          weaponDamage: "Weapon damage",
          bulletVelocity: "Bullet velocity",
          bulletLifesteal: "Bullet lifesteal",
          lightMelee: "Light melee",
          heavyMelee: "Heavy melee",
          health: "Health",
          healthRegen: "Health regen",
          outOfCombatRegen: "Out of combat regen",
          bulletResist: "Bullet resist",
          spiritResist: "Spirit resist",
          meleeResist: "Melee resist",
          debuffResist: "Debuff resist",
          moveSpeed: "Move speed",
          sprintSpeed: "Sprint speed",
          stamina: "Stamina",
          spiritPower: "Spirit power",
          cooldownReduction: "Cooldown reduction",
          abilityRange: "Ability range",
          abilityDuration: "Ability duration",
          spiritLifesteal: "Spirit lifesteal",
        } as Record<string, string>,
      },
      editor: {
        title: "Build editor",
        lead: "Like the game's: categories with a name and a note, items in buying order. Drag cards to reorder them or move them between categories, and drag the corner to resize a box.",
        addCategory: "Add category",
        newCategory: "New category",
        seed: "Start from the measured build",
        namePlaceholder: "Category name",
        descPlaceholder: "A note for this category",
        moveUp: "Move up",
        moveDown: "Move down",
        remove: "Delete category",
        resize: "Drag to resize (width and height)",
        drag: "Drag to move the category",
        select: (cat: string) => `Add items to ${cat}`,
        emptyCategory: "Click items in the shop or drag them here.",
        removeFrom: (item: string, cat: string) => `Remove ${item} from ${cat}`,
        empty: "No categories yet. Add one, or start from the build people play.",
      },
      abilities: {
        title: "Ability point order",
        hint: "Click an ability to give it its next point. The diamond unlocks it; 1, 2 and 5 are the points each upgrade costs.",
        add: (name: string) => `Give a point to ${name}`,
        undo: "Undo",
        clear: "Clear",
        loadMeasured: "Load the measured order",
        unlock: "unlock",
        upgrade: (n: number) => `upgrade, ${n} pts`,
      },
      upgradesYour: (item: string) => `Upgrades your ${item}`,
      upgradesTo: "Upgrades into",
      value: (v: string) => `${v} pts over its price`,
      status: {
        added: (item: string) => `${item} added.`,
        upgraded: (item: string, from: string) => `${from} upgraded to ${item}.`,
        duplicate: (item: string) => `${item} is already in the build.`,
        "has-upgrade": (item: string) => `You already have the upgrade of ${item}.`,
        full: "The build is full: remove an item first.",
        unknown: "That item is not in the shop.",
      },
    },
    buildCard: {
      toggle: (hero: string) => `See what to buy on ${hero}`,
      /**
       * **"Most played" y no "Recommended", que es lo que decía.**
       *
       * Las tres builds se eligen por cuánta gente las juega y los doce ítems de
       * cada una por prevalencia — el aporte medido de cada ítem se guarda pero
       * no filtra ni ordena nada. O sea que "Recomendada" prometía un juicio que
       * la tarjeta no emite: medido, el ítem publicado promedio tiene ventaja
       * −0,01, exactamente el promedio, y 57 de 102 builds llevan al menos uno
       * claramente malo. Con Echo Shard eso era visible desde afuera: la pestaña
       * de objetos lo mide en −4,12 y la build de Bebop lo recomendaba.
       */
      /**
       * Los tres tramos en los que se parte la secuencia de compras.
       *
       * **Los minutos se muestran y no sólo agrupan.** Una fila corrida de veinte
       * íconos obliga a contar para saber dónde estás; partida en tramos, la
       * pregunta "¿qué compro ahora?" se contesta mirando una sección sola.
       */
      phase: { early: "Early game", mid: "Mid game", late: "Late game" },
      phaseRange: { early: "0 – 12 min", mid: "12 – 22 min", late: "22+ min" },
      mostPlayed: "Most played",
      /** Sólo cuando sus objetos aportan medio punto más que los de todas las
       *  demás: el winrate crudo premia llegar a lo caro. */
      bestWinRate: "Performs best",
      none: "Not enough games with this hero yet.",
      name: (damage: string, trait: string) => `${damage} ${trait}`,
      damage: { weapon: "Weapon damage", vitality: "Bonus health", spirit: "Spirit power" },
      trait: { dps: "DPS", vampiric: "Lifesteal", survival: "Bruiser" },
      /* Es la cuenta que hace la tienda: souls spent per category turned into
         the bonus the game grants for it. No dice "damage split" porque no
         reparte daño, y ya no dice "item mix" porque ya no cuenta objetos.

         Y ya no dice "what this build buys", que era lo que se contradecía con
         el dibujo: **la barra se llena con almas y el número es el escalón**, y
         la escalera salta fuerte —en arma, de +18% a +46% entre 3.200 y 4.800—,
         así que la barra más corta de McGinnis lleva casi el número más alto.
         El título ahora nombra lo que mide la barra, y el bonus al lado queda
         como lo que esa inversión te da. "Investment" es además la palabra que
         usa la tienda del juego. */
      damageSplit: "Soul investment",
      /** Las almas puestas en la categoría, y qué falta para el próximo escalón. */
      investment: (souls: string) => `${souls} souls`,
      unlockOrder: "Unlock order",
      /* "Skill path" y no "unlock order": lo que la grilla muestra ya no es cuál
         sale primero sino qué se sube en cada paso, que son 15 o 16. */
      skillPath: "Skill path",
      /** El tablero de la build con la forma de la tienda del juego (2026-09-30). */
      board: {
        popular: "Popular",
        popularLead: "What players of this hero buy most.",
        faded: "Faded: parts that get upgraded later into another item.",
        order: (n: number) => `Buy #${n}`,
        step: (n: number) => `Point ${n}`,
        unlock: "Unlock",
        upgrade: (n: number) => `Upgrade ${n}`,
      skillsFrom: (build: string) => `From the ${build} build, the most played`,
      },
      skillPathNote: "The order most players level abilities in, step by step.",
      skillStep: (n: number) => `step ${n}`,
      /* Lo que se completa primero. "Max order" es jerga de LoL que acá no
         todos traen; "upgrade" es la palabra del juego. */
      priority: "Upgrade priority",
      priorityRank: (n: number) => ["1st", "2nd", "3rd", "4th"][n - 1] ?? `${n}th`,
      /* No dice "por escalón": ordenar por precio es cómo está la tienda, no
         cómo compra la gente. Medido: 50 de 57 builds no respetan ese orden. */
      buyOrder: "Buy order",
      buyOrderNote:
        "Every purchase in order, components included — a tier 4 is built, not bought. " +
        "The arrow marks a step that upgrades something already bought.",
      upgradeStep: "Upgrades something already bought",
      /**
       * "Core" y no "finished": abajo de este panel están los situacionales, y
       * llamar "terminada" a una build que no los incluye decía que ahí se acaba.
       * El par core / situacional es además el que usa el propio juego.
       */
      items: (n: string) => `The core build · ${n} items`,
      byTier: "What to buy at each step",
      sample: (matches: string, wr: string) => `${matches} games, ${wr}% won`,
      entersAt: (minute: string) => `Bought around minute ${minute}`,
      carried: (pct: string) => `${pct} of these builds carry it`,
      upgradedFrom: "Upgraded from",
      /**
       * Los doce salen por prevalencia, así que sin esto el aporte medido no
       * decidía nada de lo que se ve. Dice "carries" y no "best": el objeto no es
       * mejor en abstracto, es el que más aporta DENTRO de esta build.
       */
      carries: (pts: string) => `Carries this build · +${pts} win points`,
      /**
       * La cinta del cuadrado. **No dice "core" y es a propósito**: el panel
       * entero ya se llama "The core build", así que marcar cinco de doce como
       * core diría que los otros siete no lo son — dos cosas distintas con la
       * misma palabra en la misma tarjeta.
       */
      keyItem: "Key",
      /**
       * Se dice por lo que le pasa al lector —"esta build es un promedio de dos
       * cosas"— y no por el nombre del estadístico. El número va en el hover:
       * una etiqueta sin su dato es una opinión.
       */
      /* La cuarta pestaña: la única del sitio que dice lo que NOSOTROS
         recomendamos en vez de lo que la gente hace. Va con Beta al lado y con
         la cuenta a la vista — de qué build partimos, qué cambiamos, y cuántas
         partidas respaldan cada cambio. */
      ourPick: "Our pick",
      beta: "Beta",
      recoLead: (n: string) =>
        `Starting from the most played build, our measurements suggest ${n} ` +
        `${n === "1" ? "change" : "changes"}. Everything else stays.`,
      recoNone: "The most played build is already the best one we can measure — we'd change nothing.",
      recoWhy: (pts: string, games: string) => `+${pts} win points · ${games} games run it alongside the rest`,
      vsHero: (delta: string, hero: string) => ` · ${delta} vs this hero's ${hero}%`,
      edgeScore: (pts: string) => ` · its items add ${pts} win points`,
      edgeScoreWhy:
        "Each purchase measured against players who were at the same minute with the same souls " +
        "and spent them on something else, weighted by how many run each item. Unlike the build's " +
        "win rate, it doesn't favor expensive builds just because whoever is already winning completes them.",
      blended: "Blended",
      blendedWhy: (pct: string) =>
        `Only ${pct}% of what these players do belongs to this build — the rest is part-way into another one`,
      crossesPatch:
        "The current patch doesn't have enough games yet, so these builds also " +
        "include games from before it — unlike the tier list above.",
      counters: "Situational — depends who you face",
      against: (foes: string) => `against ${foes}`,
      foot: (band: string, from: string, to: string) =>
        `${band}, ${from} to ${to}. Each item measured against players who reached the same minute with the same souls and spent them on something else.`,
    },
    /**
     * La página de ítems no habla de winrate y ésa es la decisión que la copia
     * tiene que transmitir. Un ítem de 6400 gana el 55% de sus partidas y uno de
     * 800 el 50%, y eso no dice cuál es mejor objeto: dice cuál se compra en
     * partidas que ya iban ganando.
     */
    itemsPage: {
      timing: {
        title: "Win rate by buy time",
        lead: "Win rate when bought in each window. The color and the last number compare it with other items of the same price bought in that same window.",
        range: (a: number, b: number) => `${a}–${b} min`,
        after: (a: number) => `${a}+ min`,
        buys: (n: string) => `${n} purchases`,
        note: "Buying anything early wins more, because early buyers are already ahead. That is why each window is read against its own price.",
      },
      title: "Deadlock item",
      titleBreak: " tier list",
      lead:
        "Every item measured against what its own price is worth, not against the whole shop. " +
        "A 6400 item wins more than an 800 one because you only buy it in a match that " +
        "already went long — so the number here is how far each item beats the others that " +
        "cost the same. Each purchase also counts against how often its hero wins: an item only " +
        "strong heroes buy doesn't get their win rate for free.",
      /** El grupo lleva el precio, que es como el jugador piensa en la tienda. */
      costGroup: (cost: string, n: number) => `${cost} souls, ${n} items`,
      /** El conteo a la derecha del encabezado del grupo. */
      itemCount: (n: number) => `${n} ${n === 1 ? "item" : "items"}`,
      /** La base contra la que se resta, dicha en el encabezado del grupo. */
      baseline: (pct: string) => `anything at this price wins ${pct}`,
      slots: { weapon: "Weapon", vitality: "Vitality", spirit: "Spirit" },
      /** El chip que apaga el filtro por estante. */
      allSlots: "All",
      views: { shop: "Shop", tiers: "Tier list", list: "List", patch: "Patch changes", timing: "Early or late", value: "Under/overrated", label: "View" },
      value: {
        lead: "Pick a hero: on the left, what almost nobody buys on it and still wins; on the right, what almost everyone buys and wins less than its price should.",
        pickHero: "Hero",
        error: "Couldn't load this hero's items. Try again in a minute.",
        sample: (hero: string, n: string, days: number) => `${hero} · ${n} matches in this rank band, last ${days} days`,
        under: "Underrated",
        underLead: (p: string) => `Bought in fewer than ${p} of the matches, and they win more than anything at the same price.`,
        over: "Overrated",
        overLead: (p: string) => `Bought in ${p} of the matches or more, and they win less than anything at the same price.`,
        buyRate: (p: string) => `bought ${p}`,
        none: "Nothing stands out for this hero in this band.",
        method: "Points = this item's win rate minus that of every item at the same price on this hero. Items with fewer than 150 purchases are left out.",
      },
      patchView: {
        lead: (patch: string, days: number) =>
          `Win rate of each item the ${days} days before and after ${patch}, in Phantom+ lobbies. The patch notes say what changed; this says what happened in matches.`,
        open: (days: number) => `Still measuring: the ${days} days after the patch are not over.`,
        up: "Winners",
        down: "Losers",
        games: (n: string) => `${n} matches after`,
        pts: "pts",
        none: "No patch measured yet.",
      },
      timingView: {
        lead:
          "When each item pays off. Every item is compared with the others of its price bought in the same minute: early is before minute 20, late is minute 25 on. The numbers read early → late, in win points against its price.",
        groups: {
          early: { title: "Strong early, fades late", lead: "Better than its price before minute 20, worse after 25. Buy it on time or skip it." },
          late: { title: "Gets better late", lead: "Worse than its price early, better after minute 25. A late-game pick." },
          always: { title: "Good any time", lead: "Better than its price early and late." },
          never: { title: "Weak any time", lead: "Worse than its price at every point of the match. Counter items land here too: they get bought when the enemy is already winning." },
        },
        tip: (name: string, early: string, late: string) => `${name}: ${early} early, ${late} late (win points against its price)`,
        none: "Not enough purchases in this band yet.",
      },
      tiers: {
        count: (n: number) => `${n} ${n === 1 ? "item" : "items"}`,
        lead: "Every item by its tier and family, best first. Hover for the item card; click for its numbers.",
      },
      shopNote: "Each card shows its tier and its edge over what the same souls would have bought. Hover for the item card; click for its numbers.",
      /**
       * Qué da el ítem. Son los nombres de las cinco familias, no vocabulario de
       * ítem — el vocabulario sigue bajándose. El ícono es el del propio juego.
       */
      types: {
        bullet_damage: "Weapon damage",
        tech_damage: "Spirit damage",
        melee_damage: "Melee damage",
        health: "Health",
        healing: "Healing",
      },
      /**
       * "Edge" y no "vs its price".
       *
       * El rótulo tiene que leerse sin pensar. Qué se compara ya lo dice el
       * encabezado del grupo —el precio y lo que gana el promedio de ese precio—
       * así que la columna sólo necesita nombrar qué es el número: cuánto le saca
       * el ítem a sus pares. "Win rate" y "Pick rate" son las palabras que ya usa
       * la tier list de héroes; repetirlas es una cosa menos que aprender.
       */
      stats: { delta: "Edge", winRate: "Win rate", pickRate: "Pick rate" },
      deltaWhy: (points: string, base: string) =>
        `Wins ${points} points more than the average item at this price (${base}), counting ` +
        "each purchase against how often its hero wins. Measured against its own price because " +
        "buying something expensive already means the match went long.",
      /**
       * Los encabezados de la ficha salen del propio juego: `innate`, `active` y
       * `passive` son los tres `section_type` que manda su API. Traducirlos es lo
       * único nuestro; agruparlos distinto sería enseñarle al jugador una lectura
       * del ítem que no coincide con la que ve adentro del juego.
       */
      detail: {
        toggle: (name: string) => `${name} — what it does`,
        loading: "Loading…",
        none: "The game publishes no description for this item.",
        /**
         * `innate` no está y no es un olvido: **el juego no le pone encabezado**.
         * Sus stats arrancan pegadas abajo del nombre, sin título — verificado en
         * cinco tarjetas reales. Poníamos "Always on" donde el juego no pone nada.
         */
        kinds: { active: "Active", passive: "Passive" },
        upgradesTo: "Upgrades to",
        upgradesFrom: "Upgrades from",
        souls: "souls",
        /** La línea verde de la tienda del juego (Citadel_PopularityLabel_*), con el mismo texto. */
        popular: (phase: "early" | "mid" | "late", pct: string) =>
          `Purchased ${{ early: "early game", mid: "mid game", late: "late game" }[phase]} in ${pct}% of matches.`,
      },
      loading: "Loading this rank's items…",
      charts: {
        aside: "What the shop looks like right now",
        tip: (edge: string, use: string) => `${edge} edge · bought in ${use} of matches`,
        scatter: {
          title: "What pays against what gets bought",
          note:
            "Every item at this rank. Left is rarely bought, right is bought a lot; above the " +
            "line beats its price, below it costs you.",
          quadrants: {
            sleeper: "Top left: pays and barely bought",
            trap: "Bottom right: bought a lot and costs you",
          },
          xAxis: "how often it gets bought",
          xLow: "Rarely",
          xHigh: "Always",
          alt: (sleepers: number, traps: number, band: string) =>
            `Usage against edge at ${band}: ${sleepers} items beat their price while being ` +
            `bought less than average, and ${traps} are bought more than average while losing ground.`,
        },
        callouts: {
          sleeper: {
            title: "Worth more than its usage",
            note: "Beats its price and fewer than half of players buy it.",
          },
          trap: {
            title: "Bought more than it earns",
            note: "More than half of players buy it and it still loses to its price.",
          },
        },
        heatmap: {
          title: "Where the value sits",
          note:
            "Average edge for each shelf of the shop. Verified across all four rank bands: the " +
            "strongly coloured cells keep their sign, the pale ones are the ones that do not.",
          priceHeader: "Price",
          tip: (cost: string, slot: string, edge: string, n: number) =>
            `${slot} at ${cost} souls: ${edge} on average across ${n} items`,
        },
        legend: { worse: "Below its price", par: "At its price", better: "Above its price" },
      },
      footnote:
        "The four Deadlock stats sites all rank items by raw win rate, which ranks them by " +
        "price. These numbers are ours: each item is pulled toward what its price is worth " +
        "by how little evidence backs it, and every baseline is published in the data file.",
    },
    ranks: { label: "Rank", filter: "Filter by rank", above: (rank: string) => `${rank}+` },
    /**
     * La ladder de jugadores (`/deadlock/ladder`, quién rinde mejor con cada
     * héroe).
     *
     * **Se llama `playerLadder` y no `ladder`, porque `deadlock.ladder` ya
     * existe**: es la copia de la escalera de RANGOS (`/deadlock/ranks`,
     * `DeadlockRanks.tsx`) — que además trae, en su propio comentario, la
     * advertencia de este mismo choque de nombres. Repetirlo habría pisado esa
     * copia en silencio, exactamente lo que ese comentario dice que ya pasó una
     * vez.
     *
     * `cols.badge` es la columna nueva que el plan no tenía: `last_team_avg_badge`
     * se midió el 2026-08-12 sobre 50 cuentas reales y el endpoint lo trae
     * siempre, así que la fila puede mostrar el rango real del jugador y no sólo
     * el puesto en la métrica elegida.
     */
    playerLadder: {
      title: "Deadlock",
      titleBreak: " leaderboard",
      lead:
        "The best ranked players in the world, and who tops each hero. Every row shows how many " +
        "matches it is measured on — a 100% win rate over thirty games is a new account, not a king.",
      hero: "Hero",
      allHeroes: "All heroes",
      metric: "Sort by",
      metrics: { winrate: "Win rate", wins: "Wins", avg_net_worth_per_match: "Souls per match" },
      cols: { rank: "#", badge: "Rank", player: "Player", matches: "W / played", winRate: "Rating" },
      ratingTitle: (wr: string) => `Raw win rate ${wr}%. The rating is the win rate we can be confident in given how many games back it.`,
      /**
       * Cómo se ordena, dicho en la página y no en un tooltip.
       *
       * **El método es el producto.** Un ranking que no dice cómo ordena es el
       * PP score de Statlocker; este dice exactamente qué hace y por qué, en una
       * línea que se entiende sin saber estadística.
       */
      /**
       * **Describe la regla de verdad, y cambió cuando cambió la regla.**
       *
       * Decía que ordenaba el winrate sostenido, y desde que ordena el rango del
       * juego eso pasó a ser el desempate. Una explicación que describe la
       * versión anterior es peor que ninguna: se lee como si fuera cierta.
       */
      howRanked:
        "Ordered by in-game rank. Players on the same rank are split by how well their win rate " +
        "holds up over the games behind it, so a hot streak does not outrank a season.",
      floor: (n: string) => `Players with ${n}+ ranked matches`,
      season: (id: number, final: boolean) => (final ? `Season ${id} final standings` : `Season ${id}`),
      thin: "Not enough ranked matches to rank anyone yet. Ranked only opened this season.",
      loading: "Loading the ladder…",
      failed: "deadlock-api is not answering, so there is nothing to rank right now.",
      /** Los títulos de las dos columnas. */
      worldTitle: "In the world",
      byHero: "By hero",
      oneTricks: {
        title: "The best with every hero",
        lead: "The highest-ranked player on each hero's ladder with 20+ matches on it in the last 30 days.",
        stats: (n: string, wr: string) => `${n} matches · ${wr}`,
      },
      /**
       * Qué se está contando. **Va siempre visible, no en un tooltip**: la
       * ventana de clasificatorias es de dos semanas y eso cambia cómo se leen
       * los números. Callarlo los haría parecer de toda la vida del juego.
       */
      rankedOnly: "Ranked matches only, since ranked opened on 30 July 2026.",
      /** Un héroe puede no tener tres jugadores con partidas suficientes todavía. */
      noPodium: "No one has enough ranked matches on this hero yet.",
      wins: (n: string) => `${n} wins`,
      of: (n: string) => `of ${n}`,
    },
    bands: DL_BAND_NAMES.en,
    allRanks: "All ranks",
    note: "Each band is measured on its own matches, not on the ranks above it.",
    /**
     * Sólo aparece mientras la banda publicada no sea la preferida. No es una
     * disculpa por el tamaño de la muestra: contesta la pregunta de alguien
     * que entró buscando Fantasma+ y encontró otra cosa. Se apaga solo el día
     * que Fantasma+ junte partidas.
     */
    fallback: (shown: string) =>
      `Phantom+ doesn't have enough ranked matches in this window yet. ` +
      `Showing ${shown} until it fills up — it switches back on its own.`,
    emptyBand: "No ranked matches at this rank yet — every rank was reset on July 30.",
    loading: "Loading this rank's heroes…",
    stats: { winRate: "Win rate", pickRate: "Pick rate" },
    /**
     * The two readings that replaced their raw numbers.
     *
     * "+3.0" and "−4.1" were honest and unreadable: you had to know what the
     * number measured, which way was good, and how big is big. A word lands in
     * one pass, and the number that backs it is one hover away.
     */
    difficulty: { hard: "Hard", easy: "Easy" },
    momentum: { up: "Rising", down: "Falling" },
    why: {
      skillGap: (points: string) =>
        `Wins ${points} points more at Phantom+ than at Sentinel and below. A hero that ` +
        "gains up there has something to learn; one that loses there works until the other " +
        "side knows better.",
      trend: (points: string) => `Win rate moved ${points} points against the previous 15 days.`,
    },
    thin: "Few matches",
    thinWhy: "Too few matches at this rank for the win rate to be steady.",
    sample: (matches: string, from: string, to: string) =>
      `${matches} matches · ${from} to ${to}`,
    patch: {
      /** Once the patch has enough games, it is the window: everything is measured since it landed. */
      since: (title: string) => `Measured since ${title}`,
      /**
       * Until then the list measures the last 15 days with the older games
       * fading out as the patch gathers its own: a nerfed hero drifts down from
       * the first hour instead of the list emptying out on patch day. The
       * items list still uses a plain cut, so it keeps `includes`.
       */
      blend: (title: string, share: number) =>
        `Last 15 days — ${title} games already carry ${share}% of the list, and older games fade out as it gathers sample`,
      includes: (title: string) =>
        `Last 15 days, ${title} included — it will cut to the patch once it has enough games`,
      /**
       * The daily snapshot we read stalled (it did on 2026-09-17 for days), so
       * the games since the patch come from deadlock-api's live API instead.
       * Said out loud because the numbers keep moving when they otherwise
       * would have frozen, and someone comparing sources deserves to know.
       */
      live: (until: string | null) =>
        until
          ? `the match archive has been paused since ${until}, so games since the patch come from the live API`
          : "the match archive is unavailable, so games since the patch come from the live API",
      /**
       * El historial del foro. Desde el 2026-09-17 es la hemeroteca debajo de
       * Vestigo News y la lista corta del rail.
       *
       * **La fecha manda sobre el título, y hay que decirlo**: Valve nombra cada
       * parche por la fecha de la build, así que el que llegó el 28 de julio se
       * llama "06-30-2026 Update". Sin la aclaración, la lista se lee como si
       * estuviera desordenada.
       */
      history: "Patch history",
      nameNote:
        "Valve names each patch after the build date, which is not the day it shipped — so the " +
        "list is ordered by when players actually got it.",
      read: "Read the notes",
      current: "Current",
    },
    footnote:
      "Deadlock is a Valve game and Vestigo is not affiliated with Valve. Match data comes " +
      "from the public deadlock-api.com snapshot; every figure on this page is our own.",
  },

};

const ES: typeof EN = {
  deadlock: {
    eyebrow: "Vestigo · Deadlock",
    heroPage: {
      back: "Volver a la tier list",
      full: (name: string) => `Todo sobre ${name}`,
      prev: "Anterior",
      next: "Siguiente",
      rank: (n: string, total: string) => `#${n} de ${total}`,
      tabs: { build: "Build", skills: "Habilidades", buy: "Orden de compra", counters: "Enfrentamientos", mastery: "Maestría" },
      kpis: { winRate: "Victorias", pickRate: "Uso", skillGap: "Brecha", trend: "Desde el parche" },
    },
    heroes: {
      subtabs: { label: "Héroes", stats: "Estadísticas", duos: "Dúos de línea", records: "Récords", week: "Mejores de la semana", lane: "Cruces de línea" },
      title: "Héroes de Deadlock",
      accent: "lado a lado",
      lead:
        "Los números base de cada héroe tal como los trae el cliente del juego — vida, velocidad, " +
        "arma, lo que suma cada bendición — al lado de sus victorias y su uso en la banda que " +
        "elijas. Haz clic en una columna para ordenar; en un héroe para abrir su página.",
      source: "Valores base: el cliente del juego, vía deadlock-api. Victorias y uso: la tier list.",
      meta: (n: number, band: string) => `${n} héroes · valores base del juego · victorias en ${band}`,
      loading: "Cargando los héroes…",
      sortBy: (col: string) => `Ordenar por ${col}`,
      groups: {
        play: "En partidas",
        vitality: "Vitalidad",
        movement: "Movimiento",
        weapon: "Arma",
        boon: "Por bendición",
        melee: "Cuerpo a cuerpo",
      },
      cols: {
        name: "Héroe",
        winRate: "Victorias",
        pickRate: "Uso",
        banRate: "Baneado",
        health: "Vida",
        healthRegen: "Regen.",
        healthPerBoon: "Vida",
        moveSpeed: "Velocidad",
        sprintSpeed: "Esprint",
        stamina: "Aguante",
        dps: "DPS",
        sustainedDps: "Sostenido",
        bulletDamage: "Por disparo",
        fireRate: "Disparos/s",
        clip: "Cargador",
        reload: "Recarga",
        bulletPerBoon: "Bala",
        spiritPerBoon: "Espíritu",
        heavyMelee: "Pesado",
      },
      tips: {
        winRate: "Porcentaje de partidas ganadas en la banda elegida, de la tier list.",
        pickRate: "Porcentaje de partidas en las que alguien jugó al héroe, en la banda elegida.",
        banRate:
          "Porcentaje de partidas clasificatorias de la banda elegida en las que lo banearon. Sólo " +
          "traen baneos las partidas cuya demo se analizó —más o menos una de cada cien—, por eso " +
          "va sin decimales.",
        health: "Vida base al empezar la partida.",
        healthRegen: "Vida que regenera por segundo.",
        healthPerBoon: "Vida que gana con cada bendición (subida de nivel).",
        moveSpeed: "Velocidad de movimiento base, en metros por segundo.",
        sprintSpeed: "Velocidad extra al esprintar, en metros por segundo.",
        stamina: "Cargas de aguante (impulsos).",
        dps: "Daño por segundo del arma mientras dispara, como lo calcula el juego.",
        sustainedDps: "Daño por segundo del arma contando la recarga.",
        bulletDamage: "Daño por disparo. Los héroes que disparan varios perdigones muestran el total, con los perdigones al lado.",
        fireRate: "Disparos por segundo.",
        clip: "Balas por cargador.",
        reload: "Segundos de recarga. Ordena de la más corta a la más larga.",
        bulletPerBoon: "Daño de bala que gana con cada bendición.",
        spiritPerBoon: "Poder espiritual que gana con cada bendición: lo que hace que sus habilidades peguen más al subir de nivel.",
        heavyMelee: "Daño del ataque cuerpo a cuerpo pesado.",
      },
      pellets: (n: number) => `×${n}`,
      pelletsTip: (n: number, each: string) => `${n} perdigones de ${each}`,
    },
    hero: {
      back: "Héroes de Deadlock",
      kicker: (rank: number, total: number, band: string) => `#${rank} de ${total} en ${band}`,
      complexity: "Complejidad",
      complexityTip: (n: number) => `El juego le pone complejidad ${n} a este héroe.`,
      cta: { kit: "Ver el kit", build: "La build que más gana" },
      kpis: {
        winRate: "Victorias",
        pickRate: "Uso",
        mastery: "Premia practicar",
        masteryTip: "Puntos de victorias entre quienes más partidas tienen con el héroe y quienes menos, en esta banda.",
        trend: "Desde el parche",
      },
      anchors: { kit: "Kit", numbers: "En números", playstyle: "Cómo juega", matchups: "Enfrentamientos", build: "Build", lore: "Historia" },
      kit: {
        kicker: "El kit",
        title: "Habilidades",
        lead:
          "Qué hace cada habilidad, con las palabras y los números del juego. T1, T2 y T3 son " +
          "las tres mejoras que se compran con puntos de habilidad.",
        ability: (n: number) => `Habilidad ${n}`,
        ultimate: "Definitiva",
        passive: "Pasiva",
        cooldown: "Recarga",
        charges: "Cargas",
        spirit: (x: string) => `+${x} por poder espiritual`,
        spiritTip: (x: string) => `El juego suma ${x} a esta cifra por cada punto de poder espiritual.`,
        upgrades: "Mejoras",
        noVideo: "El juego no tiene clip de esta habilidad",
        tree: {
          title: "Árbol de habilidades",
          kicker: "Todos los rangos · 30 días",
          maxTitle: "Qué habilidad maxean primero",
          pathTitle: "Punto por punto",
          pathLead:
            "Qué hace la gente con cada punto y cómo le va. Toca otra opción para ver a dónde lleva ese camino; desde ahí sigue por lo que más se juega.",
          reset: "Volver a lo más jugado",
          unlock: (a: string) => `Abre ${a}`,
          upgrade: (a: string, n: number) => `${a}, mejora ${n}`,
          wins: (wr: string) => `gana ${wr}`,
          note:
            "Los porcentajes de victoria se comparan sólo dentro de un mismo punto: más abajo gana más gente sólo porque juntar tantos puntos es ir ganando. La opción marcada gana al menos 1 punto más que la siguiente con 5.000 partidas o más.",
        },
        order: "Qué subir primero",
        orderLead: (n: string) => `El recorrido más común de su build más jugada · ${n} partidas`,
        orderSteps: "Punto 1 → 15",
        unlock: "desbloquea",
        upgrade: "mejora",
        loading: "Cargando el kit…",
        missing: "El juego todavía no publicó las habilidades de este héroe.",
      },
      numbers: {
        kicker: "En números",
        title: "Cómo juega",
        lead: (band: string, from: string, to: string) =>
          `Promedios por partida en ${band}, del ${from} al ${to}, contra los otros héroes de la misma banda.`,
        metrics: {
          kills: "bajas",
          deaths: "muertes",
          assists: "asistencias",
          netWorth: "almas",
          playerDamage: "de daño a héroes",
          damageTaken: "de daño recibido",
          objectiveDamage: "de daño a objetivos",
          lastHits: "últimos golpes",
          accuracy: "de precisión",
        },
        names: {
          kills: "Bajas",
          deaths: "Muertes",
          assists: "Asistencias",
          netWorth: "Almas",
          playerDamage: "Daño a héroes",
          damageTaken: "Daño recibido",
          objectiveDamage: "Daño a objetivos",
          lastHits: "Últimos golpes",
          accuracy: "Precisión",
        },
        perMatch: "por partida",
        above: (p: number) => `Más que el ${p} % de los héroes`,
        below: (p: number) => `Menos que el ${p} % de los héroes`,
        profile: "Contra los otros héroes",
        profileAxis: { less: "menos", avg: "promedio", more: "más" },
        avg: "prom.",
        timeline: "Victorias en el tiempo",
        timelineLead: (band: string) => `${band} · últimos 30 días`,
        timelineAria: (name: string) => `Victorias diarias de ${name} en los últimos 30 días`,
        patch: "Parche",
        before: "antes",
        after: "después",
        byBand: "Por rango",
        byBandNote: "línea = 50 %",
        rankOf: (n: number, total: number) => `#${n} de ${total}`,
        mastery: "Maestría",
        masteryAxis: "partidas con el héroe",
        masteryAria: (name: string) => `Victorias de ${name} según las partidas jugadas con el héroe`,
        empty: "Todavía no hay partidas suficientes en esta banda para comparar.",
      },
      topBuilds: {
        title: "Las builds de los mejores",
        lead: (n: number) => `Las builds que tenían elegidas los ${n} mejores de este héroe en la escalera al empezar sus partidas, últimos 30 días.`,
        untitled: "Build sin nombre",
        by: (name: string) => `de ${name}`,
        stats: (players: number, of: number, n: string, wr: string) => `${players} de los ${of} mejores · ${n} partidas · ${wr} ganadas`,
        open: "Abrir en el Armador",
      },
      flow: {
        title: "Qué se compra en cada etapa",
        lead: (hero: string) =>
          `Los objetos que compran los jugadores de ${hero} en cada etapa de la partida. La cifra es cuánto gana de más o de menos contra lo normal de esa etapa, ajustado por almas: se compara a los compradores como si tuvieran las mismas almas, así no premia al que ya iba ganando.`,
        stages: ["0–9 min", "9–20 min", "20–30 min", "30+ min"],
        everyone: "Todas las partidas",
        reached: (p: string) => `llega el ${p} de las partidas`,
        buy: (p: string) => `lo compra el ${p}`,
        after: (p: string) => `lo compra después el ${p}`,
        tap: "Toca un objeto para ver qué compra la gente después.",
        selected: (item: string) => `Se ve qué compraron después de ${item}. Tócalo de nuevo para sacarlo.`,
        method:
          "Todos los rangos, últimos 30 días. Sólo objetos que compra al menos el 4 % en esa etapa. Verde y rojo desde 1,5 puntos contra la etapa.",
      },
      itemWpa: {
        title: "Qué objetos lo hacen ganar",
        lead: (hero: string, from: string, to: string) =>
          `Cuántos puntos de chance de ganar suma cada compra de ${hero}, contra otros objetos comprados en la misma situación: mismo minuto, mismo nivel de objeto, misma ventaja o desventaja. Todos los rangos, del ${from} al ${to}; los días recientes pesan más.`,
        good: "Lo hacen ganar",
        bad: "Le restan",
        count: (n: number) => (n === 1 ? "1 objeto" : `${n} objetos`),
        noneGood: "Todavía ningún objeto suma claro.",
        noneBad: "Ningún objeto resta claro.",
        grade: ["Resta seguro", "Resta, probable", "No se sabe", "Suma, probable", "Suma seguro"],
        legend: "El punto es lo estimado; la barra, cuánto podría ser en realidad. Toca un objeto para ver cuándo rinde.",
        showAll: (n: number) => `Ver los ${n} objetos`,
        hideAll: "Ver menos",
        whenTitle: "Según cuándo lo compras",
        minutes: (m: number) => (m >= 60 ? "60+ min" : `${m}–${m + 10} min`),
        whenNote: "Las filas apagadas pueden ir para cualquier lado.",
        matchTitle: "Cuánto suelen sumar tus compras",
        matchLead: "Para cada objeto, cuánto suele sumar a la chance de ganar con este héroe si se compra en ese minuto. Dice cómo les fue a todos los demás, no cómo te fue en esta partida.",
        matchBest: "Tus mejores compras",
        matchWorst: "Tus compras más flojas",
        matchNoneBest: "Ninguna de tus compras suele sumar.",
        matchNoneWorst: "Ninguna de tus compras suele restar.",
        boughtAt: (m: number) => `Comprado en el minuto ${m}`,
        method:
          "Puntos de chance de ganar: +2 quiere decir que los equipos que lo compraron ganaron 2 partidas más de cada 100 que los que compraron otra cosa en la misma situación. Así se separa el objeto de quién ya va ganando cuando lo compra. Sólo objetos con 300 compras o más.",
      },
      proMatches: {
        title: (hero: string) => `Partidas de pros con ${hero}`,
        lead: (n: number, days: number) => `Las últimas partidas de los ${n} mejores de este héroe en la escalera, últimos ${days} días: con qué terminaron y qué habilidad subieron primero.`,
        filters: "Filtrar partidas",
        all: "Todas",
        winsOnly: "Sólo ganadas",
        onlyPlayer: (name: string) => `Sólo ${name}`,
        showing: (n: number, of: number) => `${n} de ${of}`,
        filterBy: "Ver sólo las partidas de este jugador",
        win: "Ganó",
        loss: "Perdió",
        souls: (k: string) => `${k} mil almas`,
        finalItems: "Objetos al terminar la partida",
        maxOrder: "Orden en que maximizó las habilidades",
        open: "Partida",
        more: (n: number) => `Ver ${n} más`,
        summary: "Lo que hacen los pros",
        wr: (n: number) => `ganadas, en ${n} partidas`,
        topPros: "Quiénes lo juegan más",
        proStats: (n: number, wr: number) => `${n} partidas · ${wr} %`,
        core: "Lo que compran casi todos",
        maxFirst: "Orden de habilidades más común",
        orderShare: (p: number) => `${p} % de las partidas`,
      },
      matchups: {
        killMap: {
          title: "Dónde mata y dónde muere",
          lead: (kills: string, deaths: string) =>
            `${kills} kills y ${deaths} muertes en las últimas dos semanas, en todos los rangos. Tu base va siempre abajo.`,
          kills: "Kills",
          deaths: "Muertes",
          alt: (layer: string) => `Mapa de calor de ${layer.toLowerCase()} sobre el mapa de Deadlock`,
          yours: "Tu base",
          theirs: "Base rival",
        },
        kicker: "Enfrentamientos",
        title: "A quién temerle",
        hard: "Le cuesta contra",
        easy: "Le va bien contra",
        with: "Mejor junto a",
        lead: (min: number, from: string, to: string) =>
          `Victorias en las partidas con cada héroe en el equipo rival (o en el propio), del ${from} al ${to}. Sólo cruces con ${min} partidas o más.`,
        matches: (n: string) => `${n} p.`,
        none: "Todavía no hay partidas suficientes en esta banda.",
        lane: "En la línea",
        laneLead:
          "Almas de ventaja o de atraso a los 10:00 contra cada rival de tu línea. Es la ventaja de tu dúo sobre el suyo, " +
          "así que tu compañero de línea también cuenta.",
        laneEasy: "Gana la línea contra",
        laneHard: "Pierde la línea contra",
        laneWin: (wr: string) => `${wr} % ganadas`,
        laneWinTitle: "Winrate de esas partidas, de principio a fin",
        mates: "Compañeros de línea",
        matesLead: (min: number) => `Victorias cuando este héroe y cada aliado empiezan en la misma línea. Sólo compañeros con ${min} partidas juntos o más.`,
        matesBest: "Mejores compañeros de línea",
        matesWorst: "Peores compañeros de línea",
        matesAll: (h: string) => `Todos los dúos de línea de ${h}`,
      },
      build: {
        kicker: (wr: string, n: string) => `Build · ${wr} en ${n} partidas`,
        title: "Minuto a minuto",
        lead: "En qué minuto se termina cada objeto de la build recomendada, en la mediana.",
        minute: (m: number) => `${m}′`,
        full: "La build completa",
      },
      lore: {
        kicker: "Historia",
        base: "Atributos base",
        weapon: "Arma",
        attrs: {
          health: "Vida",
          healthRegen: "Regeneración",
          moveSpeed: "Velocidad",
          sprintSpeed: "Esprint",
          stamina: "Aguante",
          melee: "Cuerpo a cuerpo",
          spiritPerBoon: "Poder espiritual",
          bulletDamage: "Daño por bala",
          fireRate: "Cadencia",
          dps: "DPS",
          clip: "Cargador",
          reload: "Recarga",
          magazine: "Daño por cargador",
        },
        perBoon: (x: string) => `+${x} por bendición`,
        perBoonShort: "por bendición",
        lightHeavy: "ligero / pesado",
        withReload: (x: string) => `${x} con recarga`,
      },
    },
    rail: {
      movers: "Desde el parche",
      moversLead: "Quién se movió más, en puntos de winrate.",
      vote: {
        title: "En votación",
        lead: "Seis héroes nuevos. Se vota en el pregame; el primero llega el 2 de octubre.",
        cta: "Ver la edición especial",
      },
      moversNone: "Todavía ningún héroe se movió lo suficiente como para llamarlo un cambio.",
      mostPlayed: "Más jugados",
      banned: "Los más baneados",
      bannedLead: (matches: string) =>
        `Porcentaje de las partidas clasificatorias en las que banearon a cada héroe, sobre ${matches} ` +
        "partidas con baneos conocidos (últimos 15 días). En cada una se banean tres héroes.",
      changelog: "Registro de parches",
      allPatches: "Todos los parches",
      legend:
        "Debajo de cada héroe: victorias y uso. ◆ difícil · ◇ fácil — cuánto premia saber " +
        "jugarlo: puntos de winrate entre la banda de arriba y la de abajo.",
    },
    tierCount: (n: number) => `${n} ${n === 1 ? "héroe" : "héroes"}`,
    next: {
      label: "Seguir leyendo",
      items: "Tier list de objetos",
      profile: "Tu perfil",
      topHero: (name: string) => `Por qué ${name} es S`,
      ranked: "Tier list de clasificatorias",
      brawl: "Tier list de pelea callejera",
      comebacks: "¿Pierdes la línea, pierdes la partida?",
    },
    mode: { label: "Modo de juego", ranked: "Clasificatorias", brawl: "Pelea callejera" },
    brawl: {
      title: "Tier list",
      titleBreak: " de Street Brawl de Deadlock",
      lead:
        "Porcentajes de victoria en la pelea callejera (Street Brawl), el modo 4 contra 4 que dura " +
        "unos 13 minutos. No tiene cola clasificatoria y el juego no le asigna rango a sus " +
        "partidas, así que es una sola lista para todos los que la juegan: no hay banda que elegir.",
      note:
        "Es otro juego que las clasificatorias: un héroe que arrasa en la pelea callejera puede ser " +
        "uno más en una partida completa, y por eso tiene su propia lista.",
      legend:
        "Debajo de cada héroe: victorias y uso, sobre 8 héroes por partida. ▲ ▼ se movió un " +
        "punto o más desde el parche.",
      footnote:
        "Deadlock es un juego de Valve y Vestigo no está afiliado con Valve. Las partidas de " +
        "pelea callejera salen de la API en vivo de deadlock-api.com; todos los números de esta " +
        "página son nuestros.",
    },
    title: "Tier list",
    titleBreak: " de Deadlock",
    buildOf: (hero: string) => `Build de ${hero}`,
    lead:
      "Todos los héroes de Deadlock ordenados por victorias en clasificatorias reales, actualizado " +
      "todos los días y separado por el rango al que se jugó cada partida. Los héroes se mueven — " +
      "uno que carga en Fantasma puede ser la peor elección debajo de Centinela — así que elige la " +
      "banda en la que juegas.",
    live: {
      title: "Partidas en vivo de Deadlock",
      lead: "Las partidas de Deadlock de mayor nivel que se están jugando ahora, con cada héroe, quién va arriba en almas y el ID para espectarla desde el juego.",
      loading: "Buscando partidas en juego…",
      error: "No se pudieron traer las partidas en vivo. Prueba de nuevo en un minuto.",
      none: "No hay partidas en juego con estos filtros.",
      modeLabel: "Modo de juego",
      modes: { all: "Todas", ranked: "Clasificatorias", unranked: "Normales", brawl: "Street Brawl" },
      region: "Región",
      allRegions: "Todas",
      regions: { europe: "Europa", row: "Norteamérica", russia: "Rusia", s_america: "Sudamérica", se_asia: "Sudeste asiático", oceania: "Oceanía" } as Record<string, string>,
      updated: (min: number) => (min < 1 ? "Recién actualizado" : `Actualizado hace ${min} min`),
      watching: (n: number) => `${n} mirando`,
      teams: ["Hidden King", "Archmother"],
      soulsAria: (a: string, b: string) => `Almas: Hidden King ${a}, Archmother ${b}`,
      even: "Parejos en almas",
      ahead: (team: string, k: string) => `${team} arriba por ${k} mil almas`,
      copy: (id: number) => `ID ${id} · copiar`,
      copied: "Copiado: pégalo en Espectar dentro del juego",
      copyTip: "Copia el ID y pégalo en el menú Espectar del juego para mirarla",
      more: (n: number) => `Ver ${n} más`,
    },
    duos: {
      title: "Dúos de línea",
      accent: "tier list",
      heroTitle: (h: string) => h,
      heroAccent: "compañeros de línea",
      lead: "Cuánto gana cada pareja de héroes cuando va junta a la misma línea, de los mejores dúos a los peores.",
      leadHero: (h: string) => `Cuánto gana ${h} con cada compañero de línea, del mejor al peor.`,
      meta: (n: number, band: string) => `${n} dúos · ${band}`,
      loading: "Cargando los dúos…",
      all: "Todos los héroes",
      pickHero: "Ver los dúos de un héroe",
      tierCount: (n: number) => (n === 1 ? "1 dúo" : `${n} dúos`),
      games: (n: string) => `${n} partidas`,
      winTitle: "Victorias cuando los dos héroes van a la misma línea",
      together: (a: string, b: string) => `${a} y ${b}`,
      synergyUp: (pts: string) => `+${pts} vs. solos`,
      synergyDown: (pts: string) => `−${pts} vs. solos`,
      synergyTip: (pts: string, up: boolean) =>
        up
          ? `Juntos ganan ${pts} puntos más de lo que ganaría cada uno por su cuenta.`
          : `Juntos ganan ${pts} puntos menos de lo que ganaría cada uno por su cuenta.`,
      best: "Los mejores dúos",
      worst: "Los peores dúos",
      synergy: "Mejor juntos",
      synergyLead: "Dúos que ganan claramente más que sus dos héroes por separado: la pareja en sí hace la diferencia.",
      synergyNone: "En estos rangos ningún dúo gana claramente más que sus dos héroes por separado. Elige Todos los rangos para una muestra más grande.",
      none: "Todavía no hay partidas suficientes de los dúos de este héroe en estos rangos.",
      note: (min: string, from: string, to: string) =>
        `Partidas clasificatorias del ${from} al ${to} en que los dos héroes empezaron en la misma línea. Sólo dúos con ${min} partidas juntos o más. Letras: S 57 % o más, A 54–57 %, B 50–54 %, C 46–50 %, D menos de 46 %.`,
      synergyNote:
        "\"vs. solos\" compara al dúo con lo que ganan sus dos héroes por su cuenta en las mismas partidas; sólo aparece cuando la diferencia es más grande que el margen de error de la muestra.",
    },
    records: {
      title: "Récords de Deadlock",
      accent: "en una partida",
      lead: "Las mejores partidas de la temporada en clasificatorias: más kills, daño, almas y más, de cada héroe, con la partida que lo prueba.",
      season: (n: number) => `Temporada ${n}`,
      updated: (d: string) => `Actualizado ${d}`,
      world: "Todos los héroes",
      pickHero: "Héroe",
      metrics: {
        kills: "Más kills",
        assists: "Más asistencias",
        player_damage: "Más daño a héroes",
        net_worth: "Más almas",
        last_hits: "Más últimos golpes",
        player_healing: "Más curación",
        boss_damage: "Más daño a objetivos",
        damage_taken: "Más daño recibido",
      } as Record<string, string>,
      units: {
        kills: "kills",
        assists: "asistencias",
        player_damage: "de daño",
        net_worth: "almas",
        last_hits: "últimos golpes",
        player_healing: "de curación",
        boss_damage: "de daño",
        damage_taken: "de daño",
      } as Record<string, string>,
      won: "Ganó",
      lost: "Perdió",
      match: (id: number) => `Partida ${id}`,
      minutes: (m: number) => `${m} min`,
      heroTitle: (h: string) => `Récords de ${h}`,
      none: "Este héroe todavía no tiene récords en la temporada.",
      note: "Clasificatorias de 15 minutos o más. Un récord entra cuando la partida ya está procesada, en general dentro del día.",
    },
    tabs: {
      meta: "Tier list",
      heroes: "Héroes",
      items: "Objetos",
      builds: "Builds",
      builder: "Armador",
      draft: "Equipos",
      ranks: "Rangos",
      ladder: "Escalera",
      comebacks: "Remontadas",
      questions: "Preguntas",
      live: "En vivo",
      map: "Mapa",
      patches: "Parches",
      dle: "Deadlockdle",
      player: "Jugador",
      match: "Partida",
      "street-brawl": "Pelea callejera",
    },

    dle: {
      title: "Deadlockdle",
      beta: "Beta",
      lead: "Un héroe, un objeto y una habilidad nuevos para adivinar cada día. El que acierta con menos intentos encabeza el ranking.",
      day: (n: number) => `#${n}`,
      nextIn: "Nuevos en",
      modes: { heroes: "Héroes", items: "Objetos", abilities: "Habilidades", ranking: "Ranking" },
      ask: { heroes: "Adivina el héroe de hoy", items: "Adivina el objeto de hoy", abilities: "Adivina la habilidad de hoy" },
      placeholder: { heroes: "Escribe un héroe (en inglés)…", items: "Escribe un objeto (en inglés)…", abilities: "Escribe una habilidad (en inglés)…" },
      guess: "Probar",
      guesses: (n: number, max: number) => `${n}/${max} intentos`,
      hintIn: (n: number) => `En ${n} ${n === 1 ? "intento" : "intentos"}`,
      hintOpen: "Desbloqueada",
      hints: {
        heroes: ["Una de sus habilidades", "Su rol en una línea"],
        items: ["La primera línea de su texto", "De qué se arma"],
        abilities: ["De quién es", "Qué hace en una línea"],
      },
      first: { heroes: "Héroe", items: "Objeto", abilities: "Habilidad" },
      cols: {
        complexity: "Complejidad",
        health: "Vida",
        moveSpeed: "Velocidad",
        clip: "Cargador",
        gunDps: "DPS del arma",
        winRate: "Victorias",
        slot: "Tecla",
        tier: "Tier",
        cost: "Costo",
        kind: "Tipo",
        upgradeOf: "Mejora de",
        gives: "Da",
        hero: "Héroe",
        ultimate: "Ulti",
        cooldown: "Recarga",
        effects: "Efectos",
      } as Record<string, string>,
      itemSlot: "Categoría",
      legend:
        "Verde: igual · Amarillo: cerca (stats a menos del 10 %, victorias a menos de 1 punto) o comparte algo · " +
        "Rojo: no · ▲▼ la respuesta es mayor / menor",
      offline: "No se pudo conectar con el juego, prueba de nuevo",
      unknown: "Ese nombre no está en este modo",
      duplicate: "Ya probaste ese",
      busy: "Demasiados intentos, espera un momento",
      over: "No te quedan intentos por hoy",
      lost: (name: string) => `Sin intentos · era ${name}`,
      solved: (n: number) => `Resuelto en ${n} ${n === 1 ? "intento" : "intentos"}`,
      see: "Verlo en Vestigo",
      share: "Compartir",
      copied: "¡Copiado!",
      signIn: "Entra con Steam para estar en el ranking",
      todayRanking: "Ranking de hoy",
      players: (n: string, count: number) => `${n} ${count === 1 ? "jugó" : "jugaron"} hoy`,
      resets: "se reinicia a las 00:00 UTC",
      you: "(tú)",
      yourRank: "Tu puesto",
      streak: "Racha",
      winRate: "Ganadas",
      notPlayed: "sin jugar",
      playing: "jugando",
      noOne: "Nadie lo resolvió todavía. Sé el primero.",
      colTries: "Intentos",
      colTime: "Tiempo",
      colPlayer: "Jugador",
      underConstruction: "En construcción",
      standingTitle: "Dónde quedaste hoy",
      standingTop: (v: string) => `Top ${v.replace(".", ",")} %`,
      standingPlace: (p: string, of: string) => `#${p} de ${of}`,
      standingSub: "de los que jugaron hoy",
      standingSolve: "Resuelve el de hoy para ver dónde quedaste.",
      standingSignIn: "Entra con Steam para ver dónde quedaste",
    },

    report: {
      searchTitle: "Estadísticas e historial de partidas de Deadlock",
      searchLead:
        "Busca tu nombre de Steam y abre una partida. El informe compara qué compraste, y cuándo, " +
        "contra los que ganaron desde la misma situación: mismo héroe y mismo tipo de equipo rival.",
      placeholder: "Nombre de Steam",
      search: "Buscar",
      searching: "Buscando…",
      noAccounts: "No hay ninguna cuenta con ese nombre.",
      recent: (n: number) =>
        n === 1 ? "1 partida en los últimos 30 días" : `${n} partidas en los últimos 30 días`,
      history: "Partidas recientes",
      loadingMatch: "Cargando la partida…",
      notFound: "deadlock-api todavía no tiene esa partida.",
      apiDown:
        "deadlock-api no está contestando. Los datos de la partida salen de ahí, así que ahora mismo no hay nada que mostrar.",
      noReference:
        "No se pudo cargar nuestra tabla de referencia, así que no hay contra qué comparar esta partida.",
      win: "Victoria",
      loss: "Derrota",
      reportTitle: "Qué te costó esta partida",
      clean:
        "No hay nada que corregir del lado de las compras: qué compraste, y cuándo, coincide con los que ganaron desde la misma situación.",
      measured: (band: string, matches: string) =>
        `Medido contra ${band} — ${matches} partidas desde el parche vigente.`,
      pickPlayer: "Elige un jugador",
      you: "Informe de",
      grade: "Nota",
      noGrade: "No hay partidas suficientes con este héroe para ponerle nota.",
      gradeHow: (letter: string, hero: string) =>
        `${letter} es dónde queda este ${hero} entre todos los ${hero} de partidas así de largas, en almas, ` +
        "daño a héroes y muertes — cada una como cuota de su propio equipo, así la suerte del equipo se cancela.",
      signals: { souls: "Almas", damage: "Daño", deaths: "Muertes" },
      typical: (x: string) => `lo típico es ${x}`,
      costMost: (p: { signal: string; mine: string; typical: string; hero: string }) =>
        `Lo que más te costó: ${p.signal.toLowerCase()}. Tu parte fue ${p.mine} de la de tu equipo, ` +
        `y la de un ${p.hero} típico es ${p.typical}.`,
      helpedMost: (p: { signal: string; mine: string; typical: string; hero: string }) =>
        `Nada te bajó la nota: las tres señales quedaron del lado bueno. La que más sumó fue ` +
        `${p.signal.toLowerCase()}: ${p.mine} de la de tu equipo, contra ${p.typical} de un ${p.hero} típico.`,
      backToMatches: "Volver a la lista de partidas",
      backToSearch: "Buscar un jugador",
      noRank: "Todavía sin partidas rankeadas",
      rankUnknown: "No se pudo cargar el rango ahora",
      rankShare: (p: string) => `Por encima del ${p} de los jugadores con rango`,
      calibrating: (done: number, total: number) => `Calibrando · ${done} de ${total}`,
      calibratingLeft: (left: number) =>
        left === 1 ? "Falta 1 partida de calibración" : `Faltan ${left} partidas de calibración`,
      stats: {
        matches: "Partidas",
        winRate: "Victorias",
        kda: "K/M/A",
        souls: "Almas por minuto",
        top: "Más jugados",
        lastHitsDenies: "Golpes / denies",
      },
      cards: {
        profile: "Jugador",
        heroes: "Más jugados",
        activity: "Actividad",
        placings: "Ranking mundial",
        climb: "Próximo rango",
      },
      share: {
        button: "Tarjeta para compartir",
        making: "Dibujando…",
        download: "Descargar imagen",
        copyLink: "Copiar enlace",
        copied: "Enlace copiado",
        alt: (name: string) => `Tarjeta de Deadlock de ${name}`,
        labels: {
          rank: "Rango actual",
          peak: "Pico de la temporada",
          matches: "Partidas",
          winRate: "Winrate",
          kda: "K/D/A",
          heroes: "Más jugados",
        },
      },
      buildVs: {
        title: "Tu build contra la de tu banda",
        lead: (band: string) => `Lo que compras distinto que los jugadores de ${band} con el mismo héroe, esta temporada. Objetos de 1.600 almas o más.`,
        pick: "Héroe",
        more: "Compras más seguido",
        skip: "Te saltas",
        later: "Compras más tarde",
        earlier: "Compras antes",
        rate: (mine: string, band: string) => `${mine} de tus partidas · banda ${band}`,
        minute: (mine: string, band: string) => `min ${mine} · banda ${band}`,
        same: "Con este héroe compras lo mismo que tu banda.",
        none: "Todavía no hay compras cargadas de tus partidas de esta temporada.",
        loading: "Comparando tus compras…",
        failed: "No se pudo comparar tu build ahora.",
      },
      heroVs: {
        title: "Tus héroes contra tu banda",
        lead: (band: string) =>
          `Clasificatorias de esta temporada. Cada héroe contra los jugadores de ${band} con ese mismo héroe: 50 es su mediana, más es mejor.`,
        cols: { souls: "Almas", damage: "Daño", kda: "KDA", deaths: "Muertes" },
        colsFull: {
          souls: "Almas por minuto",
          damage: "Daño por minuto",
          kda: "KDA",
          deaths: "Muertes por partida (menos es mejor)",
        },
        overall: "General",
        matches: (n: number) => (n === 1 ? "1 partida" : `${n} partidas`),
        loading: "Midiendo cada héroe…",
        failed: "No se pudieron medir tus héroes ahora.",
        none: "Juega 5 clasificatorias con un héroe esta temporada para medirlo.",
      },
      luck: {
        title: "Suerte de rango",
        lead: (n: number) => `Tus últimas ${n} clasificatorias, con el rango actual de cada jugador.`,
        mates: "Tus compañeros",
        enemies: "Tus rivales",
        gap: (n: string, one: boolean, above: boolean) =>
          `Tu equipo promedió ${n} ${one ? "subnivel" : "subniveles"} ${above ? "por encima" : "por debajo"} del rival`,
        even: "Parejo: los dos equipos promediaron el mismo rango.",
        lower: (k: number, n: number, w: number) => `Equipo de menor rango en ${k} de ${n} · ganaste ${w}`,
        higher: (k: number, n: number, w: number) => `Equipo de mayor rango en ${k} de ${n} · ganaste ${w}`,
        loading: "Mirando el rango de cada jugador…",
        failed: "No se pudieron mirar los rangos ahora.",
        thin: "Todavía no hay suficientes clasificatorias con rangos conocidos.",
      },
      vsBand: {
        title: "Vos contra tu banda",
        lead: (band: string) =>
          `Tus promedios en clasificatorias de esta temporada contra los jugadores de salas ${band}. El punto eres tú; la marca es la mediana de la banda.`,
        loading: "Midiendo tu banda…",
        failed: "No se pudo medir tu banda ahora.",
        betterThan: (pct: number) => (pct >= 50 ? `mejor que el ${pct} %` : `peor que el ${100 - pct} %`),
        median: (v: string) => `mediana ${v}`,
        note: "Los percentiles se interpolan de la distribución publicada de la banda (DDSketch, error relativo ≤ 1 %).",
        metrics: {
          net_worth_per_min: "Almas por minuto",
          player_damage_per_min: "Daño por minuto",
          kda: "KDA",
          last_hits: "Golpes por partida",
          deaths: "Muertes por partida",
          accuracy: "Precisión",
          kills: "Kills por partida",
          assists: "Asistencias por partida",
          crit_shot_rate: "Tiros a la cabeza",
          denies: "Negaciones por partida",
          neutral_damage_per_min: "Daño a la jungla por minuto",
          boss_damage_per_min: "Daño a objetivos por minuto",
          self_healing_per_min: "Curación propia por minuto",
        },
      },
      performance: {
        standoutTitle: "Lo que te distingue",
        standoutLead: (band: string) => `Tus promedios en clasificatorias contra los jugadores de salas ${band}: lo mejor y lo peor primero.`,
        strengths: "Donde sacas ventaja",
        weaknesses: "Donde pierdes terreno",
        noWeakness: "Nada por debajo de la mediana de tu banda. Parejo en todo.",
        noStrength: "Todavía nada por encima de la mediana de tu banda.",
        line: (pct: number) => (pct >= 50 ? `mejor que el ${pct} % de tu banda` : `peor que el ${100 - pct} % de tu banda`),
        seeAll: "Ver todas tus cifras",
        noRank: "Hace falta un rango: juega clasificatorias esta temporada y tus cifras aparecen aquí.",
        groups: {
          fight: { title: "Pelea", lead: "Cuánto daño le haces al otro equipo y en cuántas kills participas." },
          aim: { title: "Puntería", lead: "Cuántos de tus disparos pegan, y cuántas veces le das a la cabeza." },
          souls: { title: "Almas", lead: "Qué tan rápido juntas: tropas, negaciones y la jungla." },
          objectives: { title: "Objetivos", lead: "Daño a guardianes, caminantes, santuarios y el Patrón, por minuto de partida." },
          survive: { title: "Seguir vivo", lead: "Morir cuesta almas y tiempo en el mapa. Menos es mejor." },
        },
      },
      rankHistory: {
        patch: (d: string) => `Parche grande · ${d}`,
        title: "Rango en el tiempo",
        lead: "Tu rango después de cada clasificatoria de esta temporada. Cada punto es una partida.",
        net: (n: number) =>
          n === 0
            ? "Sin cambios"
            : `${n > 0 ? "+" : "−"}${Math.abs(n)} ${Math.abs(n) === 1 ? "subnivel" : "subniveles"}`,
        since: (matches: number, day: string) =>
          `en ${matches} ${matches === 1 ? "clasificatoria" : "clasificatorias"} desde el ${day}`,
        peak: (rank: string) => `Pico: ${rank}`,
        point: (rank: string, day: string) => `${rank} · ${day}`,
        alt: (first: string, last: string) => `Rango en el tiempo, de ${first} a ${last}.`,
      },
      worldTagLabel: "Mundo",
      worldTagTitle: (of: string, min: number) =>
        `De ${of} jugadores con ${min}+ partidas clasificatorias esta temporada`,
      steamProfile: "Perfil de Steam",
      histCols: {
        hero: "Héroe",
        result: "Resultado",
        grade: "Nota",
        kda: "K/M/A",
        farm: "GP/DN",
        souls: "Almas",
        // "Tiempo" y no "Duración": nueve caracteres en Cinzel espaciado pedían
        // 93px de los 55 de la columna, y era el rótulo que más se salía.
        length: "Tiempo",
        rank: "Rango",
        when: "Cuándo",
      },
      histColsFull: {
        kda: "Kills / Muertes / Asistencias",
        farm: "Golpes / Denies",
      },
      rankUp: "Ascenso",
      rankUpTitle: (from: string, to: string) => `Ascenso en esta partida: ${from} → ${to}`,
      scopes: {
        label: "Modo de juego",
        name: {
          all: "Todas",
          ranked: "Clasificatorias",
          normal: "Normales",
          brawl: "Pelea callejera",
        },
        title: {
          all: "Todas las partidas del historial",
          ranked: "Clasificatorias desde que abrió el ranked",
          normal: "Todo lo que no es clasificatoria ni pelea callejera",
          brawl: "Partidas de pelea callejera",
        },
        empty: "No hay partidas en este modo.",
      },
      seasons: {
        label: "Temporada",
        name: (id: number) => `Temporada ${id}`,
        all: "Todas",
        title: (id: number, current: boolean) =>
          current ? `Temporada ${id}, la vigente` : `Temporada ${id}, ya terminada`,
        allTitle: "Todas las partidas, de todas las temporadas",
        peak: "Pico de la temporada",
        final: (season: number) => `Final de la Season ${season}`,
      },
      placingsLead: (n: number, season: number, final: boolean) =>
        (n === 1 ? "Top 100 del mundo con 1 héroe" : `Top 100 del mundo con ${n} héroes`) +
        ` · Season ${season}${final ? ", posiciones finales" : ""}.`,
      placingTitle: (hero: string, place: number) => `#${place} del mundo con ${hero}`,
      showMore: "Mostrar más partidas",
      activity: {
        weeks: (n: number) => `Últimas ${n} semanas`,
        won: "Más victorias",
        lost: "Más derrotas",
        none: "Sin jugar",
        day: (date: string, wins: number, losses: number) =>
          `${date} · ${wins}V ${losses}D`,
      },
      peers: {
        matesTitle: "Compañeros",
        enemiesTitle: "Rivales",
        matesLead: "Con quiénes jugaste al menos dos veces, y cómo salió.",
        enemiesLead: "Con quiénes te cruzaste al menos dos veces, y cómo salió.",
        matches: (n: string) => `${n} juntas`,
        against: (n: string) => `${n} en contra`,
        rowTitle: (name: string, matches: number, wins: number, losses: number) =>
          `${name} · ${matches} partidas · ${wins}V ${losses}D`,
      },
      career: {
        title: "Tus héroes",
        lead: (season: number | null) =>
          season ? `Cada héroe en la Season ${season}, todos los modos, no sólo las partidas de la lista.` : "Tu carrera entera con cada héroe, no sólo las partidas de la lista.",
        cols: { matches: "Partidas", winRate: "Victorias", accuracy: "Precisión" },
        record: (wins: number, losses: number) => `${wins}V ${losses}D`,
        crit: (rate: string) => `${rate} de tiros críticos`,
      },
      heroFit: {
        title: "Te conviene jugar más",
        lead: (band: string, min: number) =>
          `Los héroes con los que tu carrera gana más de lo que gana ese héroe en salas ${band}. ` +
          `Desde ${min} partidas; las que tienen más partidas pesan más.`,
        you: (wr: string) => `Vos: ${wr}`,
        games: (n: number) => `${n} partidas`,
        band: (wr: string) => `vs ${wr} en tu rango`,
        none: "Todavía ningún héroe te rinde claramente más que a tu rango.",
      },
      farmTitle: (lastHits: number, denies: number) => `${lastHits} golpes, ${denies} denies`,
      filterByHero: (hero: string) => `Filtrar por ${hero}`,
      shown: (visible: number, total: number) => {
        if (visible >= total) return total === 1 ? "1 partida" : `${total} partidas`;
        return `Mostrando las ${visible} más recientes de ${total} partidas`;
      },
      traits: {
        title: "Rasgos",
        lead: "Lo que tus partidas dicen de cómo juegas. Cada etiqueta sale de una regla fija, con el número que la disparó.",
        list: {
          farmer: ["Buen farmeo", (v: string) => `Más almas por minuto que el ${v}% de tu rango`],
          lowFarm: ["Farmeo bajo", (v: string) => `El ${v}% de tu rango junta más almas por minuto`],
          damageDealer: ["Pega fuerte", (v: string) => `Más daño a héroes por minuto que el ${v}% de tu rango`],
          lowDamage: ["Poco daño", (v: string) => `El ${v}% de tu rango hace más daño por minuto`],
          sharpshooter: ["Buena puntería", (v: string) => `Más puntería que el ${v}% de tu rango`],
          sprayer: ["Puntería floja", (v: string) => `El ${v}% de tu rango tiene más puntería`],
          survivor: ["Difícil de matar", (v: string) => `Muere menos que el ${v}% de tu rango`],
          diesALot: ["Muere mucho", (v: string) => `El ${v}% de tu rango muere menos`],
          lastHitter: ["Buen último golpe", (v: string) => `Más últimos golpes que el ${v}% de tu rango`],
          missesLastHits: ["Pierde últimos golpes", (v: string) => `El ${v}% de tu rango consigue más últimos golpes`],
          cleanKda: ["Buen KDA", (v: string) => `Mejor KDA que el ${v}% de tu rango`],
          roughKda: ["KDA flojo", (v: string) => `El ${v}% de tu rango tiene mejor KDA`],
          hotStreak: ["En racha", (v: string) => `${v} victorias seguidas`],
          coldStreak: ["Mala racha", (v: string) => `${v} derrotas seguidas`],
          inForm: ["En forma", (v: string) => `Ganó el ${v} de sus partidas recientes`],
          outOfForm: ["Fuera de forma", (v: string) => `Ganó sólo el ${v} de sus partidas recientes`],
          climbing: ["Subiendo", (v: string) => `${v} subniveles arriba esta temporada`],
          falling: ["Bajando", (v: string) => `${v} subniveles abajo esta temporada`],
          winning: ["Récord ganador", (v: string) => `${v} de victorias en las partidas medidas`],
          losing: ["Récord perdedor", (v: string) => `${v} de victorias en las partidas medidas`],
          oneTrick: ["Un solo héroe", (v: string, hero: string) => `El ${v} de sus partidas son con ${hero}`],
          specialist: ["Especialista", (v: string, hero: string) => `${v} de victorias con ${hero}`],
          stubborn: ["Insiste con el mismo", (v: string, hero: string) => `${v} de victorias con ${hero}, su más jugado`],
          widePool: ["Demasiados héroes", (v: string) => `${v} héroes distintos en las últimas 30 partidas`],
          closer: ["Cierra las largas", (v: string) => `${v} de victorias en partidas de más de 40 minutos`],
          fadesLate: ["Se cae al final", (v: string) => `${v} de victorias en partidas de más de 40 minutos`],
          winsEarly: ["Gana rápido", (v: string) => `${v} de victorias en partidas de menos de 25 minutos`],
          losesEarly: ["Se cae temprano", (v: string) => `${v} de victorias en partidas de menos de 25 minutos`],
          tilts: ["Se tiltea", (v: string) => `${v} de victorias justo después de perder`],
          bouncesBack: ["Se repone", (v: string) => `${v} de victorias justo después de perder`],
          fadesInSessions: ["Se queda sin nafta", (v: string) => `${v} de victorias desde la cuarta partida de una sesión`],
          warmsUp: ["Entra en calor", (v: string) => `${v} de victorias desde la cuarta partida de una sesión`],
          duo: ["Mejor acompañado", (v: string) => `${v} de victorias con su mejor compañero habitual (5 o más partidas juntos)`],
          soloQueue: ["Juega solo", (v: string) => `Sin compañero habitual en ${v} partidas`],
          grinder: ["Incansable", (v: string) => `${v} partidas en las últimas dos semanas`],
          mostSouls: ["El más rico", (v: string) => `${v} almas, el que más en la partida`],
          topDamage: ["Más daño", (v: string) => `${v} de daño a héroes, el que más en la partida`],
          teamRichest: ["El más rico del equipo", (v: string) => `El ${v} de las almas del equipo`],
          teamTopDamage: ["Más daño del equipo", (v: string) => `El ${v} del daño a héroes del equipo`],
          carriedDamage: ["Cargó el daño", (v: string) => `El ${v} del daño a héroes del equipo`],
          objectives: ["Va a los objetivos", (v: string) => `El ${v} del daño a objetivos del equipo, el que más en la partida`],
          healer: ["Curó al equipo", (v: string) => `El ${v} de la curación del equipo`],
          untouchable: ["Intocable", (v: string) => `Sólo ${v} muertes`],
          killLeader: ["Más bajas", (v: string) => `${v} bajas, el que más en la partida`],
          playmaker: ["Arma las jugadas", (v: string) => `${v} asistencias, el que más en la partida`],
          everywhere: ["En todas las peleas", (v: string) => `Participó en el ${v} de las bajas del equipo`],
          efficient: ["Más con menos", (v: string) => `El ${v} del daño del equipo con una parte menor de sus almas`],
          diedMost: ["El que más murió", (v: string) => `${v} muertes, el que más en la partida`],
          lowImpact: ["Poco impacto", (v: string) => `Sólo el ${v} del daño a héroes del equipo`],
          farmedNotFought: ["Farmeó y no peleó", (v: string) => `Apenas el ${v} del daño del equipo con una parte mayor de sus almas`],
          poorest: ["El más pobre", (v: string) => `${v} almas, el que menos en la partida`],
          absent: ["Lejos de las peleas", (v: string) => `Participó sólo en el ${v} de las bajas del equipo`],
          noObjectives: ["Ignoró los objetivos", (v: string) => `El ${v} del daño a objetivos del equipo`],
          fastStart: ["Buen arranque", (v: string) => `N.º ${v} en almas al minuto 10`],
          lateBloomer: ["Remontó solo", (v: string) => `Mitad de abajo al minuto 10, n.º ${v} en almas al final`],
          lostLead: ["Perdió la ventaja", (v: string) => `Entre los 3 primeros en almas al minuto 10, n.º ${v} al final`],
          comeback: ["Remontada", (v: string) => `El equipo llegó a tener ${v} menos almas que el rival y ganó igual`],
          threwLead: ["Regalaron la ventaja", (v: string) => `El equipo llegó a tener ${v} más almas que el rival y perdió`],
          focused: ["El blanco del rival", (v: string) => `Recibió ${v} de daño, el que más en la partida`],
        } as Record<string, [string, (v: string, hero: string) => string]>,
      },
      streakForm: {
        title: "Forma reciente",
        streakWin: (n: number) => `${n} victorias seguidas`,
        streakLoss: (n: number) => `${n} derrotas seguidas`,
        window: (n: number) => (n === 1 ? "Última partida" : `Últimas ${n}`),
        ranked: (n: number) => `Sobre tus partidas clasificatorias de esta temporada — llevas ${n}.`,
        fallback: (n: number, min: number) => {
          const cuantas =
            n === 0 ? "ninguna partida clasificatoria todavía" : n === 1 ? "sólo 1 partida clasificatoria" : `sólo ${n} partidas clasificatorias`;
          return `El modo clasificatorio recién abrió esta temporada y tienes ${cuantas} — esto mide todas tus partidas hasta que llegues a ${min}.`;
        },
        scoped: {
          ranked: (n: number) =>
            n === 1
              ? "Sobre 1 partida clasificatoria."
              : `Sobre tus ${n} partidas clasificatorias.`,
          normal: (n: number) =>
            n === 1 ? "Sobre 1 partida normal." : `Sobre tus ${n} partidas normales.`,
          brawl: (n: number) =>
            n === 1
              ? "Sobre 1 partida de pelea callejera."
              : `Sobre tus ${n} partidas de pelea callejera.`,
        },
      },
      cols: {
        player: "Jugador",
        souls: "Almas",
        kda: "K/M/A",
        damage: "Daño",
        obj: "Objetivos",
        heal: "Curación",
        items: "Objetos",
      },
      soulsTitle: "Quién iba arriba en almas",
      soulsLead: (team: string, souls: string) => `${team} arriba por ${souls}`,
      soulsNote:
        "El gráfico es la diferencia entre las almas totales de los dos equipos: arriba de la línea manda Hidden King, abajo Archmother. Pasa por encima para leer cualquier momento; las barras muestran las almas de cada jugador en ese instante.",
      buildTitle: "Qué compró, en orden",
      boughtAt: (m: string) => `comprado en el minuto ${m}`,
      adviceTitle: "Qué costaron las compras",
      families: {
        resist: (p: { share: string; rate: string; item: string; spirit: boolean }) =>
          `El ${p.share} del daño que recibiste fue de ${p.spirit ? "espíritu" : "bala"}, y terminaste ` +
          `sin resistencia de ${p.spirit ? "espíritu" : "bala"}. El ${p.rate} de los que ganaron ` +
          `contra un equipo así tenía ${p.item}.`,
        skipped: (p: { rate: string; item: string }) =>
          `El ${p.rate} de los que ganaron este cruce terminó con ${p.item}, y no lo compraste.`,
        late: (p: { rate: string; item: string; mine: string; theirs: string }) =>
          `Compraste ${p.item} en el minuto ${p.mine}. Entre el ${p.rate} de los que ganaron y terminan ` +
          `con él, la mediana de compra es el minuto ${p.theirs}.`,
        unupgraded: (p: { rate: string; item: string; from: string }) =>
          `Terminaste la partida todavía con ${p.from}. El ${p.rate} de los que ganaron lo mejoró a ${p.item}.`,
        souls: (p: { mine: string; theirs: string }) =>
          `Terminaste con ${p.mine} almas sin gastar. Los que ganaron con este héroe terminaron con ${p.theirs}.`,
        slots: (p: { mine: string; theirs: string }) =>
          `Terminaste con ${p.mine} objetos. Los que ganaron con este héroe terminaron con ${p.theirs}.`,
        split: (p: { weapon: string; vitality: string; spirit: string; theirs: string }) =>
          `Repartiste ${p.weapon} en arma, ${p.vitality} en vitalidad y ${p.spirit} en espíritu. ` +
          `Los que ganaron con este héroe repartieron ${p.theirs}.`,
        imbue: (p: { rate: string }) =>
          `No imbuiste ninguna habilidad. El ${p.rate} de los que ganaron con este héroe imbuyó una.`,
        sold: (p: { item: string; rate: string; at: string }) =>
          `Vendiste ${p.item} en el minuto ${p.at}. Solo el ${p.rate} de los que ganaron y lo compraron lo vendió.`,
      },
    },

    mastery: {
      title: "Qué compra la práctica",
      lead: (a, from, b, to) =>
        `El porcentaje de victoria va de ${a} con ${from}+ partidas con este héroe a ${b} con ${to}+.`,
      games: (from) => `${from}+ partidas`,
      caveat:
        "Medido dentro de una sola banda de rango, así que el nivel de la sala queda fijo. " +
        "No separa aprender al héroe de ser mejor jugador desde antes.",
    },

    /**
     * Remontadas (2026-09-30): cuánto vale ir adelante o atrás en almas en cada
     * minuto. La pregunta más repetida de los foros después del parche del 16/9.
     */
    map: {
      title: "Mapa de Deadlock,",
      accent: " minuto a minuto",
      lead:
        "Cada campamento de la jungla, caja, estatua y objetivo del mapa de Deadlock: cuánta vida tiene, " +
        "cuántas almas da y cuándo aparece. Arma una ruta de farmeo y mira cuánto tarda con cada héroe.",
      alt: "Mapa de Deadlock con los campamentos de la jungla, las cajas y los objetivos",
      layers: "Capas",
      groups: { jungle: "Jungla", loot: "Botín", objectives: "Objetivos", places: "Lugares" },
      kinds: {
        "camp-small": ["Campamento chico", "Campamentos chicos"],
        "camp-medium": ["Campamento mediano", "Campamentos medianos"],
        "camp-large": ["Campamento grande", "Campamentos grandes"],
        vault: ["Sacrificio del Pecador", "Sacrificios del Pecador"],
        midboss: ["Jefe del medio", "Jefe del medio"],
        crate: ["Caja", "Cajas"],
        "tough-crate": ["Caja reforzada", "Cajas reforzadas"],
        statue: ["Estatua dorada", "Estatuas doradas"],
        health: ["Vida flotante", "Vidas flotantes"],
        buff: ["Potenciador del puente", "Potenciadores del puente"],
        walker: ["Caminante", "Caminantes"],
        "base-guardian": ["Guardián de la base", "Guardianes de la base"],
        shrine: ["Santuario", "Santuarios"],
        patron: ["Patrón", "Patrones"],
        shop: ["Tienda", "Tiendas"],
      },
      about: {
        "camp-small": "Los primeros en aparecer y los que más rápido vuelven.",
        "camp-medium": "El grueso de la jungla: la mayoría de los campamentos del mapa son de este tamaño.",
        "camp-large": "Los campamentos comunes más duros, y los que más almas dan por limpieza.",
        vault: "Una máquina que se golpea para sacarle almas. Algunas tienen criaturas de guardia.",
        midboss: "Aparece con la partida y gana vida cada minuto. Cada reaparición llega antes, hasta un piso.",
        crate: "Se rompe y da almas, aunque no siempre las suelta. Las cajas vuelven por grupos, cada uno con su reloj.",
        "tough-crate": "Sólo se rompe con un golpe pesado cuerpo a cuerpo. Siempre suelta almas, el doble que una caja común.",
        statue: "Se rompe y da una mejora permanente. Las estatuas vuelven por grupos, cada uno con su reloj.",
        health: "Una curación flotante que agarra cualquiera.",
        buff: "Una mejora temporal que aparece con reloj.",
        walker: "El segundo objetivo de cada carril.",
        "base-guardian": "Dos cuidan la entrada de cada carril a la base.",
        shrine: "Tienen que caer los dos para poder dañar al Patrón.",
        patron: "El objetivo final. Tiene varias fases, así que no se muestra una sola cifra de vida.",
        shop: "Donde se compran los objetos.",
      },
      units: {
        weak: (n: number) => (n === 1 ? "1 chica" : `${n} chicas`),
        normal: (n: number) => (n === 1 ? "1 mediana" : `${n} medianas`),
        strong: (n: number) => (n === 1 ? "1 grande" : `${n} grandes`),
        vault: (n: number) => (n === 1 ? "1 máquina" : `${n} máquinas`),
        boss: () => "1 jefe",
      },
      mode: { label: "Qué hace un click", inspect: "Mirar", route: "Armar una ruta" },
      panel: { info: "Ficha", route: "Ruta", layers: "Capas" },
      creatures: {
        barrel: "Barril imitador",
        book: "Libro maldito",
        drain_creature: "Criatura del desagüe",
        lantern: "Espíritu del farol",
        mushroom: "Hongo",
        plant: "Planta carnívora",
        specimen: "Espécimen",
        stagehand: "Tramoyista",
        underground: "Habitante del túnel",
      },
      ticks: { small: "Chicos", crates: "Cajas", medium: "Medianos", large: "Grandes + Sacrificios" },
      route: {
        title: "Tu ruta",
        lead: "Pasa a Armar una ruta y toca campamentos, cajas o estatuas en el orden en que los harías. Cada toque suma una parada; tocarla de nuevo la saca.",
        hint: "Armando una ruta: toca una marca para sumarla como próxima parada, y tócala de nuevo para sacarla.",
        hero: "Héroe",
        dps: "Daño por segundo",
        suggest: "Sugerir una ruta para",
        side: "Lado",
        west: "Jungla izquierda",
        east: "Jungla derecha",
        speed: (v: string) =>
          `Corriendo a ${v} m/s. El daño por segundo arranca en el del arma base del héroe, con recargas: escribe el tuyo para que coincida con una partida real.`,
        empty: "Todavía no hay paradas. Arma una tocando el mapa, o pide una ruta sugerida.",
        notUp: "todavía no apareció",
        walk: "camina",
        clear: "limpia",
        time: "Tiempo total",
        souls: "Almas",
        repeat: "La ruta entera vuelve en",
        repeatNote: (wait: string, last: string) =>
          `Contado desde que empiezas. Al terminar son ${wait} de espera; la última parada en volver es: ${last}.`,
        remove: "Sacar esta parada",
        addStop: "Sumar a la ruta",
        removeStop: "Sacar de la ruta",
        share: "Copiar el enlace de esta ruta",
        copied: "Enlace copiado",
        undo: "Sacar la última parada",
        clearAll: "Borrar la ruta",
        note:
          "Los tiempos son estimados: caminar es la distancia en línea recta más un 35% por paredes y escaleras, sin tirolesas; limpiar es la vida de la parada dividida por el daño por segundo de arriba. Las almas de una caja son el promedio de lo que suelta. Cada parada arranca su reloj de reaparición cuando la limpias. Las rutas sugeridas sólo usan campamentos que ya aparecieron al minuto elegido.",
      },
      heat: {
        title: "Mapa de calor",
        modes: { off: "Apagado", deaths: "Dónde muere", kills: "Dónde mata" },
        team: "Equipo",
        band: "Rango",
        allRanks: "Todos los rangos",
        slice: (m: number) => (m >= 30 ? "después del minuto 30" : `entre el minuto ${m} y el ${m + 10}`),
        lead: (mode: "off" | "deaths" | "kills", team: string, slice: string, n: string, from: string, to: string) =>
          `${mode === "kills" ? "Kills de" : "Muertes de"} ${team} ${slice}: ${n} del ${from} al ${to}, todos los héroes. Mueve el tiempo de partida para ver cómo cambia.`,
        missing: "Todavía no hay datos para este rango y este momento.",
      },
      ziplines: "Carriles y tirolesas",
      lanes: { "1": "Carril amarillo", "4": "Carril azul", "6": "Carril verde" },
      minute: "Minuto de partida",
      timeNote:
        "Los íconos apagados todavía no aparecieron a esa altura. Rueda o botones para acercar, arrastra para mover, y toca un ícono para ver su ficha.",
      fromStart: "Desde el inicio",
      zoomIn: "Acercar",
      zoomOut: "Alejar",
      zoomReset: "Volver a la vista entera",
      pickTitle: "Elige una marca",
      pick: "Toca cualquier marca del mapa para ver qué es, cuánto aguanta y cuándo aparece.",
      facts: {
        units: "Criaturas",
        health: "Vida",
        healthAt: (t: string) => `Vida total al ${t}`,
        soulsAt: (t: string) => `Almas al ${t}`,
        dropChance: "Probabilidad de soltarlas",
        first: "Primera aparición",
        respawn: "Vuelve cada",
      },
      table: {
        title: "Todo lo que hay en el mapa",
        lead: "La vida y las almas son las de un campamento entero al inicio de la partida; cuando los de un tamaño no son iguales, se muestra el rango.",
        what: "Qué",
        count: "En el mapa",
        health: "Vida",
        souls: "Almas",
        first: "Primera aparición",
        respawn: "Vuelve cada",
        crateSouls: (v: string, perMin: string, chance: number) => `${v} + ${perMin}/min${chance < 100 ? ` · ${chance}%` : ""}`,
        note: (a: string, b: string) =>
          `Los objetivos van con el color de su lado: ámbar para ${a}, azul para ${b}. Las cajas y las estatuas listan un tiempo por grupo de reaparición; un porcentaje es la probabilidad de que la caja suelte sus almas.`,
      },
    },
    draft: {
      kicker: "Armador de equipo",
      title: "Draft de Deadlock:",
      titleBreak: " ¿quién gana?",
      lead:
        "Elige los seis héroes de cada lado y mira a qué equipo favorece el draft, y por qué: qué tan " +
        "fuerte es cada héroe en tu rango, quién le gana a quién y qué héroes se llevan bien.",
      amber: "Hidden King",
      sapphire: "Archmother",
      pick: "Elige un héroe",
      pickFor: (team: string) => `Sumando a ${team}`,
      empty: "Vacío",
      remove: (name: string) => `Sacar a ${name}`,
      clear: "Vaciar",
      swap: "Cambiar de lado",
      share: "Copiar enlace",
      copied: "Enlace copiado",
      chance: "Chance de ganar",
      even: "Elige héroes para ver las chances",
      why: "Lo que inclina",
      none: "Todavía nada inclina la balanza",
      hero: (name: string, wr: string) => `${name} gana ${wr} en este rango`,
      counter: (a: string, b: string) => `${a} le gana a ${b}`,
      synergy: (a: string, b: string) => `${a} y ${b} se llevan bien`,
      clash: (a: string, b: string) => `${a} y ${b} no combinan`,
      best: (team: string) => `Mejor próximo héroe para ${team}`,
      accuracy: (pct: string, n: string) =>
        `El draft solo acierta al ganador en el ${pct} de ${n} partidas recientes de este rango. El resto lo deciden los jugadores.`,
      noModel: "Todavía no hay modelo para este rango.",
    },
    comebacks: {
      title: "Remontadas en Deadlock:",
      titleBreak: " cuánto vale ir adelante",
      lead:
        "Si pierdes la línea, ¿perdiste? Cuántas veces gana un equipo según cuántas almas de ventaja " +
        "o de desventaja llevaba en cada minuto de una clasificatoria.",
      headline: (minute: number, from: string, to: string, pct: string) =>
        `Al minuto ${minute}, de ${from} a ${to} abajo: ganas ${pct}`,
      headlineDeep: (minute: number, over: string) => `gana el que va más de ${over} abajo al minuto ${minute}`,
      headlineEarly: (minute: number, from: string, to: string) =>
        `todavía gana al minuto ${minute} yendo de ${from} a ${to} abajo: el principio perdona`,
      oneIn: (n: number) => `1 de cada ${n}`,
      boardTitle: "Victorias según la ventaja de almas",
      boardLead:
        "Cada casilla: cuántas veces ganó el equipo que en ese minuto iba con esa ventaja (o desventaja) " +
        "de almas. La ventaja es relativa: las almas de más sobre el promedio de los dos equipos.",
      minute: "Minuto",
      behind: "Abajo",
      ahead: "Arriba",
      even: "Parejo",
      thin: "Pocas partidas",
      cell: (minute: number, range: string, pct: string, n: string) =>
        `Minuto ${minute}, ${range}: ganó el ${pct} (${n} partidas)`,
      sample: (n: string, from: string, to: string) => `${n} partidas clasificatorias · del ${from} al ${to}`,
      read:
        "Cómo se lee: busca el minuto a la izquierda y cuánto iba arriba o abajo tu equipo; el número " +
        "es cuántas veces ganaron los equipos que estaban así.",
      compare: {
        title: "Antes y después del recorte a las remontadas",
        lead: (date: string, days: number) =>
          `El parche del ${date} recortó las mecánicas de remontada. Los mismos ${days} días de cada lado, al minuto 20.`,
        before: "Antes",
        after: "Después",
        lopsided: "Partidas ya desparejas (más de 10 % de diferencia)",
        back10: "Remontadas yendo de 10 a 20 % abajo",
        back20: "Remontadas yendo más de 20 % abajo",
      },
    },
    ladder: {
      title: "Rangos",
      titleBreak: " de Deadlock",
      lead:
        "La Temporada 1 reinició todos los rangos el 30 de julio. Esto es la escalera " +
        "reconstruyéndose, día a día: cuánta gente hay en cada escalón y a qué nivel se juega.",
      view: { matches: "Partidas", players: "Jugadores" },
      /** Cuántos puntos da cada partida, medido (2026-09-30). */
      points: {
        title: "Cuántos puntos da cada partida",
        lead: (n: string, from: string, to: string) =>
          `Medido en ${n} partidas clasificatorias, del ${from} al ${to}. El número es el que le tocó a la mayoría.`,
        streakHead: "Victoria seguida n.º",
        nth: (k: number, last: boolean) => (last ? `${k + 1}.ª o más` : `${k + 1}.ª`),
        avg: (pts: string) => `Promedio ${pts}`,
        loss: "Derrota",
        shield: "Derrota con escudo de descenso",
        shieldNote: "El escudo se lleva el golpe (promedio)",
        calibration: "Calibrando, victoria / derrota",
      },
      mine: {
        title: "¿Dónde estás tú?",
        pick: "Tu rango",
        none: "Elige tu rango para ver cuánta gente tienes abajo y cuántas victorias te faltan para subir.",
        above: (n: string) => `de los ${n} jugadores clasificados medidos hoy están por debajo tuyo`,
        sub: (tier: string, sub: number) => `${tier} ${sub}`,
      },
      calc: {
        title: "¿Cuántas victorias para subir?",
        progress: "Puntos dentro del subnivel",
        streak: "Victorias seguidas",
        streakN: (n: number, last: boolean) => (last ? `${n}+` : String(n)),
        nextSub: "Próximo subnivel",
        nextTier: "Próximo rango",
        drop: "Derrotas para bajar un subnivel",
        wins: (n: number) => (n === 1 ? "1 victoria" : `${n} victorias`),
        losses: (n: number) => (n === 1 ? "1 derrota" : `${n} derrotas`),
        far: "200+ victorias",
        to: (name: string) => `a ${name}`,
        eternus:
          "Los subniveles de Eternus son cortes de percentil que se recalculan cada día: no hay un número fijo de victorias para contar.",
        note: (win: string, loss: string) =>
          `Cuenta victorias seguidas con los puntos de hoy: ${win} por victoria, más desde la tercera seguida; ${loss} por derrota. Sin escudos de descenso.`,
      },
      viewNote: {
        matches: "A qué nivel se están jugando las partidas, según el promedio de cada sala.",
        players: "Cuánta gente vimos en cada rango, contada una sola vez, en el último que le conocemos.",
      },
      calibrating: (pct, ranked, seen) =>
        `Solo el ${pct} de los jugadores terminó su calibración (${ranked} de ${seen} cuentas). ` +
        "Los que terminaron primero son los que más juegan, que suelen estar más arriba, " +
        "así que los rangos altos se ven más llenos de lo que están. Se corrige solo a medida " +
        "que el resto calibra.",
      players: "jugadores",
      matches: "partidas",
      byRank: "Por rango",
      day: "Por día",
      empty: "Todavía no hay partidas rankeadas.",
      sides: {
        title: "Qué lado gana",
        lead:
          "Deadlock no es simétrico, y la diferencia crece con el rango. Medido solo sobre partidas rankeadas.",
        overall: (pct, err) => `${pct} ± ${err}`,
        // Nombres propios de los patronos: no se traducen, igual que "Bebop".
        team0: "Hidden King",
        team1: "Archmother",
        thin: (min) =>
          `Todavía no hay partidas rankeadas suficientes para separarlo por rango — cada uno ` +
          `necesita unas ${min}. Se completa solo a medida que crece el corpus rankeado.`,
      },
    },
    builder: {
      kicker: "Armador de builds",
      title: "Armador de builds de Deadlock",
      lead:
        "Elige un héroe y doce objetos de la tienda del juego. Te decimos cuántas almas son, qué " +
        "bonificación de inversión te dan y cuánto se parece a las builds que ganan de verdad.",
      pickHero: "Elige un héroe",
      shop: "Tienda",
      all: "Todos los objetos",
      filters: {
        label: "Filtrar la tienda",
        clear: "Quitar filtros",
        count: (n: number) => (n === 1 ? "1 objeto" : `${n} objetos`),
      },
      cats: { weapon: "Arma", vitality: "Vitalidad", spirit: "Espíritu" },
      showValue: "Ver valor medido",
      valueNote: "El número de cada tarjeta: puntos de victoria por encima de lo que suele dar su precio, de la tier list de objetos.",
      yourBuild: "Tu build",
      slotsUsed: (n, max) => `${n} / ${max}`,
      emptySlot: "Casilla vacía",
      remove: (item) => `Quitar ${item}`,
      add: (item) => `Agregar ${item}`,
      investment: "Inversión de almas",
      damage: { weapon: "daño de arma", vitality: "vida extra", spirit: "poder espiritual" },
      next: (souls, bonus) => `próximo: ${souls} → ${bonus}`,
      maxed: "tope de la escalera",
      similar: "Las builds medidas más parecidas",
      similarRow: (games, wr) => `${games} partidas · ${wr} ganadas`,
      noSimilar: "Agrega objetos para compararla con las builds que se juegan.",
      copyLink: "Copiar link",
      copied: "¡Copiado!",
      clear: "Vaciar",
      loadMostPlayed: "Empezar de la más jugada",
      upgradeSticker: "Mejora",
      activeTag: "Activo",
      imbueTag: "Imbuir",
      owned: "Adquirido",
      starred: (hero) => `En la build más jugada de ${hero}`,
      itemValue: "Valor de los objetos",
      modes: { build: "Build final", guide: "Guía de compra" },
      modeHint: {
        build: "Hacer clic en un objeto lo suma a tus 12 casillas.",
        guide: "Hacer clic en un objeto lo suma a la categoría seleccionada.",
      },
      addedTo: (item, cat) => `${item} agregado a ${cat}.`,
      stats: {
        title: "Estadísticas del héroe",
        note: "Los números base del juego más lo que cada objeto da siempre. Los efectos condicionales no se cuentan.",
        labels: {
          bulletDamage: "Daño por bala",
          pellets: "Balas por disparo",
          dps: "DPS",
          magazineDamage: "Daño por cargador",
          clip: "Munición",
          fireRate: "Disparos por segundo",
          reload: "Tiempo de recarga",
          weaponDamage: "Daño de arma",
          bulletVelocity: "Velocidad de bala",
          bulletLifesteal: "Robo de vida de balas",
          lightMelee: "Cuerpo a cuerpo ligero",
          heavyMelee: "Cuerpo a cuerpo pesado",
          health: "Vida",
          healthRegen: "Regeneración de vida",
          outOfCombatRegen: "Regeneración fuera de combate",
          bulletResist: "Resistencia a balas",
          spiritResist: "Resistencia espiritual",
          meleeResist: "Resistencia cuerpo a cuerpo",
          debuffResist: "Resistencia a desventajas",
          moveSpeed: "Velocidad de movimiento",
          sprintSpeed: "Velocidad de carrera",
          stamina: "Aguante",
          spiritPower: "Poder espiritual",
          cooldownReduction: "Reducción de enfriamiento",
          abilityRange: "Alcance de habilidades",
          abilityDuration: "Duración de habilidades",
          spiritLifesteal: "Robo de vida espiritual",
        },
      },
      editor: {
        title: "Editor de la build",
        lead: "Como el del juego: categorías con nombre y una nota, y los objetos en el orden en que se compran. Arrastra las tarjetas para reordenarlas o pasarlas de categoría, y la esquina para cambiar el tamaño del recuadro.",
        addCategory: "Añadir categoría",
        newCategory: "Nueva categoría",
        seed: "Empezar de la build medida",
        namePlaceholder: "Nombre de la categoría",
        descPlaceholder: "Una nota para esta categoría",
        moveUp: "Subir",
        moveDown: "Bajar",
        remove: "Borrar categoría",
        resize: "Arrastra para cambiar el ancho y el alto",
        drag: "Arrastra para mover la categoría",
        select: (cat) => `Agregar objetos a ${cat}`,
        emptyCategory: "Haz clic en objetos de la tienda o arrástralos aquí.",
        removeFrom: (item, cat) => `Quitar ${item} de ${cat}`,
        empty: "Todavía no hay categorías. Añade una, o empieza de la build que se juega.",
      },
      abilities: {
        title: "Orden de los puntos de habilidad",
        hint: "Haz clic en una habilidad para darle su próximo punto. El rombo la desbloquea; 1, 2 y 5 son los puntos que cuesta cada mejora.",
        add: (name) => `Darle un punto a ${name}`,
        undo: "Deshacer",
        clear: "Borrar",
        loadMeasured: "Cargar el orden medido",
        unlock: "desbloqueo",
        upgrade: (n) => `mejora, ${n} pts`,
      },
      upgradesYour: (item) => `Mejora tu ${item}`,
      upgradesTo: "Se mejora a",
      value: (v) => `${v} pts sobre su precio`,
      status: {
        added: (item) => `${item} agregado.`,
        upgraded: (item, from) => `${from} se mejoró a ${item}.`,
        duplicate: (item) => `${item} ya está en la build.`,
        "has-upgrade": (item) => `Ya tienes la mejora de ${item}.`,
        full: "La build está llena: saca un objeto primero.",
        unknown: "Ese objeto no está en la tienda.",
      },
    },
    buildCard: {
      toggle: (hero) => `Ver qué comprar en ${hero}`,
      phase: { early: "Inicio", mid: "Medio juego", late: "Juego tardío" },
      phaseRange: { early: "0 – 12 min", mid: "12 – 22 min", late: "22+ min" },
      mostPlayed: "La más jugada",
      bestWinRate: "Rinde más",
      none: "Todavía no hay partidas suficientes con este héroe.",
      // Los rasgos van como sustantivo y no como adjetivo: "Vampirismo de
      // espíritu" se lee bien y "Vampírica de espíritu" no concuerda con nada.
      // Con el rasgo "Daño" y el daño de arma saldría "Daño de daño de arma":
      // ahí el daño ya dice todo y va solo.
      name: (damage, trait) =>
        trait === "Daño" && damage.startsWith("daño")
          ? damage.charAt(0).toUpperCase() + damage.slice(1)
          : `${trait} de ${damage}`,
      damage: { weapon: "daño de arma", vitality: "vida extra", spirit: "poder espiritual" },
      trait: { dps: "Daño", vampiric: "Vampirismo", survival: "Aguante" },
      damageSplit: "Inversión de almas",
      investment: (souls: string) => `${souls} almas`,
      unlockOrder: "Orden de habilidades",
      skillPath: "Cómo subir las habilidades",
      board: {
        popular: "Populares",
        popularLead: "Lo que más compran los jugadores de este héroe.",
        faded: "Apagados: componentes que después se mejoran a otro objeto.",
        order: (n: number) => `Compra n.º ${n}`,
        step: (n: number) => `Punto ${n}`,
        unlock: "Desbloqueo",
        upgrade: (n: number) => `Mejora ${n}`,
      skillsFrom: (build: string) => `De la build ${build}, la más jugada`,
      },
      skillPathNote: "El orden en que la mayoría sube sus habilidades, paso a paso.",
      skillStep: (n) => `paso ${n}`,
      priority: "Qué mejorar primero",
      priorityRank: (n) => `${n}º`,
      buyOrder: "En qué orden comprar",
      buyOrderNote:
        "Cada compra en orden, con los componentes — un tier 4 se arma, no se compra. " +
        "La flecha marca un paso que mejora algo ya comprado.",
      upgradeStep: "Mejora algo que ya se compró",
      items: (n) => `La build core · ${n} objetos`,
      byTier: "Qué comprar en cada escalón",
      sample: (matches, wr) => `${matches} partidas, ${wr}% ganadas`,
      entersAt: (minute) => `Se compra cerca del minuto ${minute}`,
      carried: (pct) => `${pct} de estas builds lo llevan`,
      upgradedFrom: "Se mejora de",
      carries: (pts: string) => `Carga esta build · +${pts} puntos de victoria`,
      keyItem: "Clave",
      ourPick: "Nuestra recomendación",
      beta: "Beta",
      recoLead: (n: string) =>
        `Partiendo de la build más jugada, nuestras métricas sugieren ${n} ` +
        `${n === "1" ? "cambio" : "cambios"}. El resto queda igual.`,
      recoNone:
        "La build más jugada ya es la mejor que podemos medir — no cambiaríamos nada.",
      recoWhy: (pts: string, games: string) =>
        `+${pts} puntos de victoria · ${games} partidas lo llevan junto al resto`,
      vsHero: (delta: string, hero: string) => ` · ${delta} contra el ${hero}% del héroe`,
      edgeScore: (pts: string) => ` · sus objetos aportan ${pts} puntos de victoria`,
      edgeScoreWhy:
        "Cada compra medida contra jugadores que estaban en el mismo minuto con las mismas almas y " +
        "las gastaron en otra cosa, pesada por cuántos llevan cada objeto. A diferencia del winrate " +
        "de la build, no favorece a las caras sólo porque las completa el que ya va ganando.",
      blended: "Mezclada",
      blendedWhy: (pct: string) =>
        `Sólo el ${pct}% de lo que hace esta gente pertenece a esta build — el resto está a mitad de camino de otra`,
      crossesPatch:
        "El parche vigente todavía no junta partidas suficientes, así que estas " +
        "builds incluyen también partidas anteriores — al revés que la tier list de arriba.",
      counters: "Situacionales — dependen de quién enfrentes",
      against: (foes) => `contra ${foes}`,
      foot: (band, from, to) =>
        `${band}, del ${from} al ${to}. Cada objeto medido contra jugadores que llegaron al mismo minuto con las mismas almas y las gastaron en otra cosa.`,
    },
    itemsPage: {
      timing: {
        title: "Winrate según el minuto de compra",
        lead: "El winrate cuando se compra en cada tramo. El color y la última cifra lo comparan con los otros objetos del mismo precio comprados en ese mismo tramo.",
        range: (a: number, b: number) => `${a}–${b} min`,
        after: (a: number) => `${a}+ min`,
        buys: (n: string) => `${n} compras`,
        note: "Comprar cualquier cosa temprano gana más, porque el que compra temprano ya va adelante. Por eso cada tramo se lee contra su propio precio.",
      },
      title: "Tier list",
      titleBreak: " de objetos de Deadlock",
      lead:
        "Cada objeto medido contra lo que rinde su propio precio, no contra toda la tienda. " +
        "Uno de 6400 gana más que uno de 800 porque sólo se compra en una partida que ya venía " +
        "larga — así que el número de aquí es cuánto le saca cada objeto a los que cuestan lo mismo. " +
        "Y cada compra se cuenta contra lo que gana su héroe: un objeto que sólo compran héroes " +
        "fuertes no se lleva gratis su porcentaje.",
      costGroup: (cost, n) => `${cost} almas, ${n} objetos`,
      itemCount: (n: number) => `${n} ${n === 1 ? "objeto" : "objetos"}`,
      baseline: (pct) => `cualquiera de este precio gana ${pct}`,
      slots: { weapon: "Arma", vitality: "Vitalidad", spirit: "Espíritu" },
      allSlots: "Todos",
      views: { shop: "Tienda", tiers: "Por letra", list: "Lista", patch: "Cambios del parche", timing: "Temprano o tarde", value: "Infravalorados", label: "Vista" },
      value: {
        lead: "Elige un héroe: a la izquierda, lo que casi nadie le compra y aun así gana; a la derecha, lo que le compran casi todos y gana menos de lo que rinde su precio.",
        pickHero: "Héroe",
        error: "No se pudieron cargar los objetos de este héroe. Prueba de nuevo en un minuto.",
        sample: (hero: string, n: string, days: number) => `${hero} · ${n} partidas en esta banda de rango, últimos ${days} días`,
        under: "Infravalorados",
        underLead: (p: string) => `Se compran en menos del ${p} de las partidas y ganan más que cualquier otro del mismo precio.`,
        over: "Sobrevalorados",
        overLead: (p: string) => `Se compran en el ${p} de las partidas o más y ganan menos que cualquier otro del mismo precio.`,
        buyRate: (p: string) => `lo compra el ${p}`,
        none: "Con este héroe en esta banda no se destaca ninguno.",
        method: "Puntos = el winrate del objeto menos el de todos los objetos del mismo precio en este héroe. Quedan afuera los que tienen menos de 150 compras.",
      },
      patchView: {
        lead: (patch: string, days: number) =>
          `El winrate de cada objeto los ${days} días antes y después de ${patch}, en salas Fantasma+. Las notas dicen qué cambió; esto dice qué pasó en las partidas.`,
        open: (days: number) => `Todavía midiendo: no pasaron los ${days} días después del parche.`,
        up: "Ganadores",
        down: "Perdedores",
        games: (n: string) => `${n} partidas después`,
        pts: "pts",
        none: "Todavía no hay un parche medido.",
      },
      timingView: {
        lead:
          "Cuándo rinde cada objeto. Cada uno se compara con los de su precio comprados en el mismo minuto: temprano es antes del minuto 20, tarde es del 25 en adelante. Las cifras se leen temprano → tarde, en puntos de victoria contra su precio.",
        groups: {
          early: { title: "Fuerte temprano, se apaga tarde", lead: "Mejor que su precio antes del minuto 20, peor después del 25. Cómpralo a tiempo o salteálo." },
          late: { title: "Mejora con la partida", lead: "Peor que su precio temprano, mejor después del minuto 25. Para partidas largas." },
          always: { title: "Bueno siempre", lead: "Mejor que su precio temprano y tarde." },
          never: { title: "Flojo siempre", lead: "Peor que su precio en todo momento de la partida. Los objetos de respuesta también caen aquí: se compran cuando el rival ya va ganando." },
        },
        tip: (name: string, early: string, late: string) => `${name}: ${early} temprano, ${late} tarde (puntos de victoria contra su precio)`,
        none: "Todavía no hay suficientes compras en esta banda.",
      },
      tiers: {
        count: (n: number) => `${n} ${n === 1 ? "objeto" : "objetos"}`,
        lead: "Todos los objetos por letra y familia, el mejor primero. Pasa el mouse para ver la ficha; tócalo para ver sus números.",
      },
      shopNote: "Cada tarjeta lleva su tier y su ventaja contra lo que se habría comprado con las mismas almas. Pasa el mouse para ver la ficha; tócala para ver sus números.",
      types: {
        bullet_damage: "Daño de arma",
        tech_damage: "Daño de espíritu",
        melee_damage: "Daño cuerpo a cuerpo",
        health: "Vida",
        healing: "Curación",
      },
      stats: { delta: "Ventaja", winRate: "Victorias", pickRate: "Uso" },
      deltaWhy: (points, base) =>
        `Gana ${points} puntos más que el objeto promedio de este precio (${base}), contando ` +
        "cada compra contra lo que gana su héroe. Se mide contra su propio precio porque comprar " +
        "algo caro ya significa que la partida se hizo larga.",
      detail: {
        toggle: (name) => `${name} — qué hace`,
        loading: "Cargando…",
        none: "El juego no publica descripción para este objeto.",
        kinds: { active: "Activo", passive: "Pasivo" },
        upgradesTo: "Mejora para",
        upgradesFrom: "Mejora de",
        souls: "almas",
        popular: (phase, pct) =>
          `Adquirido durante la fase ${{ early: "inicial", mid: "media", late: "avanzada" }[phase]} en el ${pct} % de las partidas.`,
      },
      loading: "Cargando los objetos de este rango…",
      charts: {
        aside: "Cómo está la tienda ahora",
        tip: (edge, use) => `${edge} de ventaja · comprado en el ${use} de las partidas`,
        scatter: {
          title: "Lo que rinde contra lo que se compra",
          note:
            "Todos los objetos de este rango. A la izquierda los que casi nadie compra, a la " +
            "derecha los que compra todo el mundo; arriba de la línea le ganan a su precio, " +
            "abajo te cuestan la partida.",
          quadrants: {
            sleeper: "Arriba a la izquierda: rinde y casi nadie lo compra",
            trap: "Abajo a la derecha: lo compra todo el mundo y resta",
          },
          xAxis: "cuánto se compra",
          xLow: "Casi nadie",
          xHigh: "Todos",
          alt: (sleepers, traps, band) =>
            `Uso contra ventaja en ${band}: ${sleepers} objetos le ganan a su precio y se ` +
            `compran menos que el promedio, y ${traps} se compran más que el promedio y pierden terreno.`,
        },
        callouts: {
          sleeper: {
            title: "Vale más de lo que se usa",
            note: "Le gana a su precio y lo compra menos de la mitad de los jugadores.",
          },
          trap: {
            title: "Se compra más de lo que rinde",
            note: "Lo compra más de la mitad y aun así pierde contra su precio.",
          },
        },
        heatmap: {
          title: "Dónde está el valor",
          note:
            "Ventaja promedio de cada estante de la tienda. Verificado contra las cuatro bandas " +
            "de rango: las celdas de color fuerte mantienen el signo, las pálidas son las que no.",
          priceHeader: "Precio",
          tip: (cost, slot, edge, n) =>
            `${slot} de ${cost} almas: ${edge} en promedio sobre ${n} objetos`,
        },
        legend: { worse: "Debajo de su precio", par: "En su precio", better: "Arriba de su precio" },
      },
      footnote:
        "Los cuatro sitios de estadísticas de Deadlock ordenan los objetos por victorias, que " +
        "es ordenarlos por precio. Estos números son nuestros: cada objeto se acerca a lo que " +
        "rinde su precio según qué tan poca evidencia lo respalda, y cada base se publica en " +
        "el archivo de datos.",
    },
    ranks: { label: "Rango", filter: "Filtrar por rango", above: (rank: string) => `${rank}+` },
    playerLadder: {
      title: "Ranking",
      titleBreak: " de Deadlock",
      lead:
        "Los mejores jugadores clasificatorios del mundo, y quién encabeza cada héroe. Cada fila " +
        "dice sobre cuántas partidas está medida — un 100% en treinta partidas es una cuenta nueva, no un rey.",
      hero: "Héroe",
      allHeroes: "Todos los héroes",
      metric: "Ordenar por",
      metrics: { winrate: "Victorias", wins: "Ganadas", avg_net_worth_per_match: "Almas por partida" },
      cols: { rank: "#", badge: "Rango", player: "Jugador", matches: "G / jugadas", winRate: "Puntaje" },
      ratingTitle: (wr: string) => `Victorias crudas: ${wr}%. El puntaje es el porcentaje del que se puede estar seguro con las partidas que lo respaldan.`,
      howRanked:
        "Ordenados por el rango del juego. Entre los que comparten rango decide cuánto se sostiene " +
        "su porcentaje sobre las partidas que lo respaldan, para que una racha buena no le gane a " +
        "una temporada entera.",
      floor: (n: string) => `Jugadores con ${n}+ partidas clasificatorias`,
      season: (id: number, final: boolean) => (final ? `Temporada ${id}, tabla final` : `Temporada ${id}`),
      thin: "Todavía no hay suficientes partidas clasificatorias para ordenar a nadie. El modo recién abrió esta temporada.",
      loading: "Cargando la escalera…",
      failed: "deadlock-api no responde, así que no hay nada que ordenar ahora.",
      worldTitle: "En el mundo",
      byHero: "Por héroe",
      oneTricks: {
        title: "El mejor con cada héroe",
        lead: "El mejor puesto de la escalera de cada héroe con 20+ partidas de ese héroe en los últimos 30 días.",
        stats: (n: string, wr: string) => `${n} partidas · ${wr}`,
      },
      rankedOnly: "Sólo partidas clasificatorias, desde que el modo abrió el 30 de julio de 2026.",
      noPodium: "Todavía nadie tiene suficientes partidas clasificatorias con este héroe.",
      wins: (n: string) => `${n} ganadas`,
      of: (n: string) => `de ${n}`,
    },
    bands: DL_BAND_NAMES.es,
    allRanks: "Todos los rangos",
    note: "Cada banda se mide con sus propias partidas, no con las de los rangos de arriba.",
    fallback: (shown: string) =>
      `Fantasma+ todavía no tiene partidas clasificatorias suficientes en esta ventana. ` +
      `Se muestra ${shown} hasta que junte muestra; el cambio ocurre solo.`,
    emptyBand: "Todavía no hay partidas clasificatorias en este rango — se reiniciaron todos el 30 de julio.",
    loading: "Cargando los héroes de este rango…",
    stats: { winRate: "Victorias", pickRate: "Uso" },
    difficulty: { hard: "Difícil", easy: "Fácil" },
    momentum: { up: "Subiendo", down: "Bajando" },
    why: {
      skillGap: (points) =>
        `Gana ${points} puntos más en Fantasma+ que en Centinela y abajo. Un héroe que sube ` +
        "allí arriba tiene algo que aprender; uno que baja funciona hasta que el rival sabe.",
      trend: (points) => `Sus victorias se movieron ${points} puntos contra los 15 días anteriores.`,
    },
    thin: "Pocas partidas",
    thinWhy: "Muy pocas partidas en este rango para que el porcentaje sea estable.",
    sample: (matches, from, to) => `${matches} partidas · ${from} a ${to}`,
    patch: {
      since: (title) => `Medido desde ${title}`,
      blend: (title, share) =>
        `Últimos 15 días — las partidas de ${title} ya pesan el ${share}% de la lista, y las anteriores pierden peso a medida que junta muestra`,
      includes: (title) =>
        `Últimos 15 días, ${title} incluido — corta en el parche cuando junte partidas suficientes`,
      live: (until) =>
        until
          ? `el archivo de partidas está detenido desde el ${until}, así que las partidas del parche vienen de la API en vivo`
          : "el archivo de partidas no responde, así que las partidas del parche vienen de la API en vivo",
      history: "Historial de parches",
      nameNote:
        "Valve nombra cada parche por la fecha de la build, que no es el día en que salió, así " +
        "que la lista va ordenada por cuándo lo recibieron los jugadores.",
      read: "Ver las notas",
      current: "Vigente",
    },
    footnote:
      "Deadlock es un juego de Valve y Vestigo no está afiliado con Valve. Los datos de " +
      "partidas salen del snapshot público de deadlock-api.com; todos los números de esta " +
      "página son nuestros.",
  },

};

export const DEADLOCK_COPY: Record<Lang, typeof EN> = { en: EN, es: ES };

/** La copia del sitio con la de este módulo adentro, un objeto por idioma. */
const WITH: Record<Lang, (typeof COPY)[Lang] & typeof EN> = {
  en: { ...COPY.en, ...EN },
  es: { ...COPY.es, ...ES },
};

export const copyFor = (lang: Lang) => WITH[lang];
export const useCopy = () => WITH[useLang().lang];
