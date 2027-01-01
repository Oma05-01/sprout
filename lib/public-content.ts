import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getDb } from "./mongodb";
import {
  BrandSchema,
  CampaignSchema,
  SiteSettingsSchema,
} from "./db/schemas";
import { PublicContentSchema } from "./db/public-content-schema";
import { PUBLIC_CONTENT_CACHE_TAG } from "./content-tags";
import { normalizeCampaignTaxonomy, PUBLIC_PORTFOLIO_CATEGORIES } from "./campaign-taxonomy";

export async function getPublicSiteContent() {
  "use cache";

  cacheLife("hours");
  cacheTag(PUBLIC_CONTENT_CACHE_TAG);

  const db = await getDb();

  const [settingsRecord, campaignRecords, brandRecords] =
    await Promise.all([
      db.collection("site_settings").findOne(
        { key: "primary" },
        { projection: { _id: 0 } },
      ),
      db.collection("campaigns")
        .find(
          { status: "published" },
          { projection: { _id: 0 } },
        )
        .sort({ displayOrder: 1, createdAt: -1 })
        .toArray(),
      db.collection("brands")
        .find(
          { status: "published" },
          { projection: { _id: 0 } },
        )
        .sort({ displayOrder: 1, name: 1 })
        .toArray(),
    ]);

  if (!settingsRecord) {
    throw new Error("Primary site settings have not been configured.");
  }

  const settings = SiteSettingsSchema.parse(settingsRecord);

  if (!settings.content) {
    throw new Error("Public website content has not been migrated.");
  }

  const content = PublicContentSchema.parse(settings.content);
  // Always expose the current public taxonomy, even before the one-time
  // database migration has rewritten the stored site_settings document.
  content.homepage.portfolio.categories = [...PUBLIC_PORTFOLIO_CATEGORIES];

  // Strip legacy numeric section prefixes while older site_settings records are
  // being updated. This keeps the public presentation consistent immediately.
  const stripSectionPrefix = (label: string) =>
    label.replace(/^\s*\d{1,3}\s*\/\s*/, "").trim();

  content.homepage.services.kicker = stripSectionPrefix(
    content.homepage.services.kicker,
  );
  content.homepage.portfolio.kicker = stripSectionPrefix(
    content.homepage.portfolio.kicker,
  );
  content.homepage.brands.kicker = stripSectionPrefix(
    content.homepage.brands.kicker,
  );
  content.about.founder.kicker = stripSectionPrefix(
    content.about.founder.kicker,
  );
  content.about.purpose.kicker = stripSectionPrefix(
    content.about.purpose.kicker,
  );
  content.about.services.kicker = stripSectionPrefix(
    content.about.services.kicker,
  );
  content.about.difference.kicker = stripSectionPrefix(
    content.about.difference.kicker,
  );

  // Keep upload-only Cloudinary metadata in MongoDB and the admin API, not in public page props.
  const publicContent = {
    ...content,
    homepage: {
      ...content.homepage,
      hero: {
        ...content.homepage.hero,
        media: {
          ...content.homepage.hero.media,
          primary: {
            campaignSlug: content.homepage.hero.media.primary.campaignSlug,
            imageUrl: content.homepage.hero.media.primary.imageUrl ?? null,
            imageAlt: content.homepage.hero.media.primary.imageAlt,
            label: content.homepage.hero.media.primary.label,
          },
          secondary: {
            campaignSlug: content.homepage.hero.media.secondary.campaignSlug,
            imageUrl: content.homepage.hero.media.secondary.imageUrl ?? null,
            imageAlt: content.homepage.hero.media.secondary.imageAlt,
            label: content.homepage.hero.media.secondary.label,
          },
        },
      },
    },
    about: {
      ...content.about,
      founder: {
        ...content.about.founder,
        portrait: {
          imageUrl: content.about.founder.portrait.imageUrl,
          imageAlt: content.about.founder.portrait.imageAlt,
          images: (
            content.about.founder.portrait.images ??
            (content.about.founder.portrait.imageUrl
              ? [{
                  imageUrl: content.about.founder.portrait.imageUrl,
                  imageAlt: content.about.founder.portrait.imageAlt,
                }]
              : [])
          ).map((image) => ({
            imageUrl: image.imageUrl,
            imageAlt: image.imageAlt,
          })),
          fallbackMonogram: content.about.founder.portrait.fallbackMonogram,
          placeholderLabel: content.about.founder.portrait.placeholderLabel,
          note: content.about.founder.portrait.note,
        },
      },
    },
  };
  const campaigns = CampaignSchema.array().parse(campaignRecords);
  const brands = BrandSchema.array()
    .parse(brandRecords)
    .filter((brand) => brand.slug !== "betpawa");

  const whatsappUrl =
    `https://wa.me/${settings.contact.phoneE164}` +
    `?text=${encodeURIComponent(settings.contact.whatsappMessage)}`;

  return {
    siteConfig: settings.site,
    contact: settings.contact,
    social: settings.social,
    whatsappUrl,
    content: publicContent,
    campaigns: campaigns.map((campaign) => {
      const taxonomy = normalizeCampaignTaxonomy(campaign);

      return {
        id: campaign.slug,
        slug: campaign.slug,
        title: campaign.title,
        categoryId: taxonomy.categoryIds[0],
        categoryIds: taxonomy.categoryIds,
        category: taxonomy.category,
        format: taxonomy.formats.join(" · "),
        formats: taxonomy.formats,
        location: taxonomy.locations.join(" · "),
        locations: taxonomy.locations,
        image: campaign.imageUrl,
        imageUrl: campaign.imageUrl,
        imageAlt: campaign.imageAlt,
        gallery: (campaign.gallery ?? []).map((image) => ({
          imageUrl: image.imageUrl,
          imageAlt: image.imageAlt,
          caption: image.caption ?? "",
        })),
        layout: campaign.layout,
        className:
          campaign.layout === "wide" ? "campaign-card--wide" : "",
        displayOrder: campaign.displayOrder,
      };
    }),
    brands: brands.map((brand) => ({
      id: brand.slug,
      slug: brand.slug,
      name: brand.name,
      logoUrl: brand.logoUrl,
      websiteUrl: brand.websiteUrl,
      displayOrder: brand.displayOrder,
    })),
  };
}

export type PublicSiteContent = Awaited<
  ReturnType<typeof getPublicSiteContent>
>;
