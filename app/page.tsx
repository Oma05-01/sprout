"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowDown, ArrowRight, ArrowUpRight, MoveUpRight, Sparkles } from "lucide-react";
import { SiteFooter, SiteNav } from "./components/site-chrome";
import { campaigns, instagramUrl, services } from "./data/site-content";

const rise = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: "easeOut" as const } },
};

export default function Home() {
  return (
    <>
      <SiteNav />
      <main>
        <section className="hero-section">
          <div className="hero-orbit hero-orbit--one" />
          <div className="hero-orbit hero-orbit--two" />
          <div className="page-container hero-layout">
            <div className="hero-copy">
              <motion.div className="eyebrow" initial="hidden" animate="visible" variants={rise}>
                <span className="eyebrow-dot" /> ADVERTISING &amp; PROMOTIONS · LAGOS, NIGERIA
              </motion.div>
              <motion.h1 initial="hidden" animate="visible" variants={rise} transition={{ delay: 0.08 }}>
                Make your brand <span className="hero-highlight">impossible</span> to ignore<span className="hero-fullstop">.</span>
              </motion.h1>
              <motion.p className="hero-description" initial="hidden" animate="visible" variants={rise} transition={{ delay: 0.16 }}>
                We bring brands into the spotlight with bold ideas, outdoor advertising and experiences that meet people where they are.
              </motion.p>
              <motion.div className="hero-actions" initial="hidden" animate="visible" variants={rise} transition={{ delay: 0.24 }}>
                <Link href="/about" className="button button--dark">Explore what we do <ArrowUpRight size={17} /></Link>
                <a href={instagramUrl} target="_blank" rel="noreferrer" className="text-link">Start a conversation <ArrowRight size={16} /></a>
              </motion.div>
              <motion.div className="hero-footnote" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
                <span className="hero-footnote-line" /> STRATEGY · CREATIVITY · REAL-WORLD IMPACT
              </motion.div>
            </div>

            <div className="hero-art" aria-label="Examples of Sprout advertising campaigns">
              <motion.div className="hero-art-main" initial={{ opacity: 0, scale: 0.92, rotate: 2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.8, delay: 0.18 }}>
                <Image src="/images/campaign-rentall-shuttle.jpg" alt="RentAll branded shuttle advertising campaign" fill priority sizes="(max-width: 900px) 80vw, 38vw" />
                <span className="image-corner-label">ON THE MOVE <MoveUpRight size={14} /></span>
              </motion.div>
              <motion.div className="hero-art-small" initial={{ opacity: 0, x: 28, y: 20, rotate: 8 }} animate={{ opacity: 1, x: 0, y: 0, rotate: 6 }} transition={{ duration: 0.7, delay: 0.42 }}>
                <Image src="/images/campaign-keke.jpg" alt="Ile-iyan by Pods Keke activation campaign" fill sizes="(max-width: 900px) 42vw, 18vw" />
                <span className="small-image-label">BRAND ACTIVATION</span>
              </motion.div>
              <motion.div className="hero-sticker" animate={{ rotate: [8, 2, 8] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}>
                <Sparkles size={20} />
                <span>MAKE<br />SOME<br /><b>NOISE.</b></span>
              </motion.div>
              <div className="hero-art-index">01 <span /> 03</div>
            </div>
          </div>
          <a href="#intro" className="scroll-cue"><span>SCROLL TO EXPLORE</span><ArrowDown size={15} /></a>
        </section>

        <div className="ticker" aria-label="Sprout services">
          <div className="ticker-track">
            {Array.from({ length: 2 }).map((_, index) => (
              <div className="ticker-group" key={index}>
                {(["OUTDOOR ADVERTISING", "BRAND ACTIVATIONS", "BRANDING", "PUBLIC RELATIONS", "MARKETING"] as const).map((item) => (
                  <span key={item}>{item}<i>✳</i></span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section id="intro" className="intro-section section-pad">
          <div className="page-container intro-grid">
            <motion.div className="section-kicker" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={rise}>
              <span>01 / WHO WE ARE</span><span className="kicker-rule" />
            </motion.div>
            <motion.div className="intro-content" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={rise}>
              <p className="intro-big">We turn <span>good ideas</span> into brand moments people can see, feel and remember.</p>
              <div className="intro-bottom">
                <p>Sprout is an advertising and promotions agency based in Lagos, Nigeria. We help brands show up with clarity, creativity and presence — from the streets to the spaces where people connect.</p>
                <Link href="/about" className="circle-link" aria-label="Read more about Sprout"><ArrowUpRight size={24} /></Link>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="services" className="services-section section-pad">
          <div className="page-container">
            <div className="section-heading-row">
              <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={rise}>
                <div className="section-kicker section-kicker--light"><span>02 / WHAT WE DO</span><span className="kicker-rule" /></div>
                <h2 className="section-title section-title--light">Big picture.<br /><em>Bold execution.</em></h2>
              </motion.div>
              <motion.p className="section-aside section-aside--light" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={rise}>
                From the first idea to the final placement, we help put your brand in the right places and in front of the right people.
              </motion.p>
            </div>
            <div className="service-grid">
              {services.map((service, index) => (
                <motion.article className="service-card" key={service.number} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.18 }} variants={rise} transition={{ delay: index * 0.055 }}>
                  <div className="service-card-top"><span>{service.number}</span><span className="service-tag">{service.tag}</span></div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <span className="service-arrow"><ArrowUpRight size={20} /></span>
                </motion.article>
              ))}
            </div>
            <div className="services-bottom"><span>HAVE A CAMPAIGN IN MIND?</span><a href={instagramUrl} target="_blank" rel="noreferrer">Let&apos;s make it happen <ArrowUpRight size={17} /></a></div>
          </div>
        </section>

        <section id="work" className="work-section section-pad">
          <div className="page-container">
            <div className="work-heading">
              <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={rise}>
                <div className="section-kicker"><span>03 / OUT IN THE WORLD</span><span className="kicker-rule" /></div>
                <h2 className="section-title">A little look<br />at <em>what we do.</em></h2>
              </motion.div>
              <motion.p className="section-aside" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={rise}>
                A few campaign snapshots from our Instagram. More projects and details can be added as the portfolio grows.
              </motion.p>
            </div>
            <div className="campaign-grid">
              {campaigns.map((campaign, index) => (
                <motion.article className={`campaign-card ${campaign.className}`} key={campaign.title} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.12 }} variants={rise} transition={{ delay: index * 0.06 }}>
                  <div className="campaign-image-wrap">
                    <Image src={campaign.image} alt={`${campaign.title} — ${campaign.category}`} fill sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw" />
                    <span className="campaign-number">0{index + 1}</span>
                    <span className="campaign-open"><ArrowUpRight size={19} /></span>
                  </div>
                  <div className="campaign-meta"><div><span>{campaign.category}</span><h3>{campaign.title}</h3></div><small>{campaign.location}</small></div>
                </motion.article>
              ))}
            </div>
            <div className="work-link-row"><span>MORE CAMPAIGNS, MORE STORIES.</span><a href={instagramUrl} target="_blank" rel="noreferrer">See us on Instagram <ArrowUpRight size={17} /></a></div>
          </div>
        </section>

        <section className="statement-section">
          <div className="statement-mark">S<span>.</span></div>
          <div className="page-container statement-content">
            <span className="statement-label">THE SPROUT WAY</span>
            <p>Good marketing doesn&apos;t just fill a space. It <em>makes a mark.</em></p>
            <Link href="/about" className="statement-link">Get to know us <ArrowUpRight size={18} /></Link>
          </div>
          <div className="statement-spark statement-spark--one">✳</div><div className="statement-spark statement-spark--two">✳</div>
        </section>

        <section id="contact" className="contact-section section-pad">
          <div className="page-container contact-panel">
            <div className="contact-copy">
              <span className="contact-kicker">HAVE SOMETHING IN MIND?</span>
              <h2>Let&apos;s put your<br /><em>brand out there.</em></h2>
              <p>Have a campaign, a big idea or a brand that needs more visibility? Let&apos;s talk about it.</p>
              <a className="button button--light" href={instagramUrl} target="_blank" rel="noreferrer">Talk to Sprout <ArrowUpRight size={18} /></a>
            </div>
            <div className="contact-side-note"><span>FIND US</span><p>29B Kunsela Road<br />Lagos, Nigeria 100283</p><a href="https://www.google.com/maps/search/?api=1&query=29B+Kunsela+Road+Lagos+Nigeria" target="_blank" rel="noreferrer">View location <ArrowUpRight size={15} /></a><div className="contact-circle">LET&apos;S<br />GROW<span>↗</span></div></div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
