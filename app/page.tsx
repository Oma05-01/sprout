
"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  MoveUpRight,
  Sparkles,
} from "lucide-react";

import { SiteFooter, SiteNav } from "./components/site-chrome";
import { HomePortfolio } from "./components/home-portfolio";
import {
  brands,
  serviceFamilies,
  siteConfig,
  whatsappUrl,
} from "./data/site-content";

const rise = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: "easeOut" as const },
  },
};

// Official brand logos are still being collected.
// These names are temporary text-based placeholders.

const publicBrands = brands.filter((brand) => brand.id !== "betpawa");

const tickerItems = [
  "OUTDOOR ADVERTISING",
  "BRAND ACTIVATIONS",
  "DIGITAL MARKETING",
  "BRANDING",
  "PUBLIC RELATIONS",
  "TRANSIT ADVERTISING",
];

export default function Home() {
  return (
    <>
      <SiteNav />

      <main>
        {/* HERO */}

        <section className="hero-section">
          <div className="hero-orbit hero-orbit--one" />
          <div className="hero-orbit hero-orbit--two" />

          <div className="page-container hero-layout">
            <div className="hero-copy">
              <motion.div
                className="eyebrow"
                initial="hidden"
                animate="visible"
                variants={rise}
              >
                <span className="eyebrow-dot" />
                360° MARKETING · ADVERTISING · BRAND EXPERIENCES
              </motion.div>

              <motion.h1
                initial="hidden"
                animate="visible"
                variants={rise}
                transition={{ delay: 0.08 }}
              >
                Make your brand{" "}
                <span className="hero-highlight">impossible</span> to ignore
                <span className="hero-fullstop">.</span>
              </motion.h1>

              <motion.p
                className="hero-description"
                initial="hidden"
                animate="visible"
                variants={rise}
                transition={{ delay: 0.16 }}
              >
                From outdoor advertising and transit campaigns to digital
                marketing and brand activations, we bring strategy, creative
                thinking and execution together to help brands connect with
                people.
              </motion.p>

              <motion.div
                className="hero-actions"
                initial="hidden"
                animate="visible"
                variants={rise}
                transition={{ delay: 0.24 }}
              >
                <a href="#work" className="button button--dark">
                  Explore our work <ArrowUpRight size={17} />
                </a>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  Talk to Sprout <ArrowRight size={16} />
                </a>
              </motion.div>

              <motion.div
                className="hero-footnote"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                <span className="hero-footnote-line" />
                IDEAS THAT MOVE PEOPLE · CAMPAIGNS THAT MOVE BRANDS
              </motion.div>
            </div>

            <div
              className="hero-art"
              aria-label="Examples of Sprout advertising campaigns"
            >
              <motion.div
                className="hero-art-main"
                initial={{ opacity: 0, scale: 0.92, rotate: 2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.8, delay: 0.18 }}
              >
                <Image
                  src="/images/campaign-rentall-shuttle.jpg"
                  alt="RentAll branded shuttle advertising campaign"
                  fill
                  priority
                  sizes="(max-width: 900px) 80vw, 38vw"
                />

                <span className="image-corner-label">
                  ON THE MOVE <MoveUpRight size={14} />
                </span>
              </motion.div>

              <motion.div
                className="hero-art-small"
                initial={{ opacity: 0, x: 28, y: 20, rotate: 8 }}
                animate={{ opacity: 1, x: 0, y: 0, rotate: 6 }}
                transition={{ duration: 0.7, delay: 0.42 }}
              >
                <Image
                  src="/images/campaign-keke.jpg"
                  alt="Ile-iyan by Pods Keke activation campaign"
                  fill
                  sizes="(max-width: 900px) 42vw, 18vw"
                />

                <span className="small-image-label">
                  BRAND ACTIVATION
                </span>
              </motion.div>

              <motion.div
                className="hero-sticker"
                animate={{ rotate: [8, 2, 8] }}
                transition={{
                  duration: 8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Sparkles size={20} />
                <span>
                  MAKE
                  <br />
                  SOME
                  <br />
                  <b>NOISE.</b>
                </span>
              </motion.div>

              <div className="hero-art-index">
                01 <span /> 03
              </div>
            </div>
          </div>

          <a href="#services" className="scroll-cue">
            <span>SCROLL TO EXPLORE</span>
            <ArrowDown size={15} />
          </a>
        </section>

        {/* SERVICES MARQUEE */}

        <div className="ticker" aria-label="Sprout services">
          <div className="ticker-track">
            {Array.from({ length: 2 }).map((_, index) => (
              <div className="ticker-group" key={index}>
                {tickerItems.map((item) => (
                  <span key={item}>
                    {item}
                    <i>✳</i>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* SERVICES */}

        <section
          id="services"
          className="home-services-section section-pad"
        >
          <div className="page-container">
            <div className="section-heading-row">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={rise}
              >
                <div className="section-kicker">
                  <span>01 / WHAT WE DO</span>
                  <span className="kicker-rule" />
                </div>

                <h2 className="section-title">
                  Big picture.
                  <br />
                  <em>Bold execution.</em>
                </h2>
              </motion.div>

              <motion.p
                className="section-aside"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={rise}
              >
                From the first idea to the final placement, we bring strategy,
                creativity and execution together to help brands connect with
                the right audiences.
              </motion.p>
            </div>

            <div className="home-services-grid">
              {serviceFamilies.map((service, index) => (
                <motion.article
                  className="home-service-card"
                  key={service.number}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  variants={rise}
                  transition={{ delay: index * 0.07 }}
                >
                  <div className="home-service-top">
                    <span>{service.number}</span>
                    <span className="home-service-tag">
                      {service.tag}
                    </span>
                  </div>

                  <h3>{service.title}</h3>

                  <p>{service.description}</p>

                  <div className="home-service-items">
                    {service.items.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>

                  <Link
                    href="/about#services"
                    className="home-service-link"
                    aria-label={`Learn more about ${service.title}`}
                  >
                    Explore services <ArrowUpRight size={17} />
                  </Link>
                </motion.article>
              ))}
            </div>

            <div className="home-services-bottom">
              <span>FOUR SERVICE FAMILIES. ONE CREATIVE APPROACH.</span>

              <Link href="/about#services">
                Discover everything we do
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        </section>

        {/* CAMPAIGN PORTFOLIO */}

        <section id="work" className="home-portfolio-section section-pad">
          <div className="page-container">
            <div className="work-heading">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={rise}
              >
                <div className="section-kicker">
                  <span>02 / THE SPROUT PORTFOLIO</span>
                  <span className="kicker-rule" />
                </div>

                <h2 className="section-title">
                  Campaigns out
                  <br />
                  <em>in the world.</em>
                </h2>
              </motion.div>

              <motion.p
                className="section-aside"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={rise}
              >
                A look at the campaigns, placements and brand experiences
                we&apos;ve brought to life. Explore the work by category.
              </motion.p>
            </div>

            <HomePortfolio />
          </div>
        </section>

        {/* BRANDS WE HAVE WORKED WITH */}

        <section className="brands-section section-pad">
          <div className="page-container">
            <div className="brands-heading">
              <div>
                <div className="section-kicker">
                  <span>03 / IN GOOD COMPANY</span>
                  <span className="kicker-rule" />
                </div>

                <h2 className="section-title">
                  Brands we&apos;ve
                  <br />
                  <em>worked with.</em>
                </h2>
              </div>

              <p>
                We&apos;ve worked with brands across different industries,
                helping take their messages closer to the people they serve.
              </p>
            </div>
          </div>

          <div className="brand-marquee" aria-label="Brands Sprout has worked with">
            <div className="brand-marquee-track">
              {[0, 1].map((group) => (
                <div
                  className="brand-marquee-group"
                  key={group}
                  aria-hidden={group === 1 ? "true" : undefined}
                >
                  {publicBrands.map((brand) => (
                    <span
                      className="brand-wordmark"
                      key={`${group}-${brand.id}`}
                    >
                      {brand.name}
                      <i>✳</i>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="page-container brands-footnote">
            <span>GOOD WORK IS BUILT TOGETHER.</span>
            <span>AND THERE&apos;S MORE TO COME.</span>
          </div>
        </section>

        {/* BRAND STATEMENT */}

        <section className="statement-section">
          <div className="statement-mark">
            S<span>.</span>
          </div>

          <div className="page-container statement-content">
            <span className="statement-label">THE SPROUT WAY</span>

            <p>
              Good marketing doesn&apos;t just fill a space. It{" "}
              <em>makes a mark.</em>
            </p>

            <Link href="/about" className="statement-link">
              Get to know us <ArrowUpRight size={18} />
            </Link>
          </div>

          <div className="statement-spark statement-spark--one">✳</div>
          <div className="statement-spark statement-spark--two">✳</div>
        </section>

        {/* CONTACT */}

        <section id="contact" className="contact-section section-pad">
          <div className="page-container contact-panel">
            <div className="contact-copy">
              <span className="contact-kicker">
                HAVE SOMETHING IN MIND?
              </span>

              <h2>
                Let&apos;s put your
                <br />
                <em>brand out there.</em>
              </h2>

              <p>
                Have a campaign, a big idea or a brand that needs more
                visibility? Let&apos;s talk about it.
              </p>

              <a
                className="button button--light"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Talk to Sprout <ArrowUpRight size={18} />
              </a>
            </div>

            <div className="contact-side-note">
              <span>LET&apos;S START A CONVERSATION</span>

              <p>
                Every great campaign starts with an idea. Tell us yours.
              </p>

              <a href={`mailto:${siteConfig.email}`}>
                {siteConfig.email} <ArrowUpRight size={15} />
              </a>

              <a href={`tel:+${siteConfig.phoneE164}`}>
                {siteConfig.phoneDisplay} <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
