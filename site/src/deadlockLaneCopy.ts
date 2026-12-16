import type { Lang } from "./i18n";

/** Los textos de los cruces de línea (2026-12-13): `/deadlock/heroes/lane[/<x>[-vs-<y>]]`. */
const en = {
  indexTitle: "Lane matchups",
  indexAccent: "hero vs hero",
  indexLead:
    "How every Deadlock hero does against every lane opponent: the soul lead at minute 15, lane kills and deaths, and who wins the game. Pick a hero.",
  heroTitle: (x: string) => `${x} lane matchups`,
  heroLead: (x: string) =>
    `Every lane opponent ${x} has faced in ranked, from the hardest to the easiest. The souls column is ${x}'s lane (the duo) against the enemy lane at minute 15.`,
  vsTitle: (x: string, y: string) => `${x} vs ${y}`,
  vsAccent: "in lane",
  vsLead: (x: string, y: string) =>
    `What happens when ${x} and ${y} start in the same lane, on opposite sides. Lane numbers are the two duos at minute 15 (each hero plus their lane partner); the win rate is the whole game.`,
  window: (from: string, to: string) => `Ranked, ${from} – ${to}`,
  pickHero: "Hero",
  pickHint: "Pick a hero to see every lane opponent, from the hardest to the easiest.",
  pickRival: (x: string) => `Pick an opponent to see how ${x} does against them.`,
  allHeroes: "All heroes",
  verdict: {
    wins: (x: string, y: string) => `${x} wins the lane against ${y}`,
    loses: (x: string, y: string) => `${x} loses the lane against ${y}`,
    even: (x: string, y: string) => `${x} and ${y} are an even lane`,
    souls: (n: string) => `${n} souls at minute 15 for the lane`,
    game: (pct: string, n: string) => `and wins ${pct} of those games (${n} games).`,
    gameBut: (pct: string, n: string) => `but goes on to win ${pct} of those games (${n} games): the lane isn't the whole story.`,
  },
  stats: {
    games: "Games",
    winRate: (x: string) => `${x} win rate`,
    souls: "Lane souls at 15 min",
    kills: "Lane kills at 15 min",
    deaths: "Lane deaths at 15 min",
    soulsTip: "The souls of the two duos at minute 15: yours minus the enemy's. Plus is a lead.",
  },
  partnersTitle: (x: string, y: string) => `Who to lane with as ${x} against ${y}`,
  partnersWorst: (x: string, y: string) => `Lane partners that struggle as ${x} against ${y}`,
  enemyPartners: (y: string, x: string) => `${y}'s best partners against ${x}`,
  partnerRow: (pct: string, n: string) => `${pct} won · ${n} games`,
  partnersNone: "Not enough games with any partner yet.",
  otherTitle: (x: string) => `${x} against every lane opponent`,
  colOpponent: "Opponent",
  colWin: "Win rate",
  colSouls: "Souls at 15 min",
  colGames: "Games",
  hardest: "Hardest first",
  noData: "Not enough games for this matchup in this rank. Try all ranks.",
  seeHero: (h: string) => `${h} guide and counters`,
  flip: (y: string, x: string) => `See it from ${y}'s side`,
  souls: (n: string) => `${n} souls`,
};

const es: typeof en = {
  indexTitle: "Cruces de línea",
  indexAccent: "héroe contra héroe",
  indexLead:
    "Cómo le va a cada héroe de Deadlock contra cada rival de línea: la ventaja de almas al minuto 15, las kills y muertes de la línea y quién gana la partida. Elige un héroe.",
  heroTitle: (x: string) => `Cruces de línea de ${x}`,
  heroLead: (x: string) =>
    `Todos los rivales de línea que enfrentó ${x} en rankeadas, del más difícil al más fácil. La columna de almas es la línea de ${x} (el dúo) contra la línea rival al minuto 15.`,
  vsTitle: (x: string, y: string) => `${x} vs ${y}`,
  vsAccent: "en línea",
  vsLead: (x: string, y: string) =>
    `Qué pasa cuando ${x} y ${y} arrancan en la misma línea, cada uno de un lado. Los números de la línea son de los dos dúos al minuto 15 (cada héroe con su compañero); el % de victoria es de la partida entera.`,
  window: (from: string, to: string) => `Rankeadas, del ${from} al ${to}`,
  pickHero: "Héroe",
  pickHint: "Elige un héroe para ver todos sus rivales de línea, del más difícil al más fácil.",
  pickRival: (x: string) => `Elige un rival para ver cómo le va a ${x} contra él.`,
  allHeroes: "Todos los héroes",
  verdict: {
    wins: (x: string, y: string) => `${x} gana la línea contra ${y}`,
    loses: (x: string, y: string) => `${x} pierde la línea contra ${y}`,
    even: (x: string, y: string) => `${x} y ${y} empatan la línea`,
    souls: (n: string) => `${n} almas al minuto 15 para la línea`,
    game: (pct: string, n: string) => `y gana el ${pct} de esas partidas (${n} partidas).`,
    gameBut: (pct: string, n: string) => `pero termina ganando el ${pct} de esas partidas (${n} partidas): la línea no es todo.`,
  },
  stats: {
    games: "Partidas",
    winRate: (x: string) => `Victorias de ${x}`,
    souls: "Almas de la línea al min 15",
    kills: "Kills de la línea al min 15",
    deaths: "Muertes de la línea al min 15",
    soulsTip: "Las almas de los dos dúos al minuto 15: las tuyas menos las del rival. Positivo es ventaja.",
  },
  partnersTitle: (x: string, y: string) => `Con quién ir a la línea con ${x} contra ${y}`,
  partnersWorst: (x: string, y: string) => `Compañeros a los que les cuesta con ${x} contra ${y}`,
  enemyPartners: (y: string, x: string) => `Los mejores compañeros de ${y} contra ${x}`,
  partnerRow: (pct: string, n: string) => `ganó el ${pct} · ${n} partidas`,
  partnersNone: "Todavía no hay partidas suficientes con ningún compañero.",
  otherTitle: (x: string) => `${x} contra cada rival de línea`,
  colOpponent: "Rival",
  colWin: "% de victoria",
  colSouls: "Almas al min 15",
  colGames: "Partidas",
  hardest: "Del más difícil al más fácil",
  noData: "No hay partidas suficientes de este cruce en este rango. Prueba con todos los rangos.",
  seeHero: (h: string) => `Guía y counters de ${h}`,
  flip: (y: string, x: string) => `Verlo del lado de ${y}`,
  souls: (n: string) => `${n} almas`,
};

export const LANE_COPY: Record<Lang, typeof en> = { en, es };
