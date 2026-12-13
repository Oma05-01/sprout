
import { MongoClient } from "mongodb";

import {
  campaignCategories,
  serviceFamilies,
} from "../app/data/site-content.ts";

import { aboutContent } from "../app/data/about-content.ts";

import { PublicContentSchema } from "../lib/db/public-content-schema.ts";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;

if (!uri || !databaseName) {
  throw new Error("MONGODB_URI and MONGODB_DB must be configured.");
}

if (databaseName !== "sprout_pr") {
  throw new Error(`Refusing to migrate unexpected database: ${databaseName}`);
}

const content = PublicContentSchema.parse({
  homepage: {
    hero: {
      headingBefore: "Make your brand",
      headingHighlight: "impossible",
      headingAfter: "to ignore.",
      description:
        "From outdoor advertising and transit campaigns to digital marketing and brand activations, we bring strategy, creative thinking and execution together to help brands connect with people.",
      primaryCtaLabel: "Explore our work",
      secondaryCtaLabel: "Talk to Sprout",
      footnote:
        "IDEAS THAT MOVE PEOPLE Â· CAMPAIGNS THAT MOVE BRANDS",

      media: {
        primary: {
          campaignSlug: "rentall-shuttle",
          imageAlt: "RentAll branded shuttle advertising campaign",
          label: "ON THE MOVE",
        },
        secondary: {
          campaignSlug: "ile-iyan-keke",
          imageAlt: "Ile-iyan by Pods Keke activation campaign",
          label: "BRAND ACTIVATION",
        },
        stickerLines: ["MAKE", "SOME", "NOISE."],
        indexCurrent: "01",
        indexTotal: "03",
      },
    },

    tickerItems: [
      "OUTDOOR ADVERTISING",
      "BRAND ACTIVATIONS",
      "DIGITAL MARKETING",
      "BRANDING",
      "PUBLIC RELATIONS",
      "TRANSIT ADVERTISING",
    ],

    services: {
      kicker: "01 / WHAT WE DO",
      headingBefore: "Big picture.",
      headingEmphasis: "Bold execution.",
      description:
        "From the first idea to the final placement, we bring strategy, creativity and execution together to help brands connect with the right audiences.",
      families: serviceFamilies,
      footerStatement: "FOUR SERVICE FAMILIES. ONE CREATIVE APPROACH.",
      footerLinkLabel: "Discover everything we do",
    },

    portfolio: {
      kicker: "02 / THE SPROUT PORTFOLIO",
      headingBefore: "Campaigns out",
      headingEmphasis: "in the world.",
      description:
        "A look at the campaigns, placements and brand experiences we've brought to life. Explore the work by category.",
      categories: campaignCategories,
    },

    brands: {
      kicker: "03 / IN GOOD COMPANY",
      headingBefore: "Brands we've",
      headingEmphasis: "worked with.",
      description:
        "We've worked with brands across different industries, helping take their messages closer to the people they serve.",
      footerFirst: "GOOD WORK IS BUILT TOGETHER.",
      footerSecond: "AND THERE'S MORE TO COME.",
    },

    statement: {
      label: "THE SPROUT WAY",
      headingBefore: "Good marketing doesn't just fill a space. It",
      headingEmphasis: "makes a mark.",
      linkLabel: "Get to know us",
    },

    contact: {
      kicker: "HAVE SOMETHING IN MIND?",
      headingBefore: "Let's put your",
      headingEmphasis: "brand out there.",
      description:
        "Have a campaign, a big idea or a brand that needs more visibility? Let's talk about it.",
      sideLabel: "LET'S START A CONVERSATION",
      sideDescription:
        "Every great campaign starts with an idea. Tell us yours.",
    },
  },

  about: {
    introduction: {
      label: aboutContent.introduction.label,
      headingBefore: "We help brands show up and",
      headingEmphasis: "stand out.",
      supportingText:
        "Creative thinking, strategic placement and meaningful brand experiences. We bring the pieces together to help brands connect with people.",
      paragraphs: aboutContent.introduction.paragraphs,
    },

    visualStrip: {
      primary: {
        campaignSlug: "billboard-campaign",
        imageAlt: "Sprout outdoor billboard campaign",
        label: "OUTDOOR ADVERTISING",
      },
      secondary: {
        campaignSlug: "rentall-shuttle",
        imageAlt: "RentAll branded shuttle campaign",
        label: "BRAND EXPERIENCES",
      },
    },

    founder: {
      kicker: "02 / ABOUT THE FOUNDER",
      headingBefore: "The person",
      headingEmphasis: "behind the vision.",
      name: aboutContent.founder.name,
      role: aboutContent.founder.role,
      introduction: aboutContent.founder.introduction,
      biography: aboutContent.founder.biography,
      signature: "Building ideas. Growing brands.",

      portrait: {
        imageUrl: null,
        imagePublicId: null,
        imageAlt: "Portrait of the Sprout PR founder",
        fallbackMonogram: "OO",
        placeholderLabel: "FOUNDER PORTRAIT",
        note: "OFFICIAL PHOTOGRAPH COMING SOON",
      },
    },

    purpose: {
      kicker: "03 / OUR PURPOSE",
      headingBefore: "What drives us.",
      headingEmphasis: "Where we're going.",
      missionLabel: "OUR MISSION",
      missionHeading: "Why we exist.",
      mission: aboutContent.mission,
      visionLabel: "OUR VISION",
      visionHeading: "Where we're going.",
      vision: aboutContent.vision,
    },

    services: {
      kicker: "04 / WHAT WE DO",
      headingBefore: "Everything your",
      headingEmphasis: "brand needs.",
      description:
        "Our capabilities bring strategy, creativity and execution together. Explore the different ways we help brands make their mark.",
    },

    difference: {
      kicker: "05 / THE SPROUT DIFFERENCE",
      headingBefore: "Why work",
      headingEmphasis: "with us?",
      description:
        "Great campaigns need more than good ideas. They need strategy, thoughtful execution and a team that understands what a brand wants to achieve.",
      reasons: aboutContent.reasons,
    },

    joinTeam: {
      label: aboutContent.joinTeam.label,
      heading: aboutContent.joinTeam.heading,
      description: aboutContent.joinTeam.description,
      supportingText: aboutContent.joinTeam.supportingText,
      interests: aboutContent.joinTeam.interests,
      emailSubject: aboutContent.joinTeam.emailSubject,
      floatingCtaLabel: "Work with us",
      buttonLabel: "Introduce yourself",
      note: "General expressions of interest are welcome.",
    },

    contact: {
      kicker: "READY TO MAKE SOMETHING HAPPEN?",
      headingBefore: "Let's grow",
      headingEmphasis: "something great.",
      description:
        "Have a brand, a campaign or an idea you'd like to explore. We'd love to hear from you.",
      ctaLabel: "Talk to Sprout",
      backLinkLabel: "Back to homepage",
    },
  },
});

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 10_000,
});

