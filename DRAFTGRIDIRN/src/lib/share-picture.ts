import { HEADSHOTS, resizedPhoto } from "./headshots";
import SCHOOL_COLORS from "./school-colors.json";
import type { Team } from "./teams";
import { whiteContrast } from "./utils";
import type { Prospect } from "@/types";

/** One player on a picture: a band in the school's color, or in the team's. */
export interface PictureRow {
  /** Place on a board, or the number of the pick. */
  number: number;
  player: Prospect;
  /** The team that picked the player, where the picture shows more than one. */
  team?: Team;
  /** Color the band for the team, not the school. */
  teamBand?: boolean;
  grade?: { text: string; color: string };
  outlined?: boolean;
}

export interface Picture {
  title: string;
  subtitle: string;
  /** Puts the team's color and logo at the top. */
  team?: Team;
  grade?: string;
  /** The numbers are picks, not places on a board. */
  picks?: boolean;
  rows: PictureRow[];
}

/** 4:5, the tallest shape X shows without cropping. Drawn larger so text stays sharp. */
const WIDTH = 1080;
const HEIGHT = 1350;
const SCALE = 1.5;
const HEADER = 196;
const FOOTER = 78;
const GAP = 4;
const PHOTO_SHAPE = 436 / 600;

const DARK = "#050810";
const LIGHT_INK = "#ffffff";
const DARK_INK = "#0b1220";
const NEUTRAL = "#1b2640";
const ACCENT = "#00e5ff";
const GOLD = "#ffd700";

const inkOn = (color: string) => (whiteContrast(color) < 3 ? DARK_INK : LIGHT_INK);
const schoolColor = (school: string) => (SCHOOL_COLORS as Record<string, string>)[school] ?? NEUTRAL;
const logoUrl = (team: Team, size: number) =>
  `https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500-dark/${team.abbr.toLowerCase()}.png&w=${size}&h=${size}`;

/** The image, or null when it cannot be loaded: a missing photo must not cost the whole picture. */
function load(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    // Without this the browser refuses to turn the drawing into a file.
    image.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 10_000);
    const finish = (result: HTMLImageElement | null) => { clearTimeout(timer); resolve(result); };
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = url;
  });
}

type Face = "heading" | "text";

class Painter {
  constructor(readonly ctx: CanvasRenderingContext2D, private readonly families: Record<Face, string>) {}

  font(face: Face, weight: number, size: number) {
    this.ctx.font = `${weight} ${size}px ${this.families[face]}`;
  }

  /** The size, or a smaller one, at which the line is no wider than `max`. */
  fit(line: string, size: number, max: number, face: Face = "text", weight = 700) {
    this.font(face, weight, size);
    return Math.min(size, (size * max) / this.ctx.measureText(line).width);
  }

  /** Writes a line, smaller if it would be wider than `max`. */
  text(line: string, x: number, y: number, o: { face?: Face; weight?: number; size: number; max?: number; color: string; align?: CanvasTextAlign }) {
    const { face = "text", weight = 700, max = Infinity } = o;
    this.font(face, weight, this.fit(line, o.size, max, face, weight));
    this.ctx.fillStyle = o.color;
    this.ctx.textAlign = o.align ?? "left";
    this.ctx.fillText(line, x, y);
  }

  /** Draws an image inside a box without changing its shape, resting on the bottom edge. */
  image(image: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
    const [iw, ih] = [image.naturalWidth * scale, image.naturalHeight * scale];
    this.ctx.drawImage(image, x + (w - iw) / 2, y + h - ih, iw, ih);
  }

  photo(photo: HTMLImageElement | null, player: Prospect, x: number, y: number, w: number, h: number, ink: string) {
    if (photo) return this.image(photo, x, y, w, h);
    const initials = player.name.split(" ").map((n) => n[0]).join("").slice(0, 2);
    this.text(initials, x + w / 2, y + h * 0.68, { size: h * 0.5, color: ink, align: "center" });
  }

  /** The grade sits on its own dark box, so its color reads on every band. */
  grade({ text, color }: { text: string; color: string }, right: number, middle: number, size: number) {
    const w = size * 2.1;
    const h = size * 1.6;
    this.ctx.fillStyle = DARK;
    this.ctx.beginPath();
    this.ctx.roundRect(right - w, middle - h / 2, w, h, size * 0.25);
    this.ctx.fill();
    this.text(text, right - w / 2, middle + size * 0.36, { face: "heading", weight: 800, size, max: w * 0.86, color, align: "center" });
    return w;
  }
}

