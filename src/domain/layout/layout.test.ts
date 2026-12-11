/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import { expect, test } from "bun:test";
import { type LayoutState, renderLayout } from "./layout.ts";
import { graphColours as C } from "./palette.ts";
import * as proto from "./prototype/iteration4.js";

type Scenario = { id: string; title: string };
const scenarios = proto.ALL as unknown as Scenario[];
const load = (sc: Scenario) => ({ ...(proto.load(sc) as unknown as LayoutState), title: {}, text: {}, size: {} });
const refTree = proto.refTree as (s: unknown) => string;

/** The prototype's light colours, and the Electric Blue colour we draw each one in, outside the cards. */
const recolour: Record<string, string> = {
  "#14161a": C.ink,
  "#5b6168": C.muted,
  "#9aa3a8": C.line,
  "#0b5d63": C.focus,
  "#a15c00": C.stage,
  "#b3261e": C.stage,
  "#ffffff": C.card,
  "#eceeef": C.dead,
  "#f6f7f8": C.strip,
};

/**
 * The cards follow the approved node mockup, not the prototype, so each card is
 * replaced by a mark on both sides: what is compared is where the cards go and
 * the lines between them. A card is the one div after its cell's opening tag.
 */
function maskCards(html: string): string {
  const open = /(grid-row:1;padding:0 3px">)<div/g;
  let out = "", from = 0;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const start = m.index + m[1]!.length;
    let depth = 0, i = start;
    const tag = /<div\b|<\/div>/g;
    tag.lastIndex = start;
    for (let t = tag.exec(html); t; t = tag.exec(html)) {
      depth += t[0] === "</div>" ? -1 : 1;
      if (!depth) {
        i = t.index + t[0].length;
        break;
      }
    }
    out += `${html.slice(from, start)}[card]`;
    from = i;
    open.lastIndex = i;
  }
  return out + html.slice(from);
}

/** The prototype's teal branch line is drawn in the dimmer branch border colour, not the focus colour. */
const BRANCH_LINE = "3px solid #0b5d63";

const ref = (s: unknown) =>
  maskCards(refTree(s))
    .replaceAll(BRANCH_LINE, "3px solid BRANCH")
    .replace(/#[0-9a-f]{6}\b/g, (hex) => {
      const to = recolour[hex];
      if (!to) throw new Error(`The prototype uses ${hex} outside its cards, which has no Electric Blue colour`);
      return to;
    })
    .replaceAll("3px solid BRANCH", `3px solid ${C.branchBorder}`);

// The prototype was the layout's original inspiration, and these tests once checked that the two
// lay out every scenario identically. layout.ts has since moved on from it (folded, dead and
// deleted nodes stack as tabs instead of taking columns; columns keep a readable minimum), which
// changes every scenario, so the comparison is retired. The palette check below still holds: every
// colour the prototype draws outside its cards has an Electric Blue colour.
test("every prototype colour outside the cards maps to one in palette.ts", () => {
  for (const sc of scenarios) expect(() => ref(load(sc))).not.toThrow();
});

test("the drawing is one line with no script, so it stays one HTML block in markdown", () => {
  for (const sc of scenarios) {
    const html = renderLayout(load(sc));
    expect(html).not.toContain("\n");
    expect(html).not.toContain("<script");
  }
});
