"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";
import { formatRuntime, STATUS_LABEL, type Movie } from "@/lib/movies";
import { displayTitle } from "@/lib/presentation";
import { sfx } from "@/lib/audio";
import { useHistory, useReducedMotionPref } from "@/lib/storage";
import WorldArt from "./WorldArt";
import BookmarkButton from "./BookmarkButton";

/** A restrained, poster-first film card. The primary action is available on touch and keyboard too. */
export default function WorldCard({ movie, index = 0, size = "md" }: { movie: Movie; index?: number; size?: "md" | "lg" }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPref();
  const history = useHistory();
  const pointer = useMotionValue(0);
  const spring = useSpring(pointer, { stiffness: 180, damping: 25 });
  const rotation = useTransform(spring, [-0.5, 0.5], [-3, 3]);
  const playable = movie.status === "ready";
  const runtime = formatRuntime(movie.runtime);
  const saved = history[movie.id];
  const progress = playable && movie.progress && saved?.position !== undefined && saved?.duration ? Math.round(saved.position / saved.duration * 100) : null;

  return (
    <motion.article initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: (index % 5) * 0.04 }} className={`film-card ${size === "lg" ? "film-card-large" : ""}`}>
      <motion.div ref={ref} className="film-poster" style={{ rotateY: reduced ? 0 : rotation }} onPointerMove={(e) => {
        if (reduced || e.pointerType === "touch") return;
        const bounds = ref.current?.getBoundingClientRect();
        if (bounds) pointer.set((e.clientX - bounds.left) / bounds.width - 0.5);
      }} onPointerLeave={() => pointer.set(0)} onPointerEnter={() => sfx("hover")}>
        <WorldArt movie={movie} className="film-poster-art" />
        <div className="film-poster-shade" />
        <Link href={`/movie/${movie.id}`} aria-label={`${movie.title}: view details`} className="film-poster-link" />
        <span className="film-edition">MU <span>ORIGINAL</span></span>
        <div className="film-save"><BookmarkButton id={movie.id} /></div>
        <div className="film-poster-title" aria-hidden><span>{movie.genre[0]}</span><strong>{displayTitle(movie)}</strong></div>
        <Link href={playable ? movie.watchUrl : `/movie/${movie.id}`} className="poster-watch" aria-label={`${playable ? "Watch" : "Details for"} ${movie.title}`} onClick={() => sfx("portal")}>
          {playable ? <Play size={14} fill="currentColor" /> : <ArrowUpRight size={16} />}<span>{playable ? "Watch film" : "View details"}</span>
        </Link>
        {progress !== null && <div className="poster-progress" role="progressbar" aria-label={`${displayTitle(movie)} progress`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></div>}
      </motion.div>
      <div className="film-card-info">
        <div className="film-card-heading"><h3><Link href={`/movie/${movie.id}`}>{displayTitle(movie)}</Link></h3><ArrowUpRight size={15} aria-hidden /></div>
        <p>{movie.genre.slice(0, 2).join(" · ")}<span className="film-format">{runtime ?? "3D film"}</span></p>
        {!playable && <span className="film-status">{STATUS_LABEL[movie.status]}</span>}
      </div>
    </motion.article>
  );
}
