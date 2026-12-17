/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import { expect, test } from "bun:test";
import { parseDoc } from "../document/document.ts";
import {
  type Graph, active, applyReply, beginOp, branchTranscript, children, dead, end, exists, extract, fold, map, newGraph, newNode,
  remove, revisionSource, sectionIds, setFocus, squash, stage, stay, unstay,
} from "./graph.ts";

const AT = "2026-12-08T00:00:00.000Z";

/** Build a graph from edges like "n1-n2 n1-n3 n3-n4". Node ids must be created in order. */
function build(edges: string, docs: Record<string, string> = {}): Graph {
  const g = newGraph("t");
  const pairs = edges.split(" ").map((e) => e.split("-") as [string, string]);
  const parent: Record<string, string | null> = { n1: null };
  for (const [a, b] of pairs) if (b) parent[b] = a;
  const ids = Object.keys(parent).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  for (const id of ids) {
    const n = newNode(g, parent[id]!, `prompt ${id}`, AT);
    expect(n.id).toBe(id);
    n.doc = parseDoc(docs[id] ?? `Reply ${id}.`);
  }
  return g;
}

/** Run an operation the way the app does: ghosts from the operation before are dropped after it. */
const op = <T>(g: Graph, f: () => T): T => {
  const done = beginOp(g);
  const r = f();
  done();
  return r;
};

const SECS = "Intro.\n\n## One\n\nA.\n\n## Two\n\nB.\n\n### Two A\n\nBA.\n\n## Three\n\nC.";

test("dead and alive take a set of nodes, not sections", () => {
  const g = build("n1-n2 n1-n3", { n2: SECS });
  expect(dead(g, ["n2", "n3"], false).ok).toBe(true);
  expect(g.nodes.n2!.dead && g.nodes.n3!.dead).toBe(true);
  expect(dead(g, ["n2.1"], false).ok).toBe(false);
  dead(g, ["n2"], true);
  expect(g.nodes.n2!.dead).toBeUndefined();
});

test("marking the focus's ancestor dead loses the focus, unless the focus is staged", () => {
  const g = build("n1-n2 n2-n3");
  expect(g.focus).toBe("n3");
  const r = dead(g, ["n2"], false);
  expect(r.msg).toContain("focus was lost");
  expect(g.focus).toBeNull();
  expect(g.prev).toBe("n3");
  expect(setFocus(g, "n3").ok).toBe(false);
  stage(g, ["n3"]);
  expect(setFocus(g, "n3").ok).toBe(true);
});

test(":delete refuses a node with replies below it; --force and :splice don't", () => {
  const g = build("n1-n2 n2-n3 n2-n4");
  expect(remove(g, ["n2"], "delete").ok).toBe(false);
  expect(op(g, () => remove(g, ["n2"], "splice")).ok).toBe(true);
  expect(children(g, "n1").map((n) => n.id)).toEqual(["n3", "n4"]);
  expect(g.ghosts).toEqual([{ id: "n2", parent: "n1", op: g.op }]);
  op(g, () => remove(g, ["n1"], "force"));
  expect(Object.keys(g.nodes)).toEqual([]);
});

test(":delete takes a range down one branch", () => {
  const g = build("n1-n2 n1-n3 n3-n4");
  expect(remove(g, ["n3..n4"], "delete").ok).toBe(true);
  expect(Object.keys(g.nodes)).toEqual(["n1", "n2"]);
  expect(remove(g, ["n2..n1"], "delete").ok).toBe(false);
});

test(":delete n2..n6 follows the graph, not the id order: n3 and n5, on another branch, stay", () => {
  const g = build("n1-n2 n1-n3 n2-n4 n3-n5 n4-n6");
  expect(remove(g, ["n2..n6"], "delete").ok).toBe(true);
  expect(Object.keys(g.nodes)).toEqual(["n1", "n3", "n5"]);
});

test("deleting a section takes its sub-sections; it stays a ghost until the next operation", () => {
  const g = build("n1-n2", { n2: SECS });
  op(g, () => remove(g, ["n2.2"], "delete"));
  expect(sectionIds(g, "n2")).toEqual(["n2.1", "n2.3"]);
  op(g, () => map(g));
  expect(sectionIds(g, "n2")).toEqual(["n2.1", "n2.2"]);
  expect(revisionSource(g, "n2")).not.toContain("Two");
});

test("deleting the focus loses it", () => {
  const g = build("n1-n2");
  remove(g, ["n2"], "delete");
  expect(g.focus).toBeNull();
});

test(":squash merges a chain of nodes; branches move to the top node", () => {
  const g = build("n1-n2 n2-n3 n2-n4 n3-n5");
  expect(squash(g, ["n2", "n3"], AT).ok).toBe(false);
  expect(squash(g, ["n2..n3"], AT).ok).toBe(true);
  expect(children(g, "n2").map((n) => n.id)).toEqual(["n4", "n5"]);
  expect(revisionSource(g, "n2")).toBe("Reply n2.\n\nReply n3.");
});

test(":squash merges sibling sections into one", () => {
  const g = build("n1-n2", { n2: SECS });
  expect(squash(g, ["n2.1..n2.2"], AT).ok).toBe(true);
  expect(sectionIds(g, "n2")).toEqual(["n2.1", "n2.1.1", "n2.2"]);
  expect(revisionSource(g, "n2.1")).toBe("## One\n\nA.\n\nB.\n\n### Two A\n\nBA.");
});

