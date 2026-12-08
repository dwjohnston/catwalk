/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLguyVCkUbTCPzphcYQ
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import { expect, test } from "bun:test";
import { palette } from "../../../docs/.vitepress/theme/brand.ts";
import { graphColours, nightStrut } from "./palette.ts";

test("the graph's named colours are the docs theme's", () => {
  for (const [name, hex] of Object.entries(nightStrut)) {
    const theirs: string = palette[name as keyof typeof palette];
    expect({ name, hex: hex as string }).toEqual({ name, hex: theirs });
  }
});

/** WCAG relative luminance and contrast ratio. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

test("text in the graph passes WCAG AA on every background it's drawn on", () => {
  const C = graphColours;
  const pairs: [string, string, string][] = [
    ["ink on a card", C.ink, C.card],
    ["ink on the branch", C.ink, C.focusTint],
    ["ink on a stayed card", C.ink, C.stayTint],
    ["ink on a staged card", C.ink, C.stageTint],
    ["muted on a card", C.muted, C.card],
    ["muted on the branch", C.muted, C.focusTint],
    ["muted on a staged card", C.muted, C.stageTint],
    ["muted on a dead end", C.muted, C.dead],
    ["muted on the strip", C.muted, C.strip],
    ["a card on a focus pill", C.card, C.focus],
    ["a card on a staged pill", C.card, C.stage],
    ["focus on a card", C.focus, C.card],
    ["focus on the panel", C.focus, C.panel],
    ["stage on the panel", C.stage, C.panel],
    ["deleted on its tint", C.deleted, C.deletedTint],
    ["deleted on the panel", C.deleted, C.panel],
  ];
  for (const [what, fg, bg] of pairs) expect({ what, ok: contrast(fg, bg) >= 4.5 }).toEqual({ what, ok: true });
});
