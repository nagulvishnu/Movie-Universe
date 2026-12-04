"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Orbit } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/watch")) return null;
  return (
    <footer className="cinema-footer">
      <div className="page-shell">
        <div className="footer-main">
          <div><Link href="/" className="brand-lockup"><span className="brand-symbol"><Orbit size={23} strokeWidth={1.5} /></span><span>MOVIE<span className="brand-second">UNIVERSE</span></span></Link><p className="footer-tagline">One portal. Infinite stories.</p><p className="footer-description">A home for independent films<br />and the worlds within them.</p></div>
          <div className="footer-links"><div><p>Discover</p><Link href="/explore">Explore films <ArrowUpRight size={12} /></Link><Link href="/collections">Collections</Link><Link href="/genres">Browse genres</Link></div><div><p>Your universe</p><Link href="/continue">My list & history</Link><Link href="/about">About the project</Link><Link href="/movies">The full library</Link></div></div>
          <div className="footer-message"><span className="live-dot" /> Made for the curious.<p>Step out of the ordinary.<br />Stay for the story.</p></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} Movie Universe</span><span>Independent cinema. Open possibilities.</span><span>Illustrative key art · Real-time 3D films</span></div>
      </div>
    </footer>
  );
}
