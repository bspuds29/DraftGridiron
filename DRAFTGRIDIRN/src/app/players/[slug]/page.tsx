import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/metadata";
import { PLAYER_SLUGS, getPlayerPage } from "@/lib/player-pages";
import { TEAM_NAMES } from "@/lib/teams";
import ProspectProfile from "./ProspectProfile";

interface Props {
  params: Promise<{ slug: string }>;
}

// Every profile is known at build time, so unknown slugs are 404s.
export const dynamicParams = false;

export function generateStaticParams() {
  return PLAYER_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getPlayerPage((await params).slug);
  if (!page) return { title: "Prospect Not Found" };

  const { prospect, report, result } = page;
  const outcome = result
    ? `Drafted by the ${TEAM_NAMES[result.team]} in round ${result.round}, pick ${result.pick}.`
    : `Projected: ${prospect.round_projection ?? "TBD"}.`;
  return pageMetadata({
    title: `${prospect.name} | ${prospect.position} · ${prospect.school}`,
    description: report?.summary
      ? `${report.summary.slice(0, 155)}…`
      : `${prospect.draft_year} NFL Draft profile for ${prospect.name} (${prospect.position}, ${prospect.school}). Grade: ${prospect.composite_grade}. ${outcome}`,
    path: `/players/${prospect.slug}`,
    type: "profile",
  });
}

export default async function ProspectPage({ params }: Props) {
  const page = getPlayerPage((await params).slug);
  if (!page) notFound();
  return <ProspectProfile {...page} />;
}
