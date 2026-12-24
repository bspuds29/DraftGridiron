import { ImageResponse } from "next/og";
import { inkOn, loadFonts, loadPhoto, PREVIEW_DARK, PREVIEW_NEUTRAL, PreviewCard } from "@/lib/preview-card";
import SCHOOL_COLORS from "@/lib/school-colors.json";
import { readSharedBoard } from "@/lib/shared-board";
import { DRAFT_YEAR, SITE_NAME } from "@/lib/site";

export const alt = "A big board made on Draft Gridiron";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FIELD = "#14305c";
const HEADER = 190;
const GAP = 6;
const CARDS = 4;

/** What apps show beside the link: the boldest pick and the top of the board. */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const board = readSharedBoard((await params).code);
  const cards = board?.players.slice(0, CARDS) ?? [];
  const width = (size.width - GAP * (cards.length - 1)) / Math.max(1, cards.length);
  const [fonts, photos] = await Promise.all([loadFonts(), Promise.all(cards.map((p) => loadPhoto(p, cards.length === 1)))]);
  const bold = board?.bold[0];
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: PREVIEW_DARK, fontFamily: "Barlow Condensed", fontWeight: 700 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", height: HEADER, padding: "0 40px", background: FIELD, color: inkOn(FIELD) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "Orbitron", fontSize: 58, lineHeight: 1.15 }}>{board ? `${DRAFT_YEAR} big board` : SITE_NAME}</span>
            {board && <span style={{ fontFamily: "Orbitron", fontSize: 30 }}>{SITE_NAME}</span>}
          </div>
          <span style={{ fontSize: 38 }}>
            {bold ? `${bold.player.name} at #${bold.place}, ${bold.gap} than the consensus` : `${DRAFT_YEAR} NFL Draft`}
          </span>
        </div>
        <div style={{ display: "flex", gap: GAP, marginTop: GAP }}>
          {cards.map((p, i) => (
            <PreviewCard
              key={p.id}
              number={i + 1}
              word="Number"
              player={p}
              photo={photos[i]}
              logo={null}
              color={(SCHOOL_COLORS as Record<string, string>)[p.school] ?? PREVIEW_NEUTRAL}
              width={width}
              height={size.height - HEADER - GAP}
            />
          ))}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
