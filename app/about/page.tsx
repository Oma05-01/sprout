import type { Metadata } from "next";
import { getPublicSiteContent } from "../../lib/public-content";
import { AboutPageClient } from "./about-page-client";

export const metadata: Metadata = {
  title: "About Sprout",
  description:
    "Meet Sprout PR, a Lagos-based marketing and advertising agency building brand visibility through outdoor advertising, creative campaigns and brand experiences.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Sprout PR | Marketing & Advertising",
    url: "/about",
  },
};

export default async function AboutPage() {
  const data = await getPublicSiteContent();
  return <AboutPageClient data={data} />;
}
