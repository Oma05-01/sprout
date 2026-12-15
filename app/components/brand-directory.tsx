/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";

import type { PublicSiteContent } from "../../lib/public-content";

type PublicBrand = PublicSiteContent["brands"][number];

function getBrandInitials(name: string) {
  const words = name
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length <= 1) return (words[0] ?? name).slice(0, 2).toUpperCase();
  return words.slice(0, 3).map((word) => word[0]).join("").toUpperCase();
}

function BrandMark({ brand }: { brand: PublicBrand }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!brand.logoUrl || imageFailed) {
    return (
      <span className="brand-directory-mark-fallback" aria-hidden="true">
        {getBrandInitials(brand.name)}
      </span>
    );
  }

  return (
    <img
      className="brand-directory-logo"
      src={brand.logoUrl}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      onError={() => setImageFailed(true)}
    />
  );
}

export function BrandDirectory({ brands }: { brands: PublicBrand[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFrame = window.requestAnimationFrame(() => {
      closeRef.current?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getAttribute("aria-hidden") !== "true");

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [isOpen]);

  function closeOnBackdrop(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) setIsOpen(false);
  }

  return (
    <>
      <motion.button
        ref={triggerRef}
        type="button"
        className="brand-directory-trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.55 }}
        whileHover={shouldReduceMotion ? undefined : { y: -3, scale: 1.005 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
        transition={{ duration: 0.48, ease: "easeOut" }}
      >
        <span className="brand-directory-trigger-copy">
          <strong>Explore our client directory</strong>
          <span>Meet some of the brands we&apos;ve worked with.</span>
        </span>
        <span className="brand-directory-trigger-action">
          <span className="brand-directory-count">{brands.length} brands</span>
          <span className="brand-directory-arrow">
            <ArrowUpRight size={19} aria-hidden="true" />
          </span>
        </span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="brand-directory-overlay"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            onClick={closeOnBackdrop}
          >
            <motion.div
              ref={dialogRef}
              className="brand-directory-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="brand-directory-title"
              aria-describedby="brand-directory-description"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: 10, scale: 0.99 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: "easeOut" }}
            >
              <header className="brand-directory-header">
                <div>
                  <span className="brand-directory-kicker">IN GOOD COMPANY</span>
                  <h2 id="brand-directory-title">Brands we&apos;ve worked with.</h2>
                  <p id="brand-directory-description">
                    A selection of the organisations and brands we&apos;ve had
                    the pleasure of working with.
                  </p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  className="brand-directory-close"
                  aria-label="Close client directory"
                  onClick={() => setIsOpen(false)}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </header>

              <div className="brand-directory-grid">
                {brands.map((brand, index) => (
                  <motion.article
                    className="brand-directory-card"
                    key={brand.id}
                    aria-label={brand.name}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.24,
                      delay: shouldReduceMotion ? 0 : Math.min(index * 0.035, 0.35),
                    }}
                  >
                    <div className="brand-directory-logo-slot">
                      <BrandMark brand={brand} />
                    </div>
                    <span className="brand-directory-name">{brand.name}</span>
                  </motion.article>
                ))}
              </div>

              <footer className="brand-directory-footer">
                <span>{brands.length} brands</span>
                <span>GOOD WORK IS BUILT TOGETHER. AND THERE&apos;S MORE TO COME.</span>
              </footer>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
