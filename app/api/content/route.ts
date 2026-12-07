
import { NextResponse } from "next/server";
import { getDb } from "../../../lib/mongodb";
import {
  CampaignSchema,
  BrandSchema,
  SiteSettingsSchema,
} from "../../../lib/db/schemas";

export async function GET() {
  try {
    const db = await getDb();

    const [campaignRecords, brandRecords, settingsRecord] =
      await Promise.all([
        db
          .collection("campaigns")
          .find(
            { status: "published" },
            { projection: { _id: 0 } },
          )
          .sort({ displayOrder: 1 })
          .toArray(),

        db
          .collection("brands")
          .find(
            { status: "published" },
            { projection: { _id: 0 } },
          )
          .sort({ displayOrder: 1 })
          .toArray(),

        db.collection("site_settings").findOne(
          { key: "primary" },
          { projection: { _id: 0, content: 0 } },
        ),
      ]);

    // Validate database records before returning public content.
    const campaigns = CampaignSchema.array().parse(campaignRecords);
    const brands = BrandSchema.array().parse(brandRecords);

    const settings = settingsRecord
      ? SiteSettingsSchema.parse(settingsRecord)
      : null;

    // Only expose fields intended for the public website.
    const publicSettings = settings
      ? {
          site: settings.site,
          contact: settings.contact,
          social: settings.social,
        }
      : null;

    return NextResponse.json({
      ok: true,
      data: {
      campaigns: campaigns.map((campaign) => ({
        slug: campaign.slug,
        title: campaign.title,
        categoryId: campaign.categoryId,
        category: campaign.category,
        format: campaign.format,
        location: campaign.location,
        imageUrl: campaign.imageUrl,
        imageAlt: campaign.imageAlt,
        layout: campaign.layout,
        displayOrder: campaign.displayOrder,
      })),
      brands: brands.map((brand) => ({
        slug: brand.slug,
        name: brand.name,
        logoUrl: brand.logoUrl,
        websiteUrl: brand.websiteUrl,
        displayOrder: brand.displayOrder,
      })),
      siteSettings: publicSettings,
    },
    });
  } catch (error) {
    console.error(
      "Public content endpoint failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return NextResponse.json(
      {
        ok: false,
        error: "Unable to retrieve website content.",
      },
      { status: 503 },
    );
  }
}
