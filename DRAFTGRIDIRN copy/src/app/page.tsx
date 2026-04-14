import { Metadata } from "next";
import BigBoardClient from "./BigBoardClient";

export const metadata: Metadata = {
  title: "2026 NFL Draft Big Board",
  description:
    "Explore all 713 prospects in the 2026 NFL Draft. Build custom big boards, drag to reorder, import/export CSV, and analyze advanced metrics.",
  keywords: [
    "2026 NFL Draft Big Board",
    "NFL Draft Rankings",
    "NFL Draft Prospects 2026",
    "Draft Gridiron",
    "NFL Draft Analytics",
  ],
  openGraph: {
    title: "2026 NFL Draft Big Board | Draft Gridiron",
    description:
      "Explore all 713 prospects in the 2026 NFL Draft. Custom big boards, grades, scouting reports, and advanced analytics.",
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
    title: "2026 NFL Draft Big Board | Draft Gridiron",
    description:
      "Explore all 713 prospects in the 2026 NFL Draft. Custom big boards, grades, and advanced analytics.",
    images: [
      "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
    ],
  },
};

export default function Page() {
  return <BigBoardClient />;
}