const detailOf = (p: Prospect) => `${p.position}, ${p.school}`;

/** A single pick gets the whole space. */
function drawOnly(p: Painter, row: PictureRow, photo: HTMLImageElement | null, ink: string, y: number, h: number, label: string) {
  p.text(label, 48, y + 128, { face: "heading", weight: 800, size: 84, color: ink });
  if (row.grade) p.grade(row.grade, WIDTH - 48, y + 98, 72);
  p.text(row.player.name, 48, y + 252, { size: 116, max: WIDTH - 96, color: ink });
  p.text(detailOf(row.player), 48, y + 316, { weight: 600, size: 50, max: WIDTH - 96, color: ink });
  p.photo(photo, row.player, 60, y + 346, WIDTH - 120, h - 346, ink);
}

/** Full-width band: number, photo, name, grade. */
function drawWide(p: Painter, row: PictureRow, photo: HTMLImageElement | null, logo: HTMLImageElement | null, ink: string, y: number, h: number) {
  const middle = y + h / 2;
  const number = Math.min(58, h * 0.46);
  p.text(String(row.number), 88, middle + number * 0.36, { face: "heading", weight: 800, size: number, max: 120, color: ink, align: "center" });

  let x = 164;
  if (logo) {
    const size = Math.min(110, h * 0.72);
    p.image(logo, x, middle - size / 2, size, size);
    x += size + 16;
  }
  const photoW = Math.min(480, (h - 6) / PHOTO_SHAPE);
  p.photo(photo, row.player, x, y + 6, photoW, h - 6, ink);
  x += photoW + 24;

  let right = WIDTH - 36;
  if (row.grade) right -= p.grade(row.grade, right, middle, Math.min(56, h * 0.42)) + 24;

  const max = right - x;
  const [first, ...rest] = row.player.name.split(" ");
  // A tall band has room for the name in two lines, which can then be larger.
  if (h >= 250) {
    const last = rest.join(" ");
    const size = Math.min(p.fit(first, Math.min(96, h * 0.25), max), p.fit(last, Math.min(96, h * 0.25), max));
    p.text(first, x, middle - size * 0.25, { size, max, color: ink });
    p.text(last, x, middle + size * 0.72, { size, max, color: ink });
    p.text(detailOf(row.player), x, middle + size * 1.38, { weight: 600, size: size * 0.5, max, color: ink });
  } else {
    const size = Math.min(70, h * 0.44);
    p.text(row.player.name, x, middle + size * 0.08, { size, max, color: ink });
    p.text(detailOf(row.player), x, middle + size * 0.72, { weight: 600, size: size * 0.58, max, color: ink });
  }
}

/** Half-width band: the photo moves to the end, so the names line up. */
function drawNarrow(p: Painter, row: PictureRow, photo: HTMLImageElement | null, logo: HTMLImageElement | null, ink: string, x: number, y: number, w: number, h: number) {
  const middle = y + h / 2;
  p.text(String(row.number), x + 36, middle + 10, { face: "heading", weight: 800, size: 28, max: 58, color: ink, align: "center" });
  let left = x + 72;
  if (logo) {
    const size = Math.min(56, h * 0.82);
    p.image(logo, left, middle - size / 2, size, size);
    left += size + 12;
  }
  const photoW = Math.min(116, (h - 3) / PHOTO_SHAPE);
  let right = x + w - 8 - photoW;
  p.photo(photo, row.player, right, y + 3, photoW, h - 3, ink);
  right -= 6;
  if (row.grade) right -= p.grade(row.grade, right, middle, 24) + 8;
  const size = Math.min(38, h * 0.5);
  p.text(row.player.name, left, middle - size * 0.02, { size, max: right - left, color: ink });
  p.text(detailOf(row.player), left, middle + size * 0.66, { weight: 600, size: size * 0.66, max: right - left, color: ink });
}

