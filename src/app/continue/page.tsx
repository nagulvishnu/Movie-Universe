import type { Metadata } from "next";
import ContinueWatching from "@/components/ui/ContinueWatching";
import { getMovies } from "@/lib/registry";

export const metadata: Metadata = { title: "Continue Watching" };

export default function ContinuePage() {
  return (
    <div className="page-shell catalog-page">
      <p className="eyebrow">Your journey</p>
      <h1 className="catalog-title">Continue watching</h1>
      <p className="mt-3 max-w-xl text-sm text-white/55">
        Stored privately in this browser only. Progress bars appear only for movies that genuinely report playback progress.
      </p>
      <div className="mt-10">
        <ContinueWatching movies={getMovies()} full />
      </div>
    </div>
  );
}
