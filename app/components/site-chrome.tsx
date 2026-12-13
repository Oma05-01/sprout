
"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import type { PublicSiteContent } from "../../lib/public-content";

type PublicChromeProps = Pick<
  PublicSiteContent,
  "siteConfig" | "contact" | "social" | "whatsappUrl"
>;

type PublicNavProps = Pick<
  PublicSiteContent,
  "siteConfig" | "social" | "whatsappUrl"
> & { ctaLabel: string };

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
      <circle
        cx="17.5"
        cy="6.5"
        r="0.75"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

function WhatsAppGlyph({ size = 18 }: { size?: number }) {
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
      <path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.6a8.5 8.5 0 1 1 16.3-3.9Z" />
      <path d="M9 8.5c.4 2.3 2.2 4.1 4.5 4.5" />
      <path d="m9 8.5 1.2-.5M13.5 13l.5-1.2" />
    </svg>
  );
}

function XGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.9 2h3.3l-7.2 8.3L23.5 22h-6.4l-5-7.7L5.4 22H2.1l7.7-8.9L1.6 2h6.5l4.5 7.1L18.9 2Zm-1.1 18h1.8L7.4 3.9H5.5L17.8 20Z" />
    </svg>
  );
}

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About & Services", href: "/about" },
  { label: "Our work", href: "/#work" },
  { label: "Contact", href: "/#contact" },
];

export function SiteNav({ siteConfig, social, whatsappUrl, ctaLabel }: PublicNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="nav-shell">
          <Link
            href="/"
            className="brand-lockup"
            aria-label="Sprout home"
            onClick={() => setMenuOpen(false)}
          >
            <span className="brand-word">
              {siteConfig.displayName}
              <span className="brand-period">.</span>
            </span>
            <span className="brand-caption">
              {siteConfig.descriptor}
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            {navLinks.map((link) => (
              <Link className="nav-link" href={link.href} key={link.label}>
                {link.label}
              </Link>
            ))}
          </nav>

          <a
            className="nav-cta"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {ctaLabel} <ArrowUpRight size={16} strokeWidth={2.2} />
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
                  <span>0{index + 1}</span>
                  {link.label}
                  <ArrowUpRight size={19} />
                </Link>
              </motion.div>
            ))}

            <a
              className="mobile-social"
              href={social.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <InstagramGlyph size={17} />
              Follow Sprout on Instagram
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function SiteFooter({ siteConfig, contact, social, whatsappUrl }: PublicChromeProps) {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <Link
          href="/"
          className="brand-lockup brand-lockup--footer"
          aria-label="Sprout home"
        >
          <span className="brand-word">
            {siteConfig.displayName}
            <span className="brand-period">.</span>
          </span>
          <span className="brand-caption">
            {siteConfig.descriptor}
          </span>
        </Link>

        <p>
          {siteConfig.tagline}
        </p>

        <div className="footer-socials">
          <a
            className="footer-social"
            href={social.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Sprout on Instagram"
          >
            <InstagramGlyph size={19} />
          </a>

          <a
            className="footer-social"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contact Sprout on WhatsApp"
          >
            <WhatsAppGlyph size={19} />
          </a>

          <a
            className="footer-social"
            href={social.xUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Sprout on X"
          >
            <XGlyph size={17} />
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>
          &copy; 2026 {siteConfig.name}. All rights reserved.
        </span>
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
        <Link href="/about">
          About Sprout <ArrowUpRight size={14} />
        </Link>
      </div>
    </footer>
  );
}
