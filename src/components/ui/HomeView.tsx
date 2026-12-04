"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Clapperboard, Film, Globe2, Play, Plus, Sparkles } from "lucide-react";
import { sortMovies, type Collection, type Movie } from "@/lib/movies";
import { displayTitle } from "@/lib/presentation";
import { sfx } from "@/lib/audio";
import { useIntroState, useReducedMotionPref } from "@/lib/storage";
import { useWorld } from "@/components/universe/UniverseProvider";
import Intro from "./Intro";
import WorldArt from "./WorldArt";
import WorldCard from "./WorldCard";
import ContinueWatching, { useWatched } from "./ContinueWatching";
import { CollectionTiles } from "./Collections";

function SectionTitle({ eyebrow, title, sub, href, action = "View all films" }: { eyebrow: string; title: string; sub?: string; href?: string; action?: string }) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        {sub && <p className="section-description">{sub}</p>}
      </div>
      {href && <Link href={href} className="text-link">{action} <ArrowUpRight size={16} /></Link>}
    </div>
  );
}

function Hero({ movies }: { movies: Movie[] }) {
  const [index, setIndex] = useState(0);
  const movie = movies[index];
  const reduced = useReducedMotionPref();
  useWorld("portal", movie?.theme, movie?.artwork.poster);
  if (!movie) return (
    <section className="cinema-hero"><div className="hero-content page-shell"><p className="eyebrow">Movie Universe</p><h1>A world of stories<br />is on its way.</h1><Link href="/explore" className="btn-primary">Explore the library <ArrowRight size={16} /></Link></div></section>
  );
  const select = (next: number) => { setIndex((next + movies.length) % movies.length); sfx("click"); };

  return (
    <section className="cinema-hero" aria-labelledby="hero-title">
      <AnimatePresence mode="sync">
        <motion.div key={movie.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.8 }} className="hero-art">
          <WorldArt movie={movie} kind="backdrop" priority className="h-full w-full" />
        </motion.div>
      </AnimatePresence>
      <div className="hero-shade" />
      <div className="hero-content page-shell">
        <div className="hero-topline"><span className="live-dot" /> Independent films. Extraordinary worlds.</div>
        <AnimatePresence mode="wait">
          <motion.div key={movie.id} initial={{ opacity: 0, y: reduced ? 0 : 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.35 }} className="hero-copy">
            <p className="hero-feature-label"><span className="tiny-mark">MU</span> Featured presentation <span className="hero-label-line" /></p>
            <h1 id="hero-title">{displayTitle(movie)}</h1>
            <div className="hero-metadata"><span className="format-tag">3D FILM</span>{movie.genre.slice(0, 2).map((genre) => <span key={genre}>{genre}</span>)}</div>
            <p className="hero-synopsis">{movie.synopsis}</p>
            <div className="hero-actions">
              <Link href={movie.status === "ready" ? movie.watchUrl : `/movie/${movie.id}`} onClick={() => sfx("portal")} className="btn-primary"><Play size={15} fill="currentColor" /> {movie.status === "ready" ? "Watch film" : "Discover film"}</Link>
              <Link href={`/movie/${movie.id}`} className="btn-ghost"><Plus size={17} /> More details</Link>
            </div>
            <p className="hero-note"><Globe2 size={12} /> A new world, right in your browser. No downloads.</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="hero-bottom page-shell">
        <a href="#worlds" className="hero-scroll"><span className="scroll-icon"><ArrowDown size={15} /></span> Scroll to discover</a>
        <div className="hero-pagination" aria-label="Featured films">
          <span className="slide-number">{String(index + 1).padStart(2, "0")} <span>/ {String(movies.length).padStart(2, "0")}</span></span>
          <div className="slide-dots">{movies.map((item, i) => <button key={item.id} onClick={() => select(i)} aria-label={`Feature ${displayTitle(item)}`} aria-pressed={i === index} className={i === index ? "active" : ""}><span /></button>)}</div>
          <button className="circle-button" aria-label="Previous featured film" onClick={() => select(index - 1)}><ChevronLeft size={16} /></button>
          <button className="circle-button" aria-label="Next featured film" onClick={() => select(index + 1)}><ChevronRight size={16} /></button>
        </div>
      </div>
      <span className="hero-side-note" aria-hidden>ONE PORTAL. INFINITE STORIES.</span>
    </section>
  );
}

