import type { Metadata } from "next";
import { CollectionBands } from "@/components/ui/Collections";
import { buildCollections } from "@/lib/movies";
import { getMovies } from "@/lib/registry";

export const metadata: Metadata = { title: "Collections" };

export default function CollectionsPage() {
  const collections = buildCollections(getMovies());
  return (
    <div className="page-shell catalog-page">
      <p className="eyebrow">Collections</p>
      <h1 className="catalog-title">Worlds by genre</h1>
      <p className="mt-3 max-w-xl text-sm text-white/55">Find your kind of story. Handpicked worlds, connected by a feeling.</p>
      <nav aria-label="Jump to collection" className="mt-8 flex flex-wrap gap-2">
        {collections.map((c) => (
          <a key={c.slug} href={`#${c.slug}`} className="chip">
            {c.label}
          </a>
        ))}
      </nav>
      <div className="mt-16">
        {collections.length ? <CollectionBands collections={collections} /> : <p className="glass rounded-3xl p-10 text-center text-white/60">No collections yet — add a movie to movies/.</p>}
      </div>
    </div>
  );
}
