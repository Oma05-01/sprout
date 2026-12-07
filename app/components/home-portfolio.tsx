
"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Plus, X } from "lucide-react";
import { campaignCategories, campaigns } from "../data/site-content";

type Campaign = (typeof campaigns)[number];

export function HomePortfolio() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [visibleCount, setVisibleCount] = useState(6);

  const availableCategories = useMemo(
    () =>
      campaignCategories.filter(
        (category) =>
          category.id === "all" ||
          campaigns.some((campaign) => campaign.categoryId === category.id)
      ),
    []
  );

  const filteredCampaigns = useMemo(
    () =>
      activeCategory === "all"
        ? campaigns
        : campaigns.filter(
            (campaign) => campaign.categoryId === activeCategory
          ),
    [activeCategory]
  );

  const visibleCampaigns = filteredCampaigns.slice(0, visibleCount);

  useEffect(() => {
    if (!activeCampaign) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveCampaign(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeCampaign]);

  function selectCategory(categoryId: string) {
    setActiveCategory(categoryId);
    setVisibleCount(6);
  }

  return (
    <>
      <div className="portfolio-controls">
        <div
          className="portfolio-filters"
          role="group"
          aria-label="Filter campaigns by category"
        >
          {availableCategories.map((category) => {
            const isActive = activeCategory === category.id;

            return (
              <button
                key={category.id}
                type="button"
                className={`portfolio-filter ${isActive ? "is-active" : ""}`}
                aria-pressed={isActive}
                onClick={() => selectCategory(category.id)}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        <span className="portfolio-count">
          {filteredCampaigns.length.toString().padStart(2, "0")} PROJECTS
        </span>
      </div>

      <motion.div layout className="portfolio-grid">
        <AnimatePresence mode="popLayout">
          {visibleCampaigns.map((campaign, index) => (
            <motion.article
              layout
              key={campaign.id}
              className={`portfolio-card ${
                index === 0 ? "portfolio-card--featured" : ""
              }`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              transition={{ duration: 0.35 }}
            >
              <button
                type="button"
                className="portfolio-card-button"
                onClick={() => setActiveCampaign(campaign)}
                aria-label={`View ${campaign.title} campaign`}
              >
                <div className="portfolio-image-wrap">
                  <Image
                    src={campaign.image}
                    alt={`${campaign.title} — ${campaign.category}`}
                    fill
                    sizes="(max-width: 760px) 90vw, 55vw"
                  />

                  <span className="portfolio-image-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="portfolio-image-action">
                    <ArrowUpRight size={20} />
                  </span>
                </div>

                <div className="portfolio-card-meta">
                  <div>
                    <span>{campaign.category}</span>
                    <h3>{campaign.title}</h3>
                  </div>

                  <small>{campaign.location}</small>
                </div>
              </button>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      {visibleCampaigns.length === 0 && (
        <div className="portfolio-empty">
          <p>New campaigns are on their way.</p>
          <span>Check back soon to see more of our work.</span>
        </div>
      )}

      {visibleCount < filteredCampaigns.length && (
        <div className="portfolio-load-more">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 6)}
          >
            Load more campaigns <Plus size={17} />
          </button>
        </div>
      )}

      <AnimatePresence>
        {activeCampaign && (
          <motion.div
            className="portfolio-lightbox"
            role="presentation"
            onClick={() => setActiveCampaign(null)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="portfolio-lightbox-content"
              role="dialog"
              aria-modal="true"
              aria-labelledby="portfolio-modal-title"
              onClick={(event) => event.stopPropagation()}
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
            >
              <button
                type="button"
                className="portfolio-lightbox-close"
                onClick={() => setActiveCampaign(null)}
                aria-label="Close campaign preview"
              >
                <X size={21} />
              </button>

              <div className="portfolio-modal-image">
                <Image
                  src={activeCampaign.image}
                  alt={activeCampaign.title}
                  fill
                  sizes="(max-width: 760px) 95vw, 75vw"
                  priority
                />
              </div>

              <div className="portfolio-modal-details">
                <div>
                  <span>{activeCampaign.category}</span>
                  <h3 id="portfolio-modal-title">
                    {activeCampaign.title}
                  </h3>
                  <p>
                    {activeCampaign.format} · {activeCampaign.location}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveCampaign(null)}
                  className="portfolio-modal-done"
                >
                  Close preview <X size={15} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
