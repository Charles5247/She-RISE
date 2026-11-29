import type { Metadata, Viewport } from "next";
import { bricolage, inter, plexMono } from "@/lib/fonts";
import { PortalPreferences } from "@/components/PortalPreferences";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { SponsorBoard } from "@/components/SponsorBoard";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.sherisetracka.com"),
  title: {
    default: "SheRISE | A place to rise. A path forward.",
    template: "%s | SheRISE",
  },
  description:
    "SheRISE connects women in Nigeria with trauma-informed support, practical skills, mentorship, and opportunities to rebuild their lives and livelihoods.",
  applicationName: "SheRISE",
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "SheRISE",
    title: "SheRISE | A place to rise. A path forward.",
    description: "Healing, practical skills, and opportunity for women rebuilding their lives and livelihoods in Nigeria.",
    url: "/",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "SheRISE — A place to rise. A path forward." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SheRISE | A place to rise. A path forward.",
    description: "Healing, practical skills, and opportunity for women rebuilding their lives and livelihoods in Nigeria.",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/apple-icon",
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2A0E2E",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${inter.variable} ${plexMono.variable} h-full`}
    >
      <body className="min-h-full">
        <SponsorBoard />
        <LanguageProvider>
          <PortalPreferences />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