try {
  await client.connect();

  const db = client.db(databaseName);
  const settings = db.collection("site_settings");

  const existing = await settings.findOne({ key: "primary" });

  if (!existing) {
    throw new Error(
      "The primary site settings document does not exist. Run the original database seed first.",
    );
  }

  if (existing.content !== undefined && existing.content !== null) {
    console.log(
      JSON.stringify(
        {
          database: databaseName,
          result: "skipped",
          reason:
            "Structured public content already exists. No data was overwritten.",
        },
        null,
        2,
      ),
    );
  } else {
    const result = await settings.updateOne(
      {
        key: "primary",
        content: { $exists: false },
      },
      {
        $set: {
          content,
          updatedAt: new Date(),
        },
      },
    );

    if (result.modifiedCount !== 1) {
      throw new Error(
        "Content migration did not update exactly one settings document.",
      );
    }

    console.log(
      JSON.stringify(
        {
          database: databaseName,
          result: "migrated",
          homepageSections: Object.keys(content.homepage),
          aboutSections: Object.keys(content.about),
          serviceFamilies: content.homepage.services.families.length,
          campaignCategories: content.homepage.portfolio.categories.length,
          aboutParagraphs: content.about.introduction.paragraphs.length,
          founderBiographyParagraphs: content.about.founder.biography.length,
          reasons: content.about.difference.reasons.length,
          teamInterests: content.about.joinTeam.interests.length,
          existingSiteSettingsPreserved: [
            "site",
            "contact",
            "social",
          ],
        },
        null,
        2,
      ),
    );
  }
} catch (error) {
  console.error(
    "Public content migration failed:",
    error instanceof Error ? `${error.name}: ${error.message}` : error,
  );

  process.exitCode = 1;
} finally {
  await client.close();
}
