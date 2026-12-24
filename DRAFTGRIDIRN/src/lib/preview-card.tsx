/** The parts shared by the preview pictures that apps show beside a link. */
import { HEADSHOTS, resizedPhoto } from "./headshots";
import type { SharedPlayer } from "./shared-draft";
import { whiteContrast } from "./utils";

export const PREVIEW_DARK = "#050810";
export const PREVIEW_NEUTRAL = "#1b2640";
export const inkOn = (color: string) => (whiteContrast(color) < 3 ? "#0b1220" : "#ffffff");

/** The image as text, or null: one missing photo must not cost the whole preview. */
export async function load(url: string | undefined): Promise<string | null> {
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
export async function loadFonts() {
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

interface CardProps {
  number: number;
  /** Goes before the number when the card has room, such as "Pick". */
  word: string;
  player: SharedPlayer;
  photo: string | null;
  logo: string | null;
  color: string;
  width: number;
  height: number;
}

export function PreviewCard({ number, word, player: p, photo, logo, color, width, height }: CardProps) {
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
          <span style={{ fontFamily: "Orbitron", fontSize: wide ? 48 : 34 }}>{wide ? `${word} ${number}` : number}</span>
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

/** The player's photo, larger when only one card is shown. */
export const loadPhoto = ({ id }: SharedPlayer, alone = false) =>
  load(HEADSHOTS[id] && resizedPhoto(HEADSHOTS[id], alone ? 1100 : 600, alone ? 800 : 436));
