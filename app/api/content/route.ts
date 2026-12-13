import { NextResponse } from "next/server";
import { getPublicSiteContent } from "../../../lib/public-content";

export async function GET() {
  try {
    const content = await getPublicSiteContent();

    return NextResponse.json({
      ok: true,
      data: {
        campaigns: content.campaigns,
        brands: content.brands,
        siteSettings: {
          site: content.siteConfig,
          contact: content.contact,
          social: content.social,
          whatsappUrl: content.whatsappUrl,
        },
        content: content.content,
      },
    });
  } catch (error) {
    console.error(
      "Public content endpoint failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return NextResponse.json(
      { ok: false, error: "Unable to retrieve website content." },
      { status: 503 },
    );
  }
}
