import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProspectBySlug } from "@/lib/prospects-data";
import ProspectProfile from "./ProspectProfile";

interface Props {
  params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const prospect = getProspectBySlug(params.slug);
  if (!prospect) return { title: "Prospect Not Found" };

  const title = `${prospect.name} | ${prospect.position} · ${prospect.school}`;
  const description = prospect.summary
    ? `${prospect.summary.slice(0, 155)}…`
    : `2026 NFL Draft profile for ${prospect.name} (${prospect.position}, ${prospect.school}). Grade: ${prospect.composite_grade}. Projected: ${prospect.round_projection ?? "TBD"}.`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Draft Gridiron`,
      description,
      type: "profile",
      images: [
        {
          url: "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
          width: 512,
          height: 512,
          alt: prospect.name,
        },
      ],
    },
    twitter: {
      card: "summary",
      title: `${title} | Draft Gridiron`,
      description,
      images: [
        "https://i.ibb.co/5hkvXGZr/Modern-DG-logo-with-gradient-colors.png",
      ],
    },
  };
}

export default function ProspectPage({ params }: Props) {
  const prospect = getProspectBySlug(params.slug);
  if (!prospect) notFound();

  return <ProspectProfile prospect={prospect} />;
}
