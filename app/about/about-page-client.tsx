
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Mail,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BriefcaseBusiness } from "lucide-react";
import { SiteFooter, SiteNav } from "../components/site-chrome";
import type { PublicSiteContent } from "../../lib/public-content";

const reveal = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: "easeOut" as const },
  },
};

type AboutPageClientProps = {
  data: PublicSiteContent;
};

function getImageEdgeBackgroundColor(image: HTMLImageElement): string | null {
  if (!image.complete || !image.naturalWidth || !image.naturalHeight) {
    return null;
  }

  try {
    const maxDimension = 96;
    const scale = Math.min(
      1,
      maxDimension / Math.max(image.naturalWidth, image.naturalHeight)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const edgeSize = Math.max(1, Math.round(Math.min(canvas.width, canvas.height) * 0.07));
    const buckets = new Map<number, { count: number; red: number; green: number; blue: number }>();

    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        const isEdge =
          x < edgeSize ||
          x >= canvas.width - edgeSize ||
          y < edgeSize ||
          y >= canvas.height - edgeSize;

        if (!isEdge) continue;

        const offset = (y * canvas.width + x) * 4;
        const alpha = data[offset + 3];
        if (alpha < 220) continue;

        const red = data[offset];
        const green = data[offset + 1];
        const blue = data[offset + 2];
        const bucketKey = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
        const bucket = buckets.get(bucketKey) ?? {
          count: 0,
          red: 0,
          green: 0,
          blue: 0,
        };

        bucket.count += 1;
        bucket.red += red;
        bucket.green += green;
        bucket.blue += blue;
        buckets.set(bucketKey, bucket);
      }
    }

    let dominantBucket: { count: number; red: number; green: number; blue: number } | null = null;

    for (const bucket of buckets.values()) {
      if (!dominantBucket || bucket.count > dominantBucket.count) {
        dominantBucket = bucket;
      }
    }

    if (!dominantBucket) return null;

    const red = Math.round(dominantBucket.red / dominantBucket.count);
    const green = Math.round(dominantBucket.green / dominantBucket.count);
    const blue = Math.round(dominantBucket.blue / dominantBucket.count);

    return `rgb(${red}, ${green}, ${blue})`;
  } catch {
    return null;
  }
}

export function AboutPageClient({ data }: AboutPageClientProps) {
  const { content, siteConfig, contact, social, whatsappUrl, campaigns } = data;
  const aboutContent = content.about;
  const serviceFamilies = content.homepage.services.families;
  const campaignBySlug = new Map(campaigns.map((campaign) => [campaign.slug, campaign] as const));
  const visualPrimary = campaignBySlug.get(aboutContent.visualStrip.primary.campaignSlug);
  const visualSecondary = campaignBySlug.get(aboutContent.visualStrip.secondary.campaignSlug);
  const founderPortrait = aboutContent.founder.portrait;
  const founderPhotos = founderPortrait.images.length > 0
    ? founderPortrait.images
    : founderPortrait.imageUrl
      ? [{
          imageUrl: founderPortrait.imageUrl,
          imageAlt: founderPortrait.imageAlt,
        }]
      : [];
  const applicationUrl = `mailto:${contact.email}?subject=${encodeURIComponent(
    aboutContent.joinTeam.emailSubject
  )}&body=${encodeURIComponent(
    "Hello Sprout PR,\n\nI'd like to express my interest in joining the team.\n\nA little about me:\n\nMy area of interest:\n\nPortfolio / CV link:\n\nThank you."
  )}`;

  const [showWorkWithUs, setShowWorkWithUs] = useState(true);
  const [activeFounderPhotoIndex, setActiveFounderPhotoIndex] = useState(0);
  const [founderPhotoBackgrounds, setFounderPhotoBackgrounds] = useState<Record<string, string>>({});
  const [isFounderPortraitHovered, setIsFounderPortraitHovered] = useState(false);
  const [isFounderPortraitFocused, setIsFounderPortraitFocused] = useState(false);
  const isFounderPhotoPaused = isFounderPortraitHovered || isFounderPortraitFocused;
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);

    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (
      founderPhotos.length < 2 ||
      isFounderPhotoPaused ||
      prefersReducedMotion
    ) {
      return;
    }

    let timer: number | undefined;

    const stopRotation = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };

    const startRotation = () => {
      stopRotation();
      if (!document.hidden) {
        timer = window.setInterval(() => {
          setActiveFounderPhotoIndex((current) => (current + 1) % founderPhotos.length);
        }, 5000);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stopRotation();
      else startRotation();
    };

    startRotation();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopRotation();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [founderPhotos.length, isFounderPhotoPaused, prefersReducedMotion]);

