/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Each snapshot lists the screenshots taken of it in <snapshot>/screenshots.json:
//
//   [
//     { "width": 390, "scroll": 0 },
//     { "width": 1440, "height": 900, "scroll": 2400 }
//   ]
//
// width and scroll are exact pixels; height defaults to 900. The viewer offers
// the same list, so what you look at is what scripts/screenshots.ts saves.
import { join } from "node:path";

export type Shot = { width: number; height: number; scroll: number };

export const DEFAULT_HEIGHT = 900;
export const SHOTS_FILE = "screenshots.json";

/** `390x900-y0`: the shot's PNG name, without `.png`, and its label in the viewer. */
export const shotName = (s: Shot) => `${s.width}x${s.height}-y${s.scroll}`;

const px = (v: unknown, what: string, min: number): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min) throw new Error(`${what} must be a whole number of pixels, at least ${min}`);
  return v;
};

/** The snapshot's shots, or [] when it has no screenshots.json. Throws when the file is malformed. */
export async function readShots(dir: string, name: string): Promise<Shot[]> {
  const f = Bun.file(join(dir, name, SHOTS_FILE));
  if (!(await f.exists())) return [];
  const raw = (await f.json()) as unknown;
  if (!Array.isArray(raw)) throw new Error(`${name}/${SHOTS_FILE} must be an array of { width, height?, scroll }`);
  return raw.map((r: Record<string, unknown>, i) => ({
    width: px(r?.width, `${name}/${SHOTS_FILE}[${i}].width`, 1),
    height: r?.height === undefined ? DEFAULT_HEIGHT : px(r.height, `${name}/${SHOTS_FILE}[${i}].height`, 1),
    scroll: px(r?.scroll, `${name}/${SHOTS_FILE}[${i}].scroll`, 0),
  }));
}
