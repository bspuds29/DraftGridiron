import type { Metadata } from "next";
import { notFound } from "next/navigation";
import cfbdStats from "@/lib/cfbd-stats.json";
import combineMatches from "@/lib/combine-matches.json";
import headshots from "@/lib/cfbd-headshots.json";
import { pageMetadata } from "@/lib/metadata";
import { SEED_PROSPECTS, getProspectBySlug } from "@/lib/prospects-data";
import { SCOUTING } from "@/lib/scouting-reports";
import { DRAFT_YEAR } from "@/lib/site";
import type { HistoricalMatch } from "./PastDraftComparisons";
import ProspectProfile from "./ProspectProfile";
import type { PlayerStats } from "./StatsTab";

interface Props {
  params: Promise<{ slug: string }>;
}

// Every profile is known at build time, so unknown slugs are 404s.
export const dynamicParams = false;

export function generateStaticParams() {
  return SEED_PROSPECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const prospect = getProspectBySlug((await params).slug);
  if (!prospect) return { title: "Prospect Not Found" };

  const summary = SCOUTING[prospect.id]?.summary;
  return pageMetadata({
    title: `${prospect.name} | ${prospect.position} · ${prospect.school}`,
    description: summary
      ? `${summary.slice(0, 155)}…`
      : `${DRAFT_YEAR} NFL Draft profile for ${prospect.name} (${prospect.position}, ${prospect.school}). Grade: ${prospect.composite_grade}. Projected: ${prospect.round_projection ?? "TBD"}.`,
    path: `/players/${prospect.slug}`,
    type: "profile",
  });
}

export default async function ProspectPage({ params }: Props) {
  const prospect = getProspectBySlug((await params).slug);
  if (!prospect) notFound();

  // Look up this player's records here so the full data sets stay on the server.
  const { id } = prospect;
  return (
    <ProspectProfile
      prospect={prospect}
      report={SCOUTING[id] ?? null}
      stats={(cfbdStats as unknown as Record<string, PlayerStats>)[id] ?? null}
      matches={(combineMatches as unknown as Record<string, HistoricalMatch[]>)[id] ?? []}
      headshot={(headshots as Record<string, string>)[id] ?? null}
    />
  );
}
