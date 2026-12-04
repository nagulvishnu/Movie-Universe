import type { Movie } from "./movies";

// Illustrative key art for the portal, not a captured frame from the real-time films.
// Explicit artwork supplied by a movie's manifest always takes precedence.
const KEY_ART: Record<string, { image: string; title: string }> = {
  "threejs-cinematic-film-development": { image: "/images/two-survivors.webp", title: "Two Survivors" },
  "3d-animated-movie-prompt": { image: "/images/last-goodbye.webp", title: "Before the Last Goodbye" },
  "egyptian-mythology-film-production": { image: "/images/egypt.webp", title: "The Gods of Ancient Egypt" },
  "skinwalker-horror-movie-development": { image: "/images/skinwalker.webp", title: "The Skinwalker" },
  "the-last-call-movie-development": { image: "/images/last-call.webp", title: "The Last Call" },
};

export const displayTitle = (movie: Pick<Movie, "id" | "title">) => KEY_ART[movie.id]?.title ?? movie.title;
export const keyArt = (id: string) => KEY_ART[id]?.image;
