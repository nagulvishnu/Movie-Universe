"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Clapperboard, Compass, Drama, Heart, Landmark, Search, Skull, Sparkles, Swords, Tag, Zap, type LucideIcon } from "lucide-react";
import type { Collection } from "@/lib/movies";
import { sfx } from "@/lib/audio";
import WorldCard from "./WorldCard";
import WorldArt from "./WorldArt";

const ICONS: Record<Collection["icon"], LucideIcon> = { Swords, Compass, Skull, Search, Zap, Heart, Drama, Landmark, Sparkles, Clapperboard, Tag };

/** Compact portal tiles — one per collection that actually has movies. */
export function CollectionTiles({ collections }: { collections: Collection[] }) {
  return (
    <ul className="mood-grid">
      {collections.map((c, i) => {
        const Icon = ICONS[c.icon];
        return (
          <motion.li key={c.slug} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: (i % 5) * 0.06 }}>
            <Link
              href={`/explore?genre=${c.slug}`}
              onPointerEnter={() => sfx("hover")}
              onClick={() => sfx("click")}
              className="mood-card group"
              style={{ background: `radial-gradient(circle at 80% 10%, ${c.from}aa, transparent 55%), linear-gradient(160deg, ${c.to}, #02030a)` }}
            >
              {c.movies[0] && <WorldArt movie={c.movies[0]} kind="backdrop" className="mood-art" />}
              <div className="mood-shade" />
              <Icon size={23} strokeWidth={1.2} className="mood-icon" />
              <ArrowUpRight size={19} className="mood-arrow" />
              <div className="mood-copy">
                <p>{c.label}</p>
                <span>{c.movies.length} {c.movies.length === 1 ? "film" : "films"} to get lost in</span>
              </div>
            </Link>
          </motion.li>
        );
      })}
    </ul>
  );
}

/** Full-width, visually distinct collection bands. */
export function CollectionBands({ collections }: { collections: Collection[] }) {
  return (
    <div className="space-y-20">
      {collections.map((c) => {
        const Icon = ICONS[c.icon];
        return (
          <section key={c.slug} id={c.slug} className="relative scroll-mt-28">
            <div className="pointer-events-none absolute -inset-x-6 -top-8 bottom-0 -z-10 rounded-[3rem] opacity-40 blur-2xl" style={{ background: `radial-gradient(ellipse at 15% 0%, ${c.from}66, transparent 60%)` }} />
            <div className="mb-8 flex items-end justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15" style={{ background: `linear-gradient(135deg, ${c.from}55, ${c.to})` }}>
                  <Icon size={26} style={{ color: c.from }} />
                </span>
                <div>
                  <h2 className="display text-2xl font-extrabold md:text-3xl">{c.label}</h2>
                  <p className="text-sm text-white/55">{c.blurb}</p>
                </div>
              </div>
              <Link href={`/explore?genre=${c.slug}`} className="chip">
                Filter in Explore
              </Link>
            </div>
            <div className="grid gap-10 sm:grid-cols-2 xl:grid-cols-4">
              {c.movies.map((m, i) => (
                <WorldCard key={m.id} movie={m} index={i} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
