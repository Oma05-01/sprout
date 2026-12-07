
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Mail,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BriefcaseBusiness } from "lucide-react";
import { SiteFooter, SiteNav } from "../components/site-chrome";
import { aboutContent } from "../data/about-content";
import {
  serviceFamilies,
  siteConfig,
  whatsappUrl,
} from "../data/site-content";

const reveal = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: "easeOut" as const },
  },
};

const applicationUrl = `mailto:${siteConfig.email}?subject=${encodeURIComponent(
  aboutContent.joinTeam.emailSubject
)}&body=${encodeURIComponent(
  "Hello Sprout PR,\n\nI'd like to express my interest in joining the team.\n\nA little about me:\n\nMy area of interest:\n\nPortfolio / CV link:\n\nThank you."
)}`;

export default function AboutPage() {
  
  const [showWorkWithUs, setShowWorkWithUs] = useState(true);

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
      <SiteNav />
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
            <span>Work with us</span>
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
              <span>01 / {aboutContent.introduction.label}</span>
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
                {aboutContent.introduction.heading.split("stand out")[0]}
                <em>stand out.</em>
              </h1>

              <p>
                Creative thinking, strategic placement and meaningful
                brand experiences. We bring the pieces together to help
                brands connect with people.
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
                <Image
                  src="/images/campaign-billboard.jpg"
                  alt="Sprout outdoor billboard campaign"
                  fill
                  priority
                  sizes="(max-width: 760px) 100vw, 65vw"
                />
                <span>OUTDOOR ADVERTISING</span>
              </div>

              <div className="about-visual-side">
                <Image
                  src="/images/campaign-rentall-shuttle.jpg"
                  alt="RentAll branded shuttle campaign"
                  fill
                  sizes="(max-width: 760px) 100vw, 35vw"
                />
                <span>BRAND EXPERIENCES</span>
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
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
              >
                <div className="founder-portrait-inner">
                  <div className="founder-monogram">OO</div>
                  <Sparkles size={25} />
                  <span>FOUNDER PORTRAIT</span>
                </div>

                <div className="founder-photo-note">
                  OFFICIAL PHOTOGRAPH COMING SOON
                </div>
              </motion.div>

              <motion.div
                className="founder-copy"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
              >
                <div className="section-kicker">
                  <span>02 / ABOUT THE FOUNDER</span>
                  <span className="kicker-rule" />
                </div>

                <h2>
                  The person
                  <br />
                  behind the <em>vision.</em>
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
                  Building ideas. Growing brands.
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
                <span>03 / OUR PURPOSE</span>
                <span className="kicker-rule" />
              </div>

              <h2>
                What drives us.
                <br />
                <em>Where we&apos;re going.</em>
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
                <span>OUR MISSION</span>
                <div className="mission-symbol">01</div>
                <h3>Why we exist.</h3>
                <p>{aboutContent.mission}</p>
              </motion.article>

              <motion.article
                className="mission-card mission-card--dark"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={reveal}
              >
                <span>OUR VISION</span>
                <div className="mission-symbol">02</div>
                <h3>Where we&apos;re going.</h3>
                <p>{aboutContent.vision}</p>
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
                  <span>04 / WHAT WE DO</span>
                  <span className="kicker-rule" />
                </div>

                <h2>
                  Everything your
                  <br />
                  <em>brand needs.</em>
                </h2>
              </div>

              <p>
                Our capabilities bring strategy, creativity and execution
                together. Explore the different ways we help brands make
                their mark.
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
                  <span>05 / THE SPROUT DIFFERENCE</span>
                  <span className="kicker-rule" />
                </div>

                <h2>
                  Why work
                  <br />
                  <em>with us?</em>
                </h2>
              </div>

              <p>
                Great campaigns need more than good ideas. They need
                strategy, thoughtful execution and a team that understands
                what a brand wants to achieve.
              </p>
            </div>

            <div className="why-sprout-grid">
              {aboutContent.reasons.map((reason, index) => (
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
                  06 / {aboutContent.joinTeam.label}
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
                  Introduce yourself <Mail size={17} />
                </a>

                <span className="join-team-note">
                  General expressions of interest are welcome.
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
                READY TO MAKE SOMETHING HAPPEN?
              </span>

              <h2>
                Let&apos;s grow
                <br />
                <em>something great.</em>
              </h2>
            </div>

            <div className="about-contact-v2-action">
              <p>
                Have a brand, a campaign or an idea you&apos;d like to explore.
                We&apos;d love to hear from you.
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="button button--dark"
              >
                Talk to Sprout <MessageCircle size={17} />
              </a>

              <a
                href={`mailto:${siteConfig.email}`}
                className="about-contact-email"
              >
                {siteConfig.email} <ArrowUpRight size={15} />
              </a>

              <Link href="/" className="back-home">
                Back to homepage <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

      </main>

      <SiteFooter />
    </>
  );
}
