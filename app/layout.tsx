import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sprout | Advertising & Promotions",
    template: "%s | Sprout",
  },
  description:
    "Sprout is a Lagos-based advertising and promotions agency working across outdoor advertising, brand activations, branding, public relations and marketing.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
