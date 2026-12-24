import { SCOUTING } from "@/lib/scouting-reports";

/**
 * One prospect's scouting report as a static file. The full report set is over
 * 1 MB, so client pages fetch the single report they need instead of bundling it.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(SCOUTING).map((id) => ({ id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return Response.json(SCOUTING[id]);
}
