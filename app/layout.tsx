import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://sproutpragency.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sprout PR | Marketing, Advertising & Brand Experiences",
    template: "%s | Sprout PR",
  },
  description:
    "Sprout PR is a 360° marketing agency specialising in digital marketing, out-of-home advertising, brand activations and integrated marketing solutions.",
  applicationName: "Sprout PR",
  openGraph: {
    title: "Sprout PR | Ideas That Move Brands",
    description:
      "Creative thinking, strategic marketing and memorable brand experiences.",
    siteName: "Sprout PR",
    type: "website",
    locale: "en_NG",
  },
  twitter: {
    card: "summary",
    title: "Sprout PR",
    description: "Marketing, advertising and brand experiences.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-NG">
      <body>{children}</body>
    </html>
  );
}
