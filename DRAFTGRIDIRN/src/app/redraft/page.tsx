import { pageMetadata } from "@/lib/metadata";
import { DRAFT_YEAR } from "@/lib/site";
import RedraftClient from "./RedraftClient";

export const metadata = pageMetadata({
  title: "Historical NFL Draft Redraft",
  description:
    "Redraft NFL Draft classes from 2016 to 2025 using current player values. How would history look if teams picked with what we know today?",
  path: "/redraft",
  keywords: [
    "NFL Draft Redraft",
    "Historical NFL Draft",
    "Redraft NFL Class",
    "NFL Draft History",
    `${DRAFT_YEAR} NFL Draft`,
  ],
});

export default function Page() {
  return <RedraftClient />;
}
