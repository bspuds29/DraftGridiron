import { ImageResponse } from "next/og";
import { HEADSHOTS, resizedPhoto } from "@/lib/headshots";
import SCHOOL_COLORS from "@/lib/school-colors.json";
import { readSharedDraft, type SharedPick } from "@/lib/shared-draft";
import { DRAFT_YEAR, SITE_NAME } from "@/lib/site";
import { TEAMS } from "@/lib/teams";
import { whiteContrast } from "@/lib/utils";

export const alt = "A mock draft made on Draft Gridiron";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const DARK = "#050810";
const NEUTRAL = "#1b2640";
const HEADER = 190;
const GAP = 6;
const MAX_CARDS = 4;

const inkOn = (color: string) => (whiteContrast(color) < 3 ? "#0b1220" : "#ffffff");
const teamOf = (abbr: string) => TEAMS.find((t) => t.abbr === abbr);
const logoUrl = (abbr: string) => `https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500-dark/${abbr.toLowerCase()}.png&w=300&h=300`;

/** The image as text, or null: one missing photo must not cost the whole preview. */
async function load(url: string | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "image/png";
    return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

const FONTS = [["Orbitron", 900], ["Barlow Condensed", 700]] as const;

/** The site's own typefaces. Google answers with the format this needs when no browser is asking. */
async function loadFonts() {
  const fonts = await Promise.all(FONTS.map(async ([name, weight]) => {
    try {
      const signal = AbortSignal.timeout(4000);
      const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${name.replaceAll(" ", "+")}:wght@${weight}`, { signal })).text();
      const url = css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf/)?.[0];
      return url ? [{ name, weight, data: await (await fetch(url, { signal })).arrayBuffer() }] : [];
    } catch {
      return [];
    }
  }));
  return fonts.flat();
}

function Card({ pick, photo, logo, color, width, height }: { pick: SharedPick; photo: string | null; logo: string | null; color: string; width: number; height: number }) {
  const p = pick.prospect;
  const [first, ...rest] = p.name.split(" ");
  const wide = width > 800;
  const last = rest.join(" ");
  const photoWidth = Math.min(wide ? 560 : 400, width);
  // Long last names shrink to stay on one line.
  const lastSize = wide ? 104 : Math.min(58, (width - 40) / (last.length * 0.42));
  return (
    <div style={{ display: "flex", position: "relative", width, height, background: color, color: inkOn(color), overflow: "hidden" }}>
      {photo && (
        // eslint-disable-next-line jsx-a11y/alt-text
        <img src={photo} width={photoWidth} height={photoWidth * 0.727} style={{ position: "absolute", bottom: 0, left: wide ? width - photoWidth - 30 : (width - photoWidth) / 2 }} />
      )}
      <div style={{ display: "flex", flexDirection: "column", padding: wide ? "44px 48px" : "14px 20px", width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: wide ? 60 : 54 }}>
          <span style={{ fontFamily: "Orbitron", fontSize: wide ? 48 : 34 }}>{wide ? `Pick ${pick.pick}` : pick.pick}</span>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {logo && <img src={logo} width={54} height={54} />}
        </div>
        <span style={{ fontSize: wide ? 60 : 34, lineHeight: 1, marginTop: wide ? 28 : 6 }}>{first}</span>
        <span style={{ fontSize: lastSize, lineHeight: 1 }}>{last}</span>
        <span style={{ fontSize: wide ? 40 : 26, lineHeight: 1.1, marginTop: 4 }}>{p.position}, {p.school}</span>
      </div>
    </div>
  );
}

/** What apps show beside the link: the team, the grade and the first picks. */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const draft = readSharedDraft((await params).code);
  const mine = draft?.picks.filter((p) => draft.teams.includes(p.teamAbbr)) ?? [];
  const cards = (mine.length ? mine : draft?.picks ?? []).slice(0, MAX_CARDS);
  const width = (size.width - GAP * (cards.length - 1)) / Math.max(1, cards.length);
  const [fonts, mark, photos, logos] = await Promise.all([
    loadFonts(),
    load(draft?.team && logoUrl(draft.team.abbr)),
    Promise.all(cards.map(({ prospect }) => load(HEADSHOTS[prospect.id] && resizedPhoto(HEADSHOTS[prospect.id], cards.length === 1 ? 1100 : 600, cards.length === 1 ? 800 : 436)))),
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
            <Card key={p.pick} pick={p} photo={photos[i]} logo={logos[i]} color={colorOf(p)} width={width} height={size.height - HEADER - GAP} />
          ))}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
