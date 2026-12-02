"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { SiteFooter, SiteNav } from "../components/site-chrome";
import { instagramUrl, services, websiteAddress } from "../data/site-content";

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.62, ease: "easeOut" as const } },
};

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <section className="about-hero">
          <div className="page-container">
            <motion.div className="eyebrow" initial="hidden" animate="visible" variants={reveal}><span className="eyebrow-dot" /> A LITTLE ABOUT SPROUT</motion.div>
            <motion.h1 initial="hidden" animate="visible" variants={reveal}>We make brands<br /><span>show up</span> with purpose<span className="hero-fullstop">.</span></motion.h1>
            <motion.div className="about-hero-bottom" initial="hidden" animate="visible" variants={reveal} transition={{ delay: 0.16 }}>
              <p>Creative thinking. Real-world visibility. Memorable brand experiences. We bring the pieces together to help brands connect with people.</p>
              <span className="about-hero-index">ABOUT / SERVICES <b>01—02</b></span>
            </motion.div>
          </div>
          <div className="about-hero-image"><Image src="/images/campaign-billboard.jpg" alt="Outdoor billboard campaign featured on Sprout's Instagram" fill priority sizes="100vw" /></div>
        </section>

        <section className="about-intro section-pad">
          <div className="page-container about-intro-grid">
            <div className="section-kicker"><span>01 / THE AGENCY</span><span className="kicker-rule" /></div>
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal}>
              <h2 className="about-statement">Sprout is an advertising and promotions agency with a simple focus: <em>help brands get noticed.</em></h2>
              <div className="about-intro-columns"><p>Based in Lagos, Nigeria, we work across public relations, branding and marketing, with a visible focus on outdoor advertising and on-ground brand activations.</p><p>We believe the way a brand appears in the world matters. Every placement, interaction and campaign is an opportunity to make a connection that lasts beyond a passing glance.</p></div>
            </motion.div>
          </div>
        </section>

        <section className="about-image-band">
          <div className="about-image-band-photo"><Image src="/images/campaign-rentall-shuttle.jpg" alt="Branded RentAll shuttle campaign" fill sizes="100vw" /></div>
          <div className="about-image-band-copy"><span>IDEAS IN MOTION</span><p>From a street corner to a moving canvas, we look for the right places to bring a brand story to life.</p></div>
        </section>

        <section className="about-services section-pad">
          <div className="page-container">
            <div className="about-services-heading">
              <div><div className="section-kicker"><span>02 / WHAT WE BRING</span><span className="kicker-rule" /></div><h2 className="section-title">How we help<br /><em>brands grow.</em></h2></div>
              <p>Our services bring strategy, creativity and execution together. The list below reflects the services currently presented on Sprout&apos;s profile and visible campaigns.</p>
            </div>
            <div className="about-service-list">
              {services.map((service, index) => (
                <motion.article className="about-service-row" key={service.number} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={reveal} transition={{ delay: index * 0.045 }}>
                  <span className="about-service-number">{service.number}</span>
                  <div className="about-service-main"><h3>{service.title}</h3><p>{service.description}</p></div>
                  <span className="about-service-check"><Check size={18} /></span>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-approach section-pad">
          <div className="page-container approach-grid">
            <div><div className="section-kicker section-kicker--light"><span>03 / HOW WE THINK</span><span className="kicker-rule" /></div><h2 className="section-title section-title--light">Make it<br /><em>matter.</em></h2></div>
            <div className="approach-items">
              <article><span>01</span><div><h3>Start with the idea</h3><p>Understand the brand, the audience and the message that needs to land.</p></div><ArrowUpRight size={20} /></article>
              <article><span>02</span><div><h3>Make it stand out</h3><p>Bring the message to life through considered creative and the right channels.</p></div><ArrowUpRight size={20} /></article>
              <article><span>03</span><div><h3>Take it into the world</h3><p>Turn the plan into a campaign people can encounter, experience and remember.</p></div><ArrowUpRight size={20} /></article>
            </div>
          </div>
        </section>

        <section className="about-contact section-pad">
          <div className="page-container about-contact-inner">
            <div><span className="contact-kicker">HAVE A PROJECT FOR US?</span><h2>Let&apos;s make<br /><em>something seen.</em></h2></div>
            <div className="about-contact-action"><p>Tell us what you&apos;re working on and let&apos;s start a conversation.</p><a className="button button--dark" href={instagramUrl} target="_blank" rel="noreferrer">Get in touch <ArrowUpRight size={17} /></a><span>{websiteAddress}</span><Link href="/" className="back-home">Back to homepage <ArrowRight size={15} /></Link></div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
