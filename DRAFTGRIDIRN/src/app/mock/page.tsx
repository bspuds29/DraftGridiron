import { Metadata } from "next";
import MockClient from "./MockClient";

export const metadata: Metadata = {
  title: "2026 NFL Mock Draft Simulator",
  description:
    "Simulate the 2026 NFL Draft. Make picks for all 32 teams across 7 rounds, fill team needs, and build your ideal mock draft scenario.",
  keywords: [
    "2026 NFL Mock Draft",
    "NFL Mock Draft Simulator",
    "NFL Draft Simulator 2026",
    "Mock Draft 2026",
  ],
  openGraph: {
    title: "2026 NFL Mock Draft Simulator | Draft Gridiron",
    description:
      "Simulate the full 2026 NFL Draft — pick for every team, fill needs, and build your ideal scenario.",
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
    title: "2026 NFL Mock Draft Simulator | Draft Gridiron",
    description:
      "Simulate the full 2026 NFL Draft — pick for every team and build your ideal scenario.",
    images: [
      "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
    ],
  },
};

export default function Page() {
  return <MockClient />;
}
