import { ImageResponse } from "next/og";
import { inkOn, load, loadFonts, loadPhoto, PREVIEW_DARK as DARK, PREVIEW_NEUTRAL as NEUTRAL, PreviewCard } from "@/lib/preview-card";
import SCHOOL_COLORS from "@/lib/school-colors.json";
import { readSharedDraft, type SharedPick } from "@/lib/shared-draft";
import { DRAFT_YEAR, SITE_NAME } from "@/lib/site";
import { TEAMS } from "@/lib/teams";

export const alt = "A mock draft made on Draft Gridiron";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const HEADER = 190;
const GAP = 6;
const MAX_CARDS = 4;

const teamOf = (abbr: string) => TEAMS.find((t) => t.abbr === abbr);
const logoUrl = (abbr: string) => `https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500-dark/${abbr.toLowerCase()}.png&w=300&h=300`;

/** What apps show beside the link: the team, the grade and the first picks. */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const draft = readSharedDraft((await params).code);
  const mine = draft?.picks.filter((p) => draft.teams.includes(p.teamAbbr)) ?? [];
  const cards = (mine.length ? mine : draft?.picks ?? []).slice(0, MAX_CARDS);
  const width = (size.width - GAP * (cards.length - 1)) / Math.max(1, cards.length);
  const [fonts, mark, photos, logos] = await Promise.all([
    loadFonts(),
    load(draft?.team && logoUrl(draft.team.abbr)),
    Promise.all(cards.map(({ prospect }) => loadPhoto(prospect, cards.length === 1))),
    Promise.all(cards.map((p) => (draft?.team ? null : load(logoUrl(p.teamAbbr))))),
  ]);
  const field = draft?.team?.color ?? DARK;
  const length = draft && `${draft.rounds} ${draft.rounds === 1 ? "round" : "rounds"}`;
  // School colors for one team's draft, NFL colors when several teams are shown.
  const colorOf = (p: SharedPick) =>
    (draft?.team ? (SCHOOL_COLORS as Record<string, string>)[p.prospect.school] : teamOf(p.teamAbbr)?.color) ?? NEUTRAL;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: DARK, fontFamily: "Barlow Condensed", fontWeight: 700 }}>
        <div style={{ display: "flex", alignItems: "center", height: HEADER, padding: "0 40px", background: field, color: inkOn(field) }}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {mark && <img src={mark} width={150} height={150} style={{ marginRight: 28 }} />}
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
            <span style={{ fontFamily: "Orbitron", fontSize: draft?.team ? 50 : 62, lineHeight: 1.1 }}>{draft?.title ?? SITE_NAME}</span>
            <span style={{ fontSize: 36 }}>
              {draft ? `${draft.team ? `${DRAFT_YEAR} NFL Draft, ` : ""}${length}` : `${DRAFT_YEAR} NFL mock drafts`}
            </span>
          </div>
          {draft && !draft.grade && <span style={{ fontFamily: "Orbitron", fontSize: 30 }}>{SITE_NAME}</span>}
          {draft?.grade && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <span style={{ fontFamily: "Orbitron", fontSize: 76, lineHeight: 1 }}>{draft.grade}</span>
              <span style={{ fontSize: 30 }}>Draft grade</span>
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: GAP, marginTop: GAP }}>
          {cards.map((p, i) => (
            <PreviewCard key={p.pick} number={p.pick} word="Pick" player={p.prospect} photo={photos[i]} logo={logos[i]} color={colorOf(p)} width={width} height={size.height - HEADER - GAP} />
          ))}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
