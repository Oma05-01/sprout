"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import type { PublicSiteContent } from "../../lib/public-content";
import type { CampaignCategoryId } from "../../lib/campaign-taxonomy";

type Campaign = PublicSiteContent["campaigns"][number];
type CampaignCategory = PublicSiteContent["content"]["homepage"]["portfolio"]["categories"][number];
type PortfolioCategoryId = CampaignCategoryId | "all";

type HomePortfolioProps = {
  campaigns: Campaign[];
  categories: CampaignCategory[];
};

export function HomePortfolio({ campaigns, categories }: HomePortfolioProps) {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategoryId>("all");
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(6);

  // Show a placement filter only when a published campaign with a cover image
  // is assigned to it. Keep All Work available even when the portfolio is empty.
  const availableCategories = categories.filter((category) =>
    category.id === "all" || campaigns.some((campaign) =>
      Boolean(campaign.imageUrl?.trim()) &&
      campaign.categoryIds.includes(category.id as CampaignCategoryId),
    ),
  );

  const filteredCampaigns = useMemo(
    () => activeCategory === "all"
      ? campaigns
      : campaigns.filter((campaign) => campaign.categoryIds.includes(activeCategory)),
    [activeCategory, campaigns],
  );

  const visibleCampaigns = filteredCampaigns.slice(0, visibleCount);

  const activeImages = activeCampaign
    ? [
        { imageUrl: activeCampaign.imageUrl, imageAlt: activeCampaign.imageAlt, caption: "" },
        ...(activeCampaign.gallery ?? []),
      ]
    : [];
  const activeImageCount = activeImages.length;
  const activeImage = activeImages[activeImageIndex] ?? activeImages[0];

  useEffect(() => {
    if (!activeCampaign) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveCampaign(null);
      if (event.key === "ArrowLeft" && activeImageCount > 1) {
        event.preventDefault();
        setActiveImageIndex((current) => (current - 1 + activeImageCount) % activeImageCount);
      }
      if (event.key === "ArrowRight" && activeImageCount > 1) {
        event.preventDefault();
        setActiveImageIndex((current) => (current + 1) % activeImageCount);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeCampaign, activeImageCount]);

  function selectCategory(categoryId: PortfolioCategoryId) {
    setActiveCategory(categoryId);
    setVisibleCount(6);
  }

  return (
    <>
      <div className="portfolio-controls">
        <div className="portfolio-filters" role="group" aria-label="Filter campaigns by category">
          {availableCategories.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                className={`portfolio-filter ${isActive ? "is-active" : ""}`}
                aria-pressed={isActive}
                onClick={() => selectCategory(category.id as PortfolioCategoryId)}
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
              className={`portfolio-card ${index === 0 ? "portfolio-card--featured" : ""}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              transition={{ duration: 0.35 }}
            >
              <button
                type="button"
                className="portfolio-card-button"
                onClick={() => {
                  setActiveImageIndex(0);
                  setActiveCampaign(campaign);
                }}
                aria-label={`View ${campaign.title} campaign`}
              >
                <div className="portfolio-image-wrap">
                  <Image
                    src={campaign.imageUrl}
                    alt={campaign.imageAlt}
                    fill
                    sizes="(max-width: 760px) 90vw, 55vw"
                  />
                  <span className="portfolio-image-index">{String(index + 1).padStart(2, "0")}</span>
                  {(campaign.gallery?.length ?? 0) > 0 && (
                    <span className="portfolio-image-gallery-count">
                      {1 + (campaign.gallery?.length ?? 0)} PHOTOS
                    </span>
                  )}
                  <span className="portfolio-image-action"><ArrowUpRight size={20} /></span>
                </div>
                <div className="portfolio-card-meta">
                  <div>
                    {campaign.category !== "Needs category" && <span>{campaign.category}</span>}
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
          <button type="button" onClick={() => setVisibleCount((count) => count + 6)}>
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
              <button type="button" className="portfolio-lightbox-close" onClick={() => setActiveCampaign(null)} aria-label="Close campaign preview">
                <X size={21} />
              </button>
              <div className="portfolio-modal-image">
                <Image
                  key={activeImage?.imageUrl ?? activeCampaign.imageUrl}
                  src={activeImage?.imageUrl ?? activeCampaign.imageUrl}
                  alt={activeImage?.imageAlt ?? activeCampaign.imageAlt}
                  fill
                  sizes="(max-width: 760px) 95vw, 75vw"
                  priority
                />
                {activeImageCount > 1 && (
                  <>
                    <button
                      type="button"
                      className="portfolio-gallery-nav portfolio-gallery-nav--previous"
                      onClick={() => setActiveImageIndex((current) => (current - 1 + activeImageCount) % activeImageCount)}
                      aria-label="Show previous campaign image"
                    ><ChevronLeft size={23} /></button>
                    <button
                      type="button"
                      className="portfolio-gallery-nav portfolio-gallery-nav--next"
                      onClick={() => setActiveImageIndex((current) => (current + 1) % activeImageCount)}
                      aria-label="Show next campaign image"
                    ><ChevronRight size={23} /></button>
                    <span className="portfolio-gallery-counter">
                      {activeImageIndex + 1} / {activeImageCount}
                    </span>
                  </>
                )}
              </div>
              {activeImageCount > 1 && (
                <div className="portfolio-gallery-thumbnails" role="group" aria-label="Campaign images">
                  {activeImages.map((image, index) => (
                    <button
                      type="button"
                      key={image.imageUrl}
                      className={`portfolio-gallery-thumbnail ${index === activeImageIndex ? "is-active" : ""}`}
                      onClick={() => setActiveImageIndex(index)}
                      aria-label={`Show campaign image ${index + 1}`}
                      aria-pressed={index === activeImageIndex}
                    >
                      <Image src={image.imageUrl} alt="" fill sizes="88px" />
                    </button>
                  ))}
                </div>
              )}
              {activeImage?.caption && (
                <p className="portfolio-gallery-caption">{activeImage.caption}</p>
              )}
              <div className="portfolio-modal-details">
                <div>
                  {activeCampaign.category !== "Needs category" && <span>{activeCampaign.category}</span>}
                  <h3 id="portfolio-modal-title">{activeCampaign.title}</h3>
                  <p>{activeCampaign.format} · {activeCampaign.location}</p>
                </div>
                <button type="button" onClick={() => setActiveCampaign(null)} className="portfolio-modal-done">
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
