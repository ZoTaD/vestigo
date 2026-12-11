/**
 * Las preguntas con datos de Deadlock (2026-12-11), en el orden de la página.
 * Vive aparte del componente para que el sitemap y las rutas no carguen la
 * página entera.
 */
export const QUESTION_SLUGS = [
  "how-many-games-to-master-a-hero",
  "which-heroes-win-long-games",
  "which-heroes-are-better-at-high-rank",
  "how-games-change-by-rank",
] as const;
export type QuestionSlug = (typeof QUESTION_SLUGS)[number];
export const isQuestionSlug = (s: string | undefined): s is QuestionSlug =>
  !!s && (QUESTION_SLUGS as readonly string[]).includes(s);

/** Título y bajada de cada pregunta: van al índice, al <head> y al prerender. */
export const QUESTION_TEXT: Record<"en" | "es", Record<QuestionSlug, { title: string; short: string }>> = {
  en: {
    "how-many-games-to-master-a-hero": {
      title: "How many games does it take to learn a Deadlock hero?",
      short: "Win rate by how many games a player has on that hero, and the heroes that take longest to learn.",
    },
    "which-heroes-win-long-games": {
      title: "Which Deadlock heroes win long games?",
      short: "Win rate of every hero in games under 25 minutes and over 35: who scales and who wants it short.",
    },
    "which-heroes-are-better-at-high-rank": {
      title: "Which Deadlock heroes get better at high rank?",
      short: "Win rate of every hero in Sentinel and below against Phantom and above.",
    },
    "how-games-change-by-rank": {
      title: "How do Deadlock games change by rank?",
      short: "Game length, kills, deaths, souls, accuracy and damage in every rank.",
    },
  },
  es: {
    "how-many-games-to-master-a-hero": {
      title: "¿Cuántas partidas lleva aprender un héroe de Deadlock?",
      short: "El porcentaje de victorias según cuántas partidas tiene el jugador con ese héroe, y los héroes que más cuesta aprender.",
    },
    "which-heroes-win-long-games": {
      title: "¿Qué héroes de Deadlock ganan las partidas largas?",
      short: "El porcentaje de victorias de cada héroe en partidas de menos de 25 minutos y de más de 35: quién escala y quién la quiere corta.",
    },
    "which-heroes-are-better-at-high-rank": {
      title: "¿Qué héroes de Deadlock son mejores en rangos altos?",
      short: "El porcentaje de victorias de cada héroe en Centinela para abajo contra Fantasma para arriba.",
    },
    "how-games-change-by-rank": {
      title: "¿Cómo cambian las partidas de Deadlock según el rango?",
      short: "Duración, bajas, muertes, almas, puntería y daño en cada rango.",
    },
  },
};
