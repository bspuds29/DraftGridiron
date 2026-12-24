/** Headshot URLs for the current class, keyed by prospect id. */
import headshots from "./classes/2027/headshots.json";

export const HEADSHOTS: Record<string, string> = headshots;

const ESPN = "https://a.espncdn.com";

/** ESPN's resized copy of a photo, in pixels. The originals are about 200 KB each. */
export function resizedPhoto(url: string, width: number, height: number) {
  if (!url.startsWith(`${ESPN}/i/`)) return url;
  return `${ESPN}/combiner/i?img=${url.slice(ESPN.length)}&w=${Math.round(width)}&h=${Math.round(height)}`;
}
