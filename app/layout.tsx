
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sprout PR | Marketing, Advertising & Brand Experiences",
    template: "%s | Sprout PR",
  },
  description:
    "Sprout PR is a 360° marketing agency specialising in digital marketing, out-of-home advertising, brand activations and integrated marketing solutions.",
  openGraph: {
    title: "Sprout PR | Ideas That Move Brands",
    description:
      "Creative thinking, strategic marketing and memorable brand experiences.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sprout PR",
    description:
      "Marketing, advertising and brand experiences.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
