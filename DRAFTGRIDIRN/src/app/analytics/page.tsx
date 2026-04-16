import { Metadata } from "next";
import AnalyticsClient from "./AnalyticsClient";

export const metadata: Metadata = {
  title: "2026 NFL Draft Analytics",
  description:
    "Advanced 2026 NFL Draft analytics — positional scarcity heat maps, athletic testing rankings, combine leaders, and class-wide insights.",
  keywords: [
    "NFL Draft Analytics 2026",
    "NFL Draft Positional Scarcity",
    "NFL Combine Leaders 2026",
    "NFL Draft Class Analysis",
  ],
  openGraph: {
    title: "2026 NFL Draft Analytics | Draft Gridiron",
    description:
      "Positional scarcity, athletic rankings, combine leaders, and class-wide insights for the 2026 NFL Draft.",
    type: "website",
    images: [
      {
        url: "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
        width: 512,
        height: 512,
        alt: "Draft Gridiron",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "2026 NFL Draft Analytics | Draft Gridiron",
    description:
      "Positional scarcity, athletic rankings, and combine leaders for the 2026 NFL Draft.",
    images: [
      "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
    ],
  },
};

export default function Page() {
  return <AnalyticsClient />;
}
