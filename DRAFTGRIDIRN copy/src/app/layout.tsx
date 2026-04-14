import type { Metadata } from "next";
import { Orbitron, Barlow_Condensed, Space_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import AnimatedGrid from "@/components/layout/AnimatedGrid";
import ScanlineOverlay from "@/components/layout/ScanlineOverlay";
import ThemeProvider from "@/components/layout/ThemeProvider";

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  weight: ["400", "600", "700", "800", "900"],
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  variable: "--font-barlow",
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  variable: "--font-space-mono",
  weight: ["400", "700"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://draftgridiron.vercel.app";
const OG_IMAGE = "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Draft Gridiron | 2026 NFL Draft Big Board & Analytics",
    template: "%s | Draft Gridiron",
  },
  description:
    "Draft Gridiron — 2026 NFL Draft big board with 713 ranked prospects, combine measurables, scouting reports, mock draft simulator, team needs, and advanced analytics.",
  keywords: [
    "2026 NFL Draft",
    "NFL Draft Big Board 2026",
    "NFL Draft Prospects 2026",
    "NFL Mock Draft 2026",
    "NFL Draft Rankings",
    "NFL Combine 2026",
    "NFL Draft Scouting Reports",
    "NFL Draft Team Needs",
    "NFL Draft Analytics",
    "Draft Gridiron",
  ],
  authors: [{ name: "Draft Gridiron" }],
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    siteName: "Draft Gridiron",
    url: SITE_URL,
    title: "Draft Gridiron | 2026 NFL Draft Big Board & Analytics",
    description:
      "713 ranked prospects, combine measurables, mock draft simulator, team needs matrix, and advanced analytics for the 2026 NFL Draft.",
    images: [{ url: OG_IMAGE, width: 512, height: 512, alt: "Draft Gridiron" }],
  },
  twitter: {
    card: "summary",
    site: "@DraftGridiron",
    title: "Draft Gridiron | 2026 NFL Draft Big Board & Analytics",
    description:
      "713 ranked prospects, mock draft simulator, combine measurables, and team needs for the 2026 NFL Draft.",
    images: [OG_IMAGE],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: OG_IMAGE, sizes: "512x512" },
    ],
    apple: OG_IMAGE,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${orbitron.variable} ${barlowCondensed.variable} ${spaceMono.variable}`}
    >
      <body style={{ background: "var(--bg)", color: "var(--text)" }}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": `${SITE_URL}/#website`,
                  url: SITE_URL,
                  name: "Draft Gridiron",
                  description:
                    "2026 NFL Draft big board, prospect profiles, mock draft simulator, team needs, and advanced analytics.",
                  potentialAction: {
                    "@type": "SearchAction",
                    target: {
                      "@type": "EntryPoint",
                      urlTemplate: `${SITE_URL}/players?q={search_term_string}`,
                    },
                    "query-input": "required name=search_term_string",
                  },
                },
                {
                  "@type": "Organization",
                  "@id": `${SITE_URL}/#organization`,
                  name: "Draft Gridiron",
                  url: SITE_URL,
                  logo: {
                    "@type": "ImageObject",
                    url: OG_IMAGE,
                  },
                  sameAs: ["https://twitter.com/DraftGridiron"],
                },
              ],
            }),
          }}
        />
        <ThemeProvider>
          <AnimatedGrid />
          <ScanlineOverlay />
          <Header />
          <main className="relative z-10">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
