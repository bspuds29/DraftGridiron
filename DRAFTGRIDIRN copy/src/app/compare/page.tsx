import { Metadata } from "next";
import CompareClient from "./CompareClient";

export const metadata: Metadata = {
  title: "Prospect Comparison Tool",
  description:
    "Compare any 2026 NFL Draft prospects head-to-head. Side-by-side college stats, combine measurables, composite grades, and player comps.",
  keywords: [
    "NFL Draft Prospect Comparison",
    "Compare NFL Draft Prospects",
    "NFL Draft Side By Side",
    "2026 NFL Draft",
  ],
  openGraph: {
    title: "NFL Draft Prospect Comparison | Draft Gridiron",
    description:
      "Compare 2026 NFL Draft prospects head-to-head — stats, measurables, grades, and comps.",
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
    title: "NFL Draft Prospect Comparison | Draft Gridiron",
    description:
      "Compare 2026 NFL Draft prospects head-to-head — stats, measurables, grades, and comps.",
    images: [
      "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
    ],
  },
};

export default function Page() {
  return <CompareClient />;
}
