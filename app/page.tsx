import type { Metadata } from "next";
import { getPublicSiteContent } from "../lib/public-content";
import { HomePageClient } from "./home-page-client";

export const metadata: Metadata = {
  title: "Home",
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

export default async function Home() {
  const data = await getPublicSiteContent();

  return <HomePageClient data={data} />;
}
