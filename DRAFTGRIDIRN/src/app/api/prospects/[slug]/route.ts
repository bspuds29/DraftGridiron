import { NextRequest, NextResponse } from "next/server";
import { getProspectBySlug, getPercentilesByProspect } from "@/lib/prospects-data";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const prospect = getProspectBySlug(params.slug);

  if (!prospect) {
    return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
  }

  const percentiles = getPercentilesByProspect(prospect);

  return NextResponse.json({ data: prospect, percentiles });
}
