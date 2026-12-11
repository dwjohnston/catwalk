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

import { expect, test } from "bun:test";
import { CFG, type LayoutState, attrText, isTab, renderTree, spansN } from "./layout.ts";

/** A graph from child → parent pairs, in order. */
function graph(par: Record<string, string>, focus: string, st: LayoutState["st"] = {}): LayoutState {
  const title: Record<string, string> = {};
  for (const id of ["n1", ...Object.keys(par)]) title[id] = `Title of ${id}`;
  return { root: "n1", par, order: ["n1", ...Object.keys(par)], ghost: new Set(), secs: {}, st, stg: [], stay: null, focus, prev: null, title, text: {}, size: {} };
}

/** The grid-column a node's card block sits in, per band, read from the cell holding its tile. */
function columnsOf(html: string, id: string): string[] {
  const at = html.lastIndexOf(`>${id}</span>`);
  const cells = [...html.slice(0, at).matchAll(/<div(?: class="[^"]*")? style="([^"]*)"/g)].map((m) => m[1]!);
  for (const st of cells.reverse()) {
    const v = [0, 1, 2].map((i) => st.match(new RegExp(`--gc${i}:([^;]+);`))?.[1]);
    if (v[0]) return v as string[];
    const one = st.match(/grid-column:(\d+\/\d+);/)?.[1];
    if (one) return [one, one, one];
  }
  return [];
}
const span = (gc: string) => {
  const [a, b] = gc.split("/").map(Number);
  return b! - a!;
};

test("folded, dead and deleted leaves are tabs; living nodes and folded nodes' parents are not", () => {
  const s = graph({ n2: "n1", n3: "n1", n4: "n3", n5: "n1" }, "n2", { n3: "c", n5: "d" });
  expect(isTab(s, "n3")).toBe(true);
  expect(isTab(s, "n5")).toBe(true);
  expect(isTab(s, "n2")).toBe(false);
});

test("a folded sibling takes no column of its own: the living sibling beside it gets the lane's whole width", () => {
  // n3 folded between the focus n2 and n5, as in the dead-space-channel snapshot
  const s = graph({ n2: "n1", n3: "n1", n5: "n1", n14: "n5", n15: "n5" }, "n2", { n3: "c" });
  const html = renderTree(s);
  // n3 sits in a row of its own above n5, across the lane, so no column stays empty under it
  expect(html).toMatch(/grid-column:1\/-1;grid-row:1;[^"]*border-left[^>]*><div[^>]*><div[^>]*grid-row:1;padding:0 3px"><div[^>]*title="n3 · folded/);
  expect(html).toMatch(/--gr\d:2;|grid-row:2;/);
});

test("a lane of folded tabs alone takes only a tab's width, and the rest goes to the focus", () => {
  // n3 and n5 both folded beside n2, as in the two-wide-folds snapshot
  const s = graph({ n2: "n1", n3: "n1", n5: "n1" }, "n2", { n3: "c", n5: "c" });
  const spine = columnsOf(renderTree(s), "n2").map(span);
  expect(spine).toEqual(CFG.tab.map((t) => 12 - t));
});

test("a folded child takes one row, and its living sibling takes the parent's whole width", () => {
  // n4 folded beside n16 under the focus, as in the folded-n4-too-big snapshot
  const s = graph({ n2: "n1", n4: "n2", n8: "n4", n16: "n2" }, "n2", { n4: "c" });
  const html = renderTree(s);
  // n2's block is the spine, which a tab lane doesn't share here: n16 spans all of it
  const spine = [12, 12, 12];
  expect(columnsOf(html, "n16").map(span)).toEqual(spine);
});

test("no full card gets fewer than the band's minimum columns; siblings that can't fit stack or move to Also here", () => {
  for (let n = 1; n <= 6; n++) {
    const par: Record<string, string> = { n2: "n1" };
    for (let i = 0; i < n; i++) par[`n${10 + i}`] = "n1";
    const html = renderTree(graph(par, "n2"));
    for (let i = 0; i < n; i++) {
      const gc = columnsOf(html, `n${10 + i}`);
      gc.forEach((c, b) => {
        if (c !== "1/-1" && c !== "1/2") expect(span(c)).toBeGreaterThanOrEqual(CFG.sib[b]!);
      });
    }
  }
});

test("spansN gives every share at least the minimum and uses every column", () => {
  const sp = spansN([3, 1], 8, 4);
  expect(sp).toEqual([4, 4]);
  const sp2 = spansN([5, 1, 1], 12, 3);
  expect(sp2.reduce((a, b) => a + b, 0)).toBe(12);
  expect(Math.min(...sp2)).toBeGreaterThanOrEqual(3);
});

test("a title with markup becomes plain text in a tab's tooltip, so its quotes don't leak into the page", () => {
  const t = `Fix it <span style="font-size:11px">· rev 5</span>`;
  expect(attrText(t)).toBe("Fix it · rev 5");
  const s = graph({ n2: "n1", n3: "n1" }, "n2", { n3: "c" });
  s.title.n3 = t;
  const html = renderTree(s);
  expect(html).toContain(`title="n3 · folded · Fix it · rev 5"`);
  expect(html).not.toMatch(/title="[^"]*</);
});
