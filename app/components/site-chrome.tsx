"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { instagramUrl } from "../data/site-content";

function InstagramGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About & Services", href: "/about" },
  { label: "Our work", href: "/#work" },
  { label: "Contact", href: "/#contact" },
];

export function SiteNav() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="nav-shell">
          <Link href="/" className="brand-lockup" aria-label="Sprout home" onClick={() => setMenuOpen(false)}>
            <span className="brand-word">SPROUT<span className="brand-period">.</span></span>
            <span className="brand-caption">ADVERTISING &amp; PROMOTIONS</span>
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            {navLinks.map((link) => (
              <Link className="nav-link" href={link.href} key={link.label}>
                {link.label}
              </Link>
            ))}
          </nav>

          <a className="nav-cta" href={instagramUrl} target="_blank" rel="noreferrer">
            Let&apos;s talk <ArrowUpRight size={16} strokeWidth={2.2} />
          </a>

          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            {navLinks.map((link, index) => (
              <motion.div
                key={link.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.045 }}
              >
                <Link href={link.href} onClick={() => setMenuOpen(false)}>
                  <span>0{index + 1}</span>{link.label}<ArrowUpRight size={19} />
                </Link>
              </motion.div>
            ))}
            <a className="mobile-social" href={instagramUrl} target="_blank" rel="noreferrer">
              <InstagramGlyph size={17} /> Follow Sprout on Instagram
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <Link href="/" className="brand-lockup brand-lockup--footer" aria-label="Sprout home">
          <span className="brand-word">SPROUT<span className="brand-period">.</span></span>
          <span className="brand-caption">ADVERTISING &amp; PROMOTIONS</span>
        </Link>
        <p>Big ideas deserve<br />to be seen.</p>
        <a className="footer-social" href={instagramUrl} target="_blank" rel="noreferrer" aria-label="Sprout on Instagram">
          <InstagramGlyph size={20} />
        </a>
      </div>
      <div className="footer-bottom">
        <span>&copy; 2026 Sprout. All rights reserved.</span>
        <span>Lagos, Nigeria</span>
        <Link href="/about">About Sprout <ArrowUpRight size={14} /></Link>
      </div>
    </footer>
  );
}

