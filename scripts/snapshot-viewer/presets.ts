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

// The screen sizes and scroll depths that the viewer jumps to and that
// scripts/screenshots.ts captures: one list, so what you look at is what CI compares.

/** One viewport per layout band: layout.ts switches at 900px and 1200px. */
export const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
] as const;

/** Where to scroll to, as a fraction of how far the page can scroll. */
export const DEPTHS = [
  { name: "top", at: 0 },
  { name: "mid", at: 0.5 },
  { name: "end", at: 1 },
] as const;
