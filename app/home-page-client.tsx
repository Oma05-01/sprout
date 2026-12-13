
"use client";

import Image from "next/image";
import { useState } from "react";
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
import type { PublicSiteContent } from "../lib/public-content";

type HomePageClientProps = {
  data: PublicSiteContent;
};

const rise = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: "easeOut" as const },
  },
};

type PublicBrand = PublicSiteContent["brands"][number];

function BrandWordmark({ brand }: { brand: PublicBrand }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!brand.logoUrl || imageFailed) {
    return <>{brand.name}</>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="brand-logo-image"
      src={brand.logoUrl}
      alt={`${brand.name} logo`}
      width={160}
      height={44}
      loading="lazy"
      decoding="async"
      onError={() => setImageFailed(true)}
      style={{
        width: "auto",
        height: "34px",
        maxWidth: "152px",
        objectFit: "contain",
      }}
    />
  );
}

export function HomePageClient({ data }: HomePageClientProps) {
  const { content, campaigns, brands, siteConfig, contact, social, whatsappUrl } = data;
  const homepage = content.homepage;
  const hero = homepage.hero;
  const serviceFamilies = homepage.services.families;
  const tickerItems = homepage.tickerItems;
  const publicBrands = brands;
  const campaignCategories = homepage.portfolio.categories;
  const campaignBySlug = new Map(campaigns.map((campaign) => [campaign.slug, campaign] as const));
  const heroPrimaryCampaign = campaignBySlug.get(hero.media.primary.campaignSlug);
  const heroSecondaryCampaign = campaignBySlug.get(hero.media.secondary.campaignSlug);

  return (
    <>
      <SiteNav siteConfig={siteConfig} social={social} whatsappUrl={whatsappUrl} ctaLabel={hero.secondaryCtaLabel} />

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
                {siteConfig.descriptor}
              </motion.div>

              <motion.h1
                initial="hidden"
                animate="visible"
                variants={rise}
                transition={{ delay: 0.08 }}
              >
                {hero.headingBefore}{" "}
                <span className="hero-highlight">{hero.headingHighlight}</span>{" "}
                {hero.headingAfter}
              </motion.h1>

              <motion.p
                className="hero-description"
                initial="hidden"
                animate="visible"
                variants={rise}
                transition={{ delay: 0.16 }}
              >
                {hero.description}
              </motion.p>

              <motion.div
                className="hero-actions"
                initial="hidden"
                animate="visible"
                variants={rise}
                transition={{ delay: 0.24 }}
              >
                <a href="#work" className="button button--dark">
                  {hero.primaryCtaLabel} <ArrowUpRight size={17} />
                </a>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  {hero.secondaryCtaLabel} <ArrowRight size={16} />
                </a>
              </motion.div>

              <motion.div
                className="hero-footnote"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                <span className="hero-footnote-line" />
                {hero.footnote}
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
                {heroPrimaryCampaign ? (
                  <Image
                    src={heroPrimaryCampaign.imageUrl}
                    alt={hero.media.primary.imageAlt}
                    fill
                    priority
                    sizes="(max-width: 900px) 80vw, 38vw"
                  />
                ) : (
                  <div className="hero-art-placeholder" aria-label="Campaign image unavailable" />
                )}

                <span className="image-corner-label">
                  {hero.media.primary.label} <MoveUpRight size={14} />
                </span>
              </motion.div>

              <motion.div
                className="hero-art-small"
                initial={{ opacity: 0, x: 28, y: 20, rotate: 8 }}
                animate={{ opacity: 1, x: 0, y: 0, rotate: 6 }}
                transition={{ duration: 0.7, delay: 0.42 }}
              >
                {heroSecondaryCampaign ? (
                  <Image
                    src={heroSecondaryCampaign.imageUrl}
                    alt={hero.media.secondary.imageAlt}
                    fill
                    sizes="(max-width: 900px) 42vw, 18vw"
                  />
                ) : (
                  <div className="hero-art-placeholder" aria-label="Campaign image unavailable" />
                )}

                <span className="small-image-label">
                  {hero.media.secondary.label}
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
                  {hero.media.stickerLines[0]}
                  <br />
                  {hero.media.stickerLines[1]}
                  <br />
                  <b>{hero.media.stickerLines[2]}</b>
                </span>
              </motion.div>

              <div className="hero-art-index">
                {hero.media.indexCurrent} <span /> {hero.media.indexTotal}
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
                  <span>{homepage.services.kicker}</span>
                  <span className="kicker-rule" />
                </div>

                <h2 className="section-title">
                  {homepage.services.headingBefore}
                  <br />
                  <em>{homepage.services.headingEmphasis}</em>
                </h2>
              </motion.div>

              <motion.p
                className="section-aside"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={rise}
              >
                {homepage.services.description}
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
              <span>{homepage.services.footerStatement}</span>

              <Link href="/about#services">
                {homepage.services.footerLinkLabel}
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
                  <span>{homepage.portfolio.kicker}</span>
                  <span className="kicker-rule" />
                </div>

                <h2 className="section-title">
                  {homepage.portfolio.headingBefore}
                  <br />
                  <em>{homepage.portfolio.headingEmphasis}</em>
                </h2>
              </motion.div>

              <motion.p
                className="section-aside"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={rise}
              >
                {homepage.portfolio.description}
              </motion.p>
            </div>

            <HomePortfolio campaigns={campaigns} categories={campaignCategories} />
          </div>
        </section>

        {/* BRANDS WE HAVE WORKED WITH */}

        <section className="brands-section section-pad">
          <div className="page-container">
            <div className="brands-heading">
              <div>
                <div className="section-kicker">
                  <span>{homepage.brands.kicker}</span>
                  <span className="kicker-rule" />
                </div>

                <h2 className="section-title">
                  {homepage.brands.headingBefore}
                  <br />
                  <em>{homepage.brands.headingEmphasis}</em>
                </h2>
              </div>

              <p>
                {homepage.brands.description}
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
                      <BrandWordmark brand={brand} />
                      <i>✳</i>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="page-container brands-footnote">
            <span>{homepage.brands.footerFirst}</span>
            <span>{homepage.brands.footerSecond}</span>
          </div>
        </section>

        {/* BRAND STATEMENT */}

        <section className="statement-section">
          <div className="statement-mark">
            S<span>.</span>
          </div>

          <div className="page-container statement-content">
            <span className="statement-label">{homepage.statement.label}</span>

            <p>
              {homepage.statement.headingBefore}{" "}
              <em>{homepage.statement.headingEmphasis}</em>
            </p>

            <Link href="/about" className="statement-link">
              {homepage.statement.linkLabel} <ArrowUpRight size={18} />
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
                {homepage.contact.kicker}
              </span>

              <h2>
                {homepage.contact.headingBefore}
                <br />
                <em>{homepage.contact.headingEmphasis}</em>
              </h2>

              <p>
                {homepage.contact.description}
              </p>

              <a
                className="button button--light"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {hero.secondaryCtaLabel} <ArrowUpRight size={18} />
              </a>
            </div>

            <div className="contact-side-note">
              <span>{homepage.contact.sideLabel}</span>

              <p>
                {homepage.contact.sideDescription}
              </p>

              <a href={`mailto:${contact.email}`}>
                {contact.email} <ArrowUpRight size={15} />
              </a>

              <a href={`tel:+${contact.phoneE164}`}>
                {contact.phoneDisplay} <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter siteConfig={siteConfig} contact={contact} social={social} whatsappUrl={whatsappUrl} />
    </>
  );
}
