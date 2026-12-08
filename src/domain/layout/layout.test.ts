/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import { expect, test } from "bun:test";
import { type LayoutState, renderLayout, renderTree } from "./layout.ts";
import { graphColours as C } from "./palette.ts";
import * as proto from "./prototype/iteration4.js";

type Scenario = { id: string; title: string };
const scenarios = proto.ALL as unknown as Scenario[];
const load = (sc: Scenario) => ({ ...(proto.load(sc) as unknown as LayoutState), text: {}, full: {} });
const refTree = proto.refTree as (s: unknown) => string;

/** The prototype's light colours, and the Night Strut colour we draw each one in. */
const recolour: Record<string, string> = {
  "#14161a": C.ink,
  "#5b6168": C.muted,
  "#9aa3a8": C.line,
  "#0b5d63": C.focus,
  "#dcecec": C.focusTint,
  "#9ccfd1": C.stayTint,
  "#a15c00": C.stage,
  "#f8ecd9": C.stageTint,
  "#eceeef": C.dead,
  "#b3261e": C.deleted,
  "#fdecea": C.deletedTint,
  "#ffffff": C.card,
  "#f6f7f8": C.strip,
};

/**
 * The prototype draws grey bars where the text goes, says "0 hidden" on a folded section with none,
 * and is drawn in its own light colours.
 */
const ref = (s: unknown) =>
  refTree(s)
    .replace(/<div style="height:6px;border-radius:3px;background:#d6dadd;margin-top:6px;width:\d+%"><\/div>/g, "")
    .replace(/>0 hidden</g, ">folded<")
    .replace(/#[0-9a-f]{6}\b/g, (hex) => {
      const to = recolour[hex];
      if (!to) throw new Error(`The prototype uses ${hex}, which has no Night Strut colour`);
      return to;
    });
/** We link each id to its full text below the graph. */
const ours = (s: LayoutState) => renderTree(s).replace(/<a href="#[^"]*" style="color:inherit;text-decoration:none">([^<]*)<\/a>/g, "$1");

for (const sc of scenarios) {
  test(`scenario ${sc.id} (${sc.title}) is drawn as the approved prototype draws it`, () => {
    const s = load(sc);
    expect(ours(s)).toBe(ref(s));
  });
}

test("the drawing is one line with no script, so it stays one HTML block in markdown", () => {
  for (const sc of scenarios) {
    const html = renderLayout(load(sc));
    expect(html).not.toContain("\n");
    expect(html).not.toContain("<script");
  }
});
