import { Metadata } from "next";
import ProspectsClient from "./ProspectsClient";

export const metadata: Metadata = {
  title: "2026 NFL Draft Prospect Database",
  description:
    "All 713 prospects in the 2026 NFL Draft ranked with composite grades, combine measurables, player comps, team fits, and scouting reports.",
  keywords: [
    "2026 NFL Draft Prospects",
    "NFL Draft Database",
    "NFL Draft Grades",
    "NFL Combine Measurables",
    "Draft Prospect Rankings",
  ],
  openGraph: {
    title: "2026 NFL Draft Prospect Database | Draft Gridiron",
    description:
      "All 713 prospects ranked with grades, measurables, player comps, and scouting reports.",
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
    title: "2026 NFL Draft Prospect Database | Draft Gridiron",
    description:
      "All 713 prospects in the 2026 NFL Draft ranked with grades, measurables, and scouting reports.",
    images: [
      "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
    ],
  },
};

export default function Page() {
  return <ProspectsClient />;
}