useEffect(() => {
  const joinSection = document.getElementById("join-team");

  if (!joinSection) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      setShowWorkWithUs(!entry.isIntersecting);
    },
    {
      threshold: 0,
      rootMargin: "0px 0px -35% 0px",
    }
  );

  observer.observe(joinSection);

  return () => observer.disconnect();
}, []);

  return (
    <>
      <SiteNav siteConfig={siteConfig} social={social} whatsappUrl={whatsappUrl} ctaLabel={aboutContent.contact.ctaLabel} />
      <AnimatePresence>
        {showWorkWithUs && (
          <motion.a
            href="#join-team"
            className="floating-work-cta"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
          >
            <BriefcaseBusiness size={16} />
            <span>{aboutContent.joinTeam.floatingCtaLabel}</span>
            <ArrowUpRight size={15} />
          </motion.a>
        )}
      </AnimatePresence>
      <main className="about-page">

        {/* ABOUT SPROUT */}

        <section className="about-intro-v2 section-pad">
          <div className="page-container">
            <motion.div
              className="section-kicker"
              initial="hidden"
              animate="visible"
              variants={reveal}
            >
              <span>{aboutContent.introduction.label}</span>
              <span className="kicker-rule" />
            </motion.div>

            <motion.div
              className="about-intro-v2-heading"
              initial="hidden"
              animate="visible"
              variants={reveal}
              transition={{ delay: 0.08 }}
            >
              <h1>
                {aboutContent.introduction.headingBefore}{" "}
                <em>{aboutContent.introduction.headingEmphasis}</em>
              </h1>

              <p>
                {aboutContent.introduction.supportingText}
              </p>
            </motion.div>

            <div className="about-intro-v2-copy">
              {aboutContent.introduction.paragraphs.map(
                (paragraph, index) => (
                  <motion.p
                    key={index}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    variants={reveal}
                  >
                    {paragraph}
                  </motion.p>
                )
              )}
            </div>

            <motion.div
              className="about-visual-strip"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={reveal}
            >
              <div className="about-visual-main">
                {visualPrimary ? (
                  <Image
                    src={visualPrimary.imageUrl}
                    alt={aboutContent.visualStrip.primary.imageAlt}
                    fill
                    priority
                    sizes="(max-width: 760px) 100vw, 65vw"
                  />
                ) : (
                  <div className="about-visual-image-placeholder" aria-label="Campaign image unavailable" />
                )}
                <span>{aboutContent.visualStrip.primary.label}</span>
              </div>

              <div className="about-visual-side">
                {visualSecondary ? (
                  <Image
                    src={visualSecondary.imageUrl}
                    alt={aboutContent.visualStrip.secondary.imageAlt}
                    fill
                    sizes="(max-width: 760px) 100vw, 35vw"
                  />
                ) : (
                  <div className="about-visual-image-placeholder" aria-label="Campaign image unavailable" />
                )}
                <span>{aboutContent.visualStrip.secondary.label}</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ABOUT THE FOUNDER */}

        <section className="founder-section section-pad">
          <div className="page-container">
            <div className="founder-layout">

              <motion.div
                className="founder-portrait"
                role="region"
                aria-roledescription="carousel"
                aria-label="Founder portraits"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
                onMouseEnter={() => setIsFounderPortraitHovered(true)}
                onMouseLeave={() => setIsFounderPortraitHovered(false)}
                onFocusCapture={() => setIsFounderPortraitFocused(true)}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setIsFounderPortraitFocused(false);
                  }
                }}
              >
                {founderPhotos.length > 0 ? (
                  <>
                    <AnimatePresence initial={false} mode="sync">
                      <motion.div
                        className="founder-photo-frame"
                        key={`${activeFounderPhotoIndex % founderPhotos.length}-${founderPhotos[activeFounderPhotoIndex % founderPhotos.length].imageUrl}`}
                        style={{
                          backgroundColor:
                            founderPhotoBackgrounds[founderPhotos[activeFounderPhotoIndex % founderPhotos.length].imageUrl] ??
                            "transparent",
                        }}
                        initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: prefersReducedMotion ? 1 : 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: "easeInOut" }}
                      >
                        <Image
                          className="founder-photo-main"
                          src={founderPhotos[activeFounderPhotoIndex % founderPhotos.length].imageUrl}
                          alt={founderPhotos[activeFounderPhotoIndex % founderPhotos.length].imageAlt}
                          fill
                          priority={activeFounderPhotoIndex === 0}
                          sizes="(max-width: 760px) 90vw, 40vw"
                          onLoad={(event) => {
                            const imageUrl =
                              founderPhotos[activeFounderPhotoIndex % founderPhotos.length].imageUrl;
                            const sampledColor = getImageEdgeBackgroundColor(event.currentTarget);

                            if (sampledColor) {
                              setFounderPhotoBackgrounds((current) => ({
                                ...current,
                                [imageUrl]: sampledColor,
                              }));
                            }
                          }}
                        />
                      </motion.div>
                    </AnimatePresence>

                    {founderPhotos.length > 1 && (
                      <div
                        className="founder-photo-controls"
                        aria-label="Founder photo gallery controls"
                      >
                        <button
                          type="button"
                          className="founder-photo-arrow"
                          aria-label="Show previous founder photo"
                          onClick={() => {
                            setActiveFounderPhotoIndex((current) =>
                              (current - 1 + founderPhotos.length) % founderPhotos.length
                            );
                          }}
                        >
                          <ChevronLeft size={17} />
                        </button>
                        <button
                          type="button"
                          className="founder-photo-arrow"
                          aria-label="Show next founder photo"
                          onClick={() => {
                            setActiveFounderPhotoIndex((current) =>
                              (current + 1) % founderPhotos.length
                            );
                          }}
                        >
                          <ChevronRight size={17} />
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="founder-portrait-inner">
                      <div className="founder-monogram">{founderPortrait.fallbackMonogram}</div>
                      <Sparkles size={25} />
                      <span>{founderPortrait.placeholderLabel}</span>
                    </div>
                    <div className="founder-photo-note">
                      {founderPortrait.note}
                    </div>
                  </>
                )}
              </motion.div>

              <motion.div
                className="founder-copy"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
              >
                <div className="section-kicker">
                  <span>{aboutContent.founder.kicker}</span>
                  <span className="kicker-rule" />
                </div>

                <h2>
                  {aboutContent.founder.headingBefore}
                  <br />
                  {aboutContent.founder.headingEmphasis}
                </h2>

                <span className="founder-role">
                  {aboutContent.founder.role}
                </span>

                <h3>{aboutContent.founder.name}</h3>

                <p className="founder-lead">
                  {aboutContent.founder.introduction}
                </p>

                {aboutContent.founder.biography.map((paragraph, index) => (
                  <p className="founder-paragraph" key={index}>
                    {paragraph}
                  </p>
                ))}

                <span className="founder-signature">
                  {aboutContent.founder.signature}
                </span>
              </motion.div>

            </div>
          </div>
        </section>

        {/* MISSION AND VISION */}

        <section className="mission-section section-pad">
          <div className="page-container">
            <div className="mission-heading">
              <div className="section-kicker">
                <span>{aboutContent.purpose.kicker}</span>
                <span className="kicker-rule" />
              </div>

              <h2>
                {aboutContent.purpose.headingBefore}
                <br />
                <em>{aboutContent.purpose.headingEmphasis}</em>
              </h2>
            </div>

            <div className="mission-grid">
              <motion.article
                className="mission-card mission-card--red"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
              >
                <span>{aboutContent.purpose.missionLabel}</span>
                <h3>{aboutContent.purpose.missionHeading}</h3>
                <p>{aboutContent.purpose.mission}</p>
              </motion.article>

              <motion.article
                className="mission-card mission-card--dark"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
              >
                <span>{aboutContent.purpose.visionLabel}</span>
                <h3>{aboutContent.purpose.visionHeading}</h3>
                <p>{aboutContent.purpose.vision}</p>
              </motion.article>
            </div>
          </div>
        </section>

        {/* OUR SERVICES */}

        <section
          id="services"
          className="about-services-v2 section-pad"
        >
          <div className="page-container">
            <div className="about-services-v2-heading">
              <div>
                <div className="section-kicker">
                  <span>{aboutContent.services.kicker}</span>
                  <span className="kicker-rule" />
                </div>

                <h2>
                  {aboutContent.services.headingBefore}
                  <br />
                  <em>{aboutContent.services.headingEmphasis}</em>
                </h2>
              </div>

              <p>
                {aboutContent.services.description}
              </p>
            </div>

            <div className="service-accordion-list">
              {serviceFamilies.map((service, index) => (
                <details
                  className="service-accordion"
                  key={service.number}
                  open={index === 0}
                >
                  <summary>
                    <span className="accordion-number">
                      {service.number}
                    </span>

                    <span className="accordion-title">
                      <span>{service.tag}</span>
                      <strong>{service.title}</strong>
                    </span>

                    <span className="accordion-toggle">
                      <ChevronDown size={21} />
                    </span>
                  </summary>

                  <div className="accordion-content">
                    <p>{service.description}</p>

                    <div className="accordion-services">
                      {service.items.map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* WHY WORK WITH US */}

        <section className="why-sprout-section section-pad">
          <div className="page-container">
            <div className="why-sprout-heading">
              <div>
                <div className="section-kicker section-kicker--light">
                  <span>{aboutContent.difference.kicker}</span>
                  <span className="kicker-rule" />
                </div>

                <h2>
                  {aboutContent.difference.headingBefore}
                  <br />
                  <em>{aboutContent.difference.headingEmphasis}</em>
                </h2>
              </div>

              <p>
                {aboutContent.difference.description}
              </p>
            </div>

            <div className="why-sprout-grid">
              {aboutContent.difference.reasons.map((reason, index) => (
                <motion.article
                  key={reason.number}
                  className="why-sprout-card"
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.2 }}
                  variants={reveal}
                  transition={{ delay: index * 0.07 }}
                >
                  <span>{reason.number}</span>
                  <div className="why-sprout-card-mark">
                    <ArrowUpRight size={21} />
                  </div>
                  <h3>{reason.title}</h3>
                  <p>{reason.description}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </section>


        {/* JOIN THE TEAM */}

        <section id="join-team" className="join-team-section section-pad">
          <div className="page-container">
            <div className="join-team-panel">
              <div className="join-team-decoration">GROW.</div>

              <motion.div
                className="join-team-content"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
              >
                <span className="join-team-label">
                  {aboutContent.joinTeam.label}
                </span>

                <h2>{aboutContent.joinTeam.heading}</h2>

                <p>{aboutContent.joinTeam.description}</p>

                <p>{aboutContent.joinTeam.supportingText}</p>

                <div className="join-team-interests">
                  {aboutContent.joinTeam.interests.map((interest) => (
                    <span key={interest}>{interest}</span>
                  ))}
                </div>

                <a
                  href={applicationUrl}
                  className="button button--light join-team-button"
                >
                  {aboutContent.joinTeam.buttonLabel} <Mail size={17} />
                </a>

                <span className="join-team-note">
                  {aboutContent.joinTeam.note}
                </span>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CONTACT */}

        <section className="about-contact-v2 section-pad">
          <div className="page-container about-contact-v2-inner">
            <div>
              <span className="contact-kicker">
                {aboutContent.contact.kicker}
              </span>

              <h2>
                {aboutContent.contact.headingBefore}
                <br />
                <em>{aboutContent.contact.headingEmphasis}</em>
              </h2>
            </div>

            <div className="about-contact-v2-action">
              <p>
                {aboutContent.contact.description}
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="button button--dark"
              >
                {aboutContent.contact.ctaLabel} <MessageCircle size={17} />
              </a>

              <a
                href={`mailto:${contact.email}`}
                className="about-contact-email"
              >
                {contact.email} <ArrowUpRight size={15} />
              </a>

              <Link href="/" className="back-home">
                {aboutContent.contact.backLinkLabel} <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

      </main>

      <SiteFooter siteConfig={siteConfig} contact={contact} social={social} whatsappUrl={whatsappUrl} />
    </>
  );
}
