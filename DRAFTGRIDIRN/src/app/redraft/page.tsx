import { Metadata } from "next";
import RedraftClient from "./RedraftClient";

export const metadata: Metadata = {
  title: "Historical NFL Draft Redraft",
  description:
    "Redraft NFL Draft classes from 2015 to the present using current player values. How would history look if teams picked with what we know today?",
  keywords: [
    "NFL Draft Redraft",
    "Historical NFL Draft",
    "Redraft NFL Class",
    "NFL Draft History",
    "2026 NFL Draft",
  ],
  openGraph: {
    title: "Historical NFL Draft Redraft | Draft Gridiron",
    description:
      "Redraft NFL classes from 2015–present using current player values. See how history would look with hindsight.",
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
    title: "Historical NFL Draft Redraft | Draft Gridiron",
    description:
      "Redraft NFL classes from 2015–present using current player values.",
    images: [
      "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
    ],
  },
};

export default function Page() {
  return <RedraftClient />;
}
