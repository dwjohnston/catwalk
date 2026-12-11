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

// Which screenshots are taken of each snapshot, from one file,
// scripts/snapshot-viewer/screenshots.json, keyed by snapshot name:
//
//   {
//     "needs-l-shape": [
//       { "width": 390, "scroll": 0 },
//       { "width": 1440, "height": 900, "scroll": 2400 }
//     ]
//   }
//
// width and scroll are exact pixels; height defaults to 900. A snapshot with no
// entry gets one shot: the "fit window" view, scrolled to the top, which
// screenshots.ts takes at FIT's size. The viewer offers the same list, so what
// you look at is what scripts/screenshots.ts saves.
import { resolve } from "node:path";

export type Shot = { width: number; height: number; scroll: number; fit?: true };

export const DEFAULT_HEIGHT = 900;
export const SHOTS_PATH = resolve(import.meta.dir, "screenshots.json");

/** A snapshot with no entry: the viewer fits the window; screenshots use this size. */
export const FIT: Shot = { width: 1440, height: 900, scroll: 0, fit: true };

/** `390x900-y0`, or `fit-y0`: the shot's PNG name, without `.png`, and its id in the viewer. */
export const shotName = (s: Shot) => `${s.fit ? "fit" : `${s.width}x${s.height}`}-y${s.scroll}`;

const px = (v: unknown, what: string, min: number): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min) throw new Error(`${what} must be a whole number of pixels, at least ${min}`);
  return v;
};

/** The snapshot's shots: its entry in screenshots.json, else [FIT]. Throws when the file is malformed. */
export async function readShots(name: string, path = SHOTS_PATH): Promise<Shot[]> {
  const f = Bun.file(path);
  const all = (await f.exists()) ? ((await f.json()) as Record<string, unknown>) : {};
  const raw = all[name];
  if (raw === undefined) return [FIT];
  const at = `screenshots.json "${name}"`;
  if (!Array.isArray(raw) || !raw.length) throw new Error(`${at} must be a non-empty array of { width, height?, scroll }`);
  return raw.map((r: Record<string, unknown>, i) => ({
    width: px(r?.width, `${at}[${i}].width`, 1),
    height: r?.height === undefined ? DEFAULT_HEIGHT : px(r.height, `${at}[${i}].height`, 1),
    scroll: px(r?.scroll, `${at}[${i}].scroll`, 0),
  }));
}