function drawHeader(p: Painter, picture: Picture, logo: HTMLImageElement | null) {
  const color = picture.team?.color ?? DARK;
  const ink = inkOn(color);
  p.ctx.fillStyle = color;
  p.ctx.fillRect(0, 0, WIDTH, HEADER);
  let x = 40;
  if (logo) {
    p.image(logo, x, 23, 150, 150);
    x += 178;
  }
  let right = WIDTH - 40;
  if (picture.grade) {
    p.text(picture.grade, right - 70, 108, { face: "heading", weight: 900, size: 78, max: 150, color: ink, align: "center" });
    p.text("Draft grade", right - 70, 152, { weight: 600, size: 32, color: ink, align: "center" });
    right -= 170;
  }
  p.text(picture.title, x, 104, { face: "heading", weight: 900, size: 62, max: right - x, color: ink });
  p.text(picture.subtitle, x, 156, { weight: 600, size: 38, max: right - x, color: ink });
}

function drawFooter(p: Painter) {
  const y = HEIGHT - 27;
  p.text("DRAFT", 40, y, { face: "heading", weight: 900, size: 30, color: ACCENT });
  const x = 40 + p.ctx.measureText("DRAFT ").width;
  p.text("GRIDIRON", x, y, { face: "heading", weight: 900, size: 30, color: LIGHT_INK });
  p.text("Make yours at draftgridiron.com", WIDTH - 40, y, { weight: 600, size: 34, color: LIGHT_INK, align: "right" });
}

/** Draws the picture in the browser and returns it as a PNG file. */
export async function drawPicture(picture: Picture): Promise<Blob> {
  const root = getComputedStyle(document.documentElement);
  const families: Record<Face, string> = {
    heading: root.getPropertyValue("--font-orbitron") || "sans-serif",
    text: root.getPropertyValue("--font-barlow") || "sans-serif",
  };
  const { rows } = picture;
  const columns = rows.length > 12 ? 2 : 1;
  const perColumn = Math.ceil(rows.length / columns);
  const rowHeight = (HEIGHT - HEADER - FOOTER - GAP * perColumn) / perColumn;
  const photoWidth = Math.round(Math.min(rows.length === 1 ? 960 : 480, rowHeight / PHOTO_SHAPE) * SCALE);

  const teams = [...new Map([picture.team, ...rows.map((r) => r.team)].flatMap((t) => (t ? [[t.abbr, t] as const] : []))).values()];
  const [photos, logos] = await Promise.all([
    Promise.all(rows.map(({ player }) => {
      const url = HEADSHOTS[player.id];
      if (!url) return null;
      return load(photoWidth >= 600 ? url : resizedPhoto(url, photoWidth, photoWidth * PHOTO_SHAPE));
    })),
    Promise.all(teams.map(async (t) => [t.abbr, await load(logoUrl(t, 300))] as const)).then((list) => new Map(list)),
    // A canvas uses a fallback font for any weight that has not been loaded yet.
    ...["800", "900"].map((w) => document.fonts.load(`${w} 40px ${families.heading}`)),
    ...["600", "700"].map((w) => document.fonts.load(`${w} 40px ${families.text}`)),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw pictures");
  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const p = new Painter(ctx, families);
  drawHeader(p, picture, picture.team ? logos.get(picture.team.abbr) ?? null : null);

  const width = (WIDTH - GAP * (columns - 1)) / columns;
  rows.forEach((row, i) => {
    const x = Math.floor(i / perColumn) * (width + GAP);
    const y = HEADER + GAP + (i % perColumn) * (rowHeight + GAP);
    const color = row.teamBand && row.team ? row.team.color : schoolColor(row.player.school);
    const ink = inkOn(color);
    const logo = row.team ? logos.get(row.team.abbr) ?? null : null;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, rowHeight);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, rowHeight);
    if (rows.length === 1) drawOnly(p, row, photos[i], ink, y, rowHeight, picture.picks ? `Pick ${row.number}` : `#${row.number}`);
    else if (columns === 1) drawWide(p, row, photos[i], logo, ink, y, rowHeight);
    else drawNarrow(p, row, photos[i], logo, ink, x, y, width, rowHeight);
    if (row.outlined) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 6;
      ctx.strokeRect(x + 3, y + 3, width - 6, rowHeight - 6);
    }
    ctx.restore();
  });
  drawFooter(p);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture could not be saved"))), "image/png");
  });
}
