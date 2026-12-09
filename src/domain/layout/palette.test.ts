/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import { expect, test } from "bun:test";
import { graphColours } from "./palette.ts";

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
    ["ink on a staged section", C.ink, C.stageTint],
    ["ink on a tile", C.ink, C.strip],
    ["muted on a card", C.muted, C.card],
    ["muted on the branch", C.muted, C.focusTint],
    ["muted on a stayed card", C.muted, C.stayTint],
    ["muted on a dead end", C.muted, C.dead],
    ["muted on the strip", C.muted, C.strip],
    ["code on its block", C.codeInk, C.code],
    ["a lit tile or focus pill", C.onAccent, C.focus],
    ["a stayed pill", C.onAccent, C.stay],
    ["a staged pill", C.onAccent, C.stage],
    ["focus on a card", C.focus, C.card],
    ["focus on the panel", C.focus, C.panel],
    ["stage on a card", C.stage, C.card],
    ["stage on the panel", C.stage, C.panel],
  ];
  for (const [what, fg, bg] of pairs) expect({ what, ok: contrast(fg, bg) >= 4.5 }).toEqual({ what, ok: true });
});