function ContinueSection({ movies }: { movies: Movie[] }) {
  const watched = useWatched(movies.filter((m) => m.status === "ready"));
  if (!watched.length) return null;
  return <section className="page-shell cinema-section"><SectionTitle eyebrow="Your seat is waiting" title="Pick up the story." href="/continue" action="Your watch history" /><ContinueWatching movies={movies} /></section>;
}

export default function HomeView({ movies, collections }: { movies: Movie[]; collections: Collection[] }) {
  const intro = useIntroState();
  const [filter, setFilter] = useState("all");
  const ordered = useMemo(() => sortMovies(movies, "featured"), [movies]);
  const visible = filter === "all" ? ordered : ordered.filter((m) => m.genre.some((g) => g.toLowerCase().includes(filter)));
  const live = movies.filter((m) => m.status === "ready").length;
  const categories = [{ id: "all", label: "All films" }, { id: "thriller", label: "Thriller" }, { id: "drama", label: "Drama" }, { id: "horror", label: "Horror" }, { id: "mythology", label: "Mythology" }].filter((c) => c.id === "all" || movies.some((m) => m.genre.some((g) => g.toLowerCase().includes(c.id))));
  const moodCollections = ["thriller", "horror", "romance", "mythology"].map((slug) => collections.find((c) => c.slug === slug)).filter((c): c is Collection => !!c);

  return (
    <>
      <Intro />
      <div className="intro-gated cinema-home" data-hidden={intro !== "done"}>
        <Hero movies={ordered} />
        <div className="cinema-manifesto page-shell">
          <span className="manifesto-icon"><Clapperboard size={23} strokeWidth={1.4} /></span>
          <p>Not just watched. <span>Experienced.</span></p>
          <span className="manifesto-description">Independent stories. Real-time worlds.<br />A different kind of movie night.</span>
          <span className="manifesto-count"><span className="live-dot" /> {live} films to discover</span>
        </div>

        <ContinueSection movies={movies} />

        <section id="worlds" className="page-shell cinema-section scroll-mt-28">
          <SectionTitle eyebrow="The collection" title="Find your next escape." sub="Different worlds. A thousand ways to feel something." href="/explore" />
          <div className="collection-toolbar">
            <div className="filter-tabs" role="group" aria-label="Filter featured films">{categories.map((category) => <button key={category.id} onClick={() => setFilter(category.id)} aria-pressed={filter === category.id} className={filter === category.id ? "active" : ""}>{category.label}</button>)}</div>
            <span className="collection-total">{String(visible.length).padStart(2, "0")} films <span className="hidden sm:inline">in the collection</span></span>
          </div>
          <div className="film-grid" data-testid="home-film-grid">{visible.map((movie, i) => <WorldCard key={movie.id} movie={movie} index={i} />)}</div>
        </section>

        <section id="collections" className="mood-section">
          <div className="page-shell cinema-section">
            <SectionTitle eyebrow="Follow the feeling" title="What are you in the mood for?" href="/collections" action="Explore collections" />
            <CollectionTiles collections={moodCollections.length ? moodCollections : collections} />
          </div>
        </section>

        <section className="page-shell cinema-section">
          <div className="universe-invitation">
            <div className="invitation-orbit" aria-hidden><span /><span /><span /><Sparkles size={34} strokeWidth={1} /></div>
            <div className="invitation-copy"><p className="eyebrow">This is Movie Universe</p><h2>Small screen.<br /><span>Infinite possibility.</span></h2><p>These aren’t ordinary videos. Every film is a living, breathing 3D world, built by independent creators and brought to life in your browser.</p><Link href="/about" className="text-link">Meet your new universe <ArrowUpRight size={16} /></Link></div>
            <div className="invitation-features"><div><Film size={20} /><span><strong>Independent by nature</strong><small>Original stories, a little off the beaten path.</small></span></div><div><Globe2 size={20} /><span><strong>Made for your browser</strong><small>No apps. Just press play and step inside.</small></span></div><div><Sparkles size={20} /><span><strong>More than a moving picture</strong><small>Real-time 3D. An entirely different perspective.</small></span></div></div>
          </div>
        </section>
      </div>
    </>
  );
}