test(":extract pulls sections into a new node under another node", () => {
  const g = build("n1-n2", { n2: SECS });
  expect(extract(g, ["n2.1", "n2.3"], AT).ok).toBe(false);
  const r = extract(g, ["n2.1", "n2.3", "@n1"], AT);
  expect(r.ok).toBe(true);
  expect(g.nodes.n3!.parent).toBe("n1");
  expect(revisionSource(g, "n3")).toBe("## One\n\nA.\n\n## Three\n\nC.");
  expect(sectionIds(g, "n2")).toEqual(["n2.1", "n2.1.1"]);
  expect(g.focus).toBe("n2");
});

test(":fold above the focus loses it; folding the focus itself doesn't", () => {
  const g = build("n1-n2 n2-n3");
  fold(g, ["n3"], false);
  expect(g.focus).toBe("n3");
  fold(g, ["n2"], false);
  expect(g.focus).toBeNull();
  fold(g, ["n2"], true);
  expect(setFocus(g, "n3").ok).toBe(true);
});

test(":stage takes up to 3 nodes and replaces the stage; alone it clears", () => {
  const g = build("n1-n2 n1-n3 n1-n4 n1-n5");
  expect(stage(g, ["n2", "n3", "n4", "n5"]).ok).toBe(false);
  stage(g, ["n2", "n3"]);
  stage(g, ["n4"]);
  expect(g.staged).toEqual(["n4"]);
  expect(stage(g, ["n2.1"]).ok).toBe(false);
  stage(g, []);
  expect(g.staged).toEqual([]);
});

test(":stay focuses its target; moving the focus or :unstay ends it; folding it loses the focus", () => {
  const g = build("n1-n2", { n2: SECS });
  stay(g, ["n2.2"]);
  expect(g.focus).toBe("n2.2");
  expect(g.stay).toBe("n2.2");
  unstay(g);
  expect(g.stay).toBeNull();
  stay(g, ["n2"]);
  setFocus(g, "n1");
  expect(g.stay).toBeNull();
  stay(g, ["n2"]);
  fold(g, ["n2"], false);
  expect(g.focus).toBeNull();
});

test("=:stay stays on the focus, and is refused with no focus", () => {
  const g = build("n1-n2", { n2: SECS });
  setFocus(g, "n2.1");
  expect(stay(g, [], true).ok).toBe(true);
  expect(g.stay).toBe("n2.1");
  expect(g.focus).toBe("n2.1");
  const h = build("n1-n2");
  h.focus = null;
  expect(stay(h, [], true).ok).toBe(false);
  expect(h.stay).toBeNull();
});

test("bare :stay makes an empty node under the focus and stays on it", () => {
  const g = build("n1-n2");
  setFocus(g, "n2");
  expect(stay(g, [], false, "t").ok).toBe(true);
  expect(g.nodes.n3!.parent).toBe("n2");
  expect(g.stay).toBe("n3");
  expect(g.focus).toBe("n3");
  expect(stay(g, []).msg).toContain("already staying on n3");
});

test(":end and :active follow the newest living reply down", () => {
  const g = build("n1-n2 n1-n3 n3-n4 n3-n5");
  setFocus(g, "n1");
  end(g);
  expect(g.focus).toBe("n5");
  dead(g, ["n5"], false);
  setFocus(g, "n3");
  end(g);
  expect(g.focus).toBe("n4");
  active(g, ["n2"]);
  expect(g.focus).toBe("n2");
});

test("a revision of a section replaces only that section", () => {
  const g = build("n1-n2", { n2: SECS });
  g.pending = { op: "revise", target: "n2.2", prompt: "shorter", draftHash: "" };
  expect(revisionSource(g, "n2.2")).toBe("## Two\n\nB.\n\n### Two A\n\nBA.");
  expect(applyReply(g, "## Two\n\nShorter.", AT)).toEqual([]);
  expect(revisionSource(g, "n2")).toBe("Intro.\n\n## One\n\nA.\n\n## Two\n\nShorter.\n\n## Three\n\nC.");
  expect(g.nodes.n2!.rev).toBe(1);
  expect(g.nodes.n2!.history).toHaveLength(1);
});

test("an empty draft is refused", () => {
  const g = build("n1");
  g.pending = { op: "new", target: "n1", prompt: "", draftHash: "" };
  expect(applyReply(g, "  ", AT)).toHaveLength(1);
});

test(":map outlines the graph", () => {
  const g = build("n1-n2 n1-n3");
  dead(g, ["n2"], false);
  expect(map(g)).toBe("│ n1 Reply n1.\n  · n2 Reply n2.  [✕ dead]\n  │ n3 Reply n3.  [* focus]");
  expect(exists(g, "n9")).toBe(false);
});

test("branchTranscript gives each prompt and reply from the first reply down to the node, skipping other branches", () => {
  const g = build("n1-n2 n1-n3 n3-n4", { n4: "Short.\n\n## Why\n\nBecause." });
  g.nodes.n3!.doc = parseDoc("");
  g.nodes.n3!.chat = "Said only in chat.";
  const t = branchTranscript(g, "n4.1");
  expect(t).not.toContain("n2");
  expect(t.indexOf('id="n1"')).toBeLessThan(t.indexOf('id="n3"'));
  expect(t.indexOf('id="n3"')).toBeLessThan(t.indexOf('id="n4"'));
  expect(t).toContain("<prompt>\nprompt n4\n</prompt>");
  expect(t).toContain("Said only in chat.");
  expect(t).toContain("## Why\n\nBecause.");
  expect(branchTranscript(g, null)).toBe("");
});
