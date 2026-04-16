import { Metadata } from "next";
import TeamsClient from "./TeamsClient";

export const metadata: Metadata = {
  title: "2026 NFL Draft Team Needs",
  description:
    "2026 NFL Draft team needs matrix for all 32 NFL teams. See critical and high positional needs by conference and division heading into draft day.",
  keywords: [
    "NFL Draft Team Needs 2026",
    "NFL Team Needs Matrix",
    "32 NFL Teams Draft Needs",
    "NFL Draft 2026",
  ],
  openGraph: {
    title: "2026 NFL Draft Team Needs Matrix | Draft Gridiron",
    description:
      "Critical and high positional needs for all 32 NFL teams heading into the 2026 draft.",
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
    title: "2026 NFL Draft Team Needs Matrix | Draft Gridiron",
    description:
      "Critical and high positional needs for all 32 NFL teams heading into the 2026 draft.",
    images: [
      "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
    ],
  },
};

export default function Page() {
  return <TeamsClient />;
}
