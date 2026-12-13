import type { Lang } from "./i18n";

/**
 * Los textos de "Mejores de la semana" (2026-12-13): la página de Héroes y el
 * recuadro del informe de partida.
 */
const en = {
  title: "Best of the week",
  accent: "in Deadlock ranked",
  heroTitle: (h: string) => `Best ${h} games of the week`,
  lead: (n: string) =>
    `The highest match grades of the last 7 days, out of ${n} ranked performances. The grade (A+ to D) is the same one the match report gives: your share of your team's souls, damage and deaths, against what's normal for your hero in games that long.`,
  note: "Updated several times a day. Games shorter than 10 minutes don't count.",
  updated: (d: string) => `Updated ${d}`,
  bandLabel: "Rank",
  world: "All heroes",
  pickHero: "Hero",
  won: "Won",
  lost: "Lost",
  minutes: (m: number) => `${m} min`,
  match: "See the match",
  kda: (k: number, d: number, a: number) => `${k} / ${d} / ${a}`,
  kdaTitle: "Kills / deaths / assists",
  headers: { rank: "#", player: "Player", grade: "Grade", why: "Why", game: "Game" },
  why: {
    souls: (mine: string, typ: string) => `${mine} of the team's souls (normal: ${typ})`,
    damage: (mine: string, typ: string) => `${mine} of the team's hero damage (normal: ${typ})`,
    deaths: (mine: string, typ: string) => `${mine} of the team's deaths (normal: ${typ})`,
    noDeaths: "Didn't die once",
  },
  none: "No games for this hero this week yet.",
  bandOf: (band: string) => `Games in ${band}`,
  // El recuadro del informe de partida.
  boxTitle: "This game in the week",
  better: (pct: string, band: string) => `Better than ${pct} of this week's ranked performances in ${band}.`,
  inTop: (pos: number) => `#${pos} of the week in its rank. It's on the board.`,
  place: (pos: string, total: string) => `Roughly #${pos} of ${total} this week.`,
  seeBoard: "See the best of the week",
  oldMatch: "This game is older than a week, so it isn't counted on this week's board.",
  cardTitle: "Match grade",
  share: "Share the grade",
  shareText: (letter: string, hero: string) => `${letter} on ${hero} in Deadlock — vestigo.gg`,
  shared: "Shared",
  downloaded: "Image saved",
};

const es: typeof en = {
  title: "Mejores de la semana",
  accent: "en las rankeadas de Deadlock",
  heroTitle: (h: string) => `Las mejores partidas de ${h} de la semana`,
  lead: (n: string) =>
    `Las notas más altas de los últimos 7 días, entre ${n} actuaciones en rankeadas. La nota (A+ a D) es la misma del informe de partida: qué parte de las almas, el daño y las muertes de tu equipo fue tuya, contra lo normal de tu héroe en partidas así de largas.`,
  note: "Se actualiza varias veces por día. Las partidas de menos de 10 minutos no cuentan.",
  updated: (d: string) => `Actualizado el ${d}`,
  bandLabel: "Rango",
  world: "Todos los héroes",
  pickHero: "Héroe",
  won: "Ganó",
  lost: "Perdió",
  minutes: (m: number) => `${m} min`,
  match: "Ver la partida",
  kda: (k: number, d: number, a: number) => `${k} / ${d} / ${a}`,
  kdaTitle: "Kills / muertes / asistencias",
  headers: { rank: "#", player: "Jugador", grade: "Nota", why: "Por qué", game: "Partida" },
  why: {
    souls: (mine: string, typ: string) => `${mine} de las almas del equipo (lo normal: ${typ})`,
    damage: (mine: string, typ: string) => `${mine} del daño a héroes del equipo (lo normal: ${typ})`,
    deaths: (mine: string, typ: string) => `${mine} de las muertes del equipo (lo normal: ${typ})`,
    noDeaths: "No murió ni una vez",
  },
  none: "Todavía no hay partidas de este héroe esta semana.",
  bandOf: (band: string) => `Partidas en ${band}`,
  boxTitle: "Esta partida en la semana",
  better: (pct: string, band: string) => `Mejor que el ${pct} de las actuaciones de la semana en rankeadas de ${band}.`,
  inTop: (pos: number) => `Puesto ${pos} de la semana en su rango: está en el ranking.`,
  place: (pos: string, total: string) => `Puesto aproximado: ${pos} de ${total} en la semana.`,
  seeBoard: "Ver las mejores de la semana",
  oldMatch: "Esta partida tiene más de una semana, así que no cuenta para el ranking de esta semana.",
  cardTitle: "Nota de la partida",
  share: "Compartir la nota",
  shareText: (letter: string, hero: string) => `${letter} con ${hero} en Deadlock — vestigo.gg`,
  shared: "Compartida",
  downloaded: "Imagen guardada",
};

export const WEEK_COPY: Record<Lang, typeof en> = { en, es };
