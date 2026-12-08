/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Rendering tests: every scenario on the layout scenarios page renders cleanly.
import { describe, expect, test } from "bun:test";
import { K, renderGraph, spans } from "../src/view/layout.ts";
import type { ViewModel } from "../src/view/model.ts";
import { SCENARIOS, type Scenario } from "./scenarios.ts";

const html = (id: string) => renderGraph(get(id).model);
const get = (id: string): Scenario => SCENARIOS.find((s) => s.id === id)!;
const count = (s: string, sub: string) => s.split(sub).length - 1;
const ACTIVE_EDGE = `border-right:3px solid ${K.teal}`;

/** Nodes drawn in the tree: not under a dead or collapsed node. */
function visible(m: ViewModel): string[] {
  const byId = new Map(m.nodes.map((n) => [n.id, n]));
  return m.nodes.filter((n) => {
    for (let p = n.parent; p; p = byId.get(p)!.parent) {
      const s = byId.get(p)!.status;
      if (s === "dead" || s === "collapsed" || s === "deleted") return false;
    }
    return true;
  }).map((n) => n.id);
}

/** Visible edges on the active branch (the path from the root to the focus's node). */
function activeEdges(m: ViewModel): number {
  if (!m.focus) return 0;
  const byId = new Map(m.nodes.map((n) => [n.id, n]));
  let id: string | null = m.focus.split(".")[0]!;
  const vis = new Set(visible(m));
  let edges = 0;
  while (id) {
    const p: string | null = byId.get(id)!.parent;
    if (p && vis.has(id) && vis.has(p)) edges++;
    id = p;
  }
  return edges;
}

describe("every layout scenario renders cleanly", () => {
  for (const s of SCENARIOS) {
    test(`${s.id} · ${s.title}`, () => {
      const out = renderGraph(s.model);
      // One line: a blank line would end the HTML block in markdown.
      expect(out).not.toContain("\n");
      // Balanced, and no script.
      expect(count(out, "<div")).toBe(count(out, "</div>"));
      expect(out).not.toContain("<script");
      // Each visible node is drawn once, hidden ones not at all (a staged node is drawn on stage).
      const vis = new Set(visible(s.model));
      for (const n of s.model.nodes) {
        const staged = s.model.staged?.includes(n.id);
        if (vis.has(n.id) && !staged) expect(count(out, `id="${n.id}"`)).toBe(1);
        if (!vis.has(n.id)) expect(out).not.toContain(`id="${n.id}"`);
      }
      // The active branch is one unbroken teal line: a stub and a drop for each edge on it.
      expect(count(out, ACTIVE_EDGE)).toBe(2 * activeEdges(s.model));
      // Exactly one focus, or the warning that there is none.
      if (s.model.focus) expect(count(out, "* focus")).toBe(1);
      else expect(out).toContain("No focus");
    });
  }
});

describe("scenario details", () => {
  test("1d: siblings align to the top, so a tall B doesn't push the active branch down", () => {
    expect(html("1d")).toContain("align-self:start");
  });
  test("1e and 1f: dead is muted, collapsed is not", () => {
    expect(html("1e")).toContain("✕ B");
    expect(html("1e")).toContain("dead end");
    expect(html("1f")).toContain("▸ B");
    expect(html("1f")).not.toContain("dead end");
  });
  test("2a and 3b: a collapsed node says how much it hides", () => {
    expect(html("2a")).toContain("2 hidden");
    expect(html("3b")).toContain("3 hidden");
  });
  test("3c: staged nodes go on stage side by side, with a marker in the tree", () => {
    const out = html("3c");
    expect(out).toContain("On stage");
    expect(count(out, "on stage, below")).toBe(2);
    expect(out.indexOf('id="stage-B"')).toBeLessThan(out.indexOf('id="stage-G"'));
    expect(count(out, "grid-column:span 6")).toBe(2);
  });
  test("3d: a six-way fan-out fits the 12 columns", () => {
    expect(count(html("3d"), "grid-template-columns:repeat(12,")).toBeGreaterThan(0);
  });
  test("4a and 4b: the stayed node holds the focus", () => {
    expect(html("4a")).toContain("= stayed");
    expect(html("4b")).toContain("= stayed");
    expect(html("4b")).toContain('id="E"');
  });
  test("5a: sections are boxes inside their node, sub-sections inside their section", () => {
    const out = html("5a");
    for (const id of ["C.1", "C.2", "C.2.1", "C.2.2", "C.3"]) expect(out).toContain(`<span>${id}</span>`);
    expect(out.indexOf("C.2.1")).toBeGreaterThan(out.indexOf("<span>C.2</span>"));
  });
  test("5c and 5d: a section can hold the focus, and be stayed", () => {
    expect(html("5c")).toMatch(/C\.2<\/span><span[^>]*>\* focus/);
    expect(html("5d")).toContain("= stayed");
  });
  test("5e and 5f: deleted sections show where they were", () => {
    expect(html("5e")).toContain("− C.1 · deleted");
    expect(html("5e")).toContain("− C.2.2 · deleted");
    expect(html("5f")).toContain("− C.2 · deleted");
  });
  test("5g: a dead section is a stub; a collapsed one hides its sub-sections", () => {
    const out = html("5g");
    expect(out).toContain("✕ C.1 · dead end");
    expect(out).toContain("▸ C.2");
    expect(out).not.toContain("<span>C.2.1</span>");
  });
  test("5h: a section on stage", () => {
    expect(html("5h")).toContain('id="stage-C.2.1"');
    expect(html("5h")).toContain("section of C");
  });
  test("6a and 6b: a deleted node is a red ghost, and what was below it moves up", () => {
    expect(html("6a")).toContain("− D · deleted");
    expect(html("6b")).toContain("− C · deleted");
    expect(html("6b")).not.toContain('id="D"');
  });
  test("7b: a long chain keeps a minimum width and scrolls sideways", () => {
    expect(html("7b")).toContain("overflow-x:auto");
    expect(html("7b")).toContain("min-width:520px");
  });
  test("7c-2 and 7d: dead siblings take less width than live ones", () => {
    const sp = spans([0.6, 2 * 1.5, 1, 0.6, 1, 0.6]);
    expect(sp[0]).toBeLessThan(sp[2]!);
    expect(count(html("7d"), "dead end")).toBe(4);
  });
  test("8a: the previous focus is marked", () => {
    expect(html("8a")).toContain("was *");
  });
  test("9a and 9a-2: a staged node hidden by a collapse is still on stage", () => {
    expect(html("9a")).toContain("G on stage");
    expect(html("9a")).toContain('id="stage-G"');
    expect(html("9a-2")).toContain("focus on stage");
    expect(html("9a-2")).toMatch(/id="stage-G"[^>]*box-shadow/);
  });
  test("9b and 9c: when the focus is lost, the view says where it was", () => {
    expect(html("9b")).toContain("No focus (it was on D)");
    expect(html("9c")).toContain("No focus (it was on E)");
    expect(html("9c")).toContain("focus was on E");
  });
});

describe("spans", () => {
  test("always sum to the column count, each at least one", () => {
    for (const ws of [[1], [1, 1], [1, 2, 3], [0.6, 0.6, 0.6, 1, 1, 1], Array(12).fill(1), [5, 0.6, 0.6]]) {
      const sp = spans(ws);
      expect(sp.reduce((a, b) => a + b, 0)).toBe(12);
      expect(Math.min(...sp)).toBeGreaterThanOrEqual(1);
    }
  });
});

test("a live node whose only reply is dead still gets a full leaf of width", () => {
  const m: ViewModel = {
    nodes: [
      { id: "A", parent: null, kind: "exchange" },
      { id: "B", parent: "A", kind: "exchange" },
      { id: "X", parent: "B", kind: "exchange", status: "dead" },
      { id: "C", parent: "A", kind: "exchange" },
    ],
    focus: "C",
  };
  // B keeps a leaf's share (C, on the active branch, gets the usual double share)
  // instead of shrinking to a dead stub's width.
  expect(renderGraph(m)).toContain("grid-column:1/5;");
});

test("more than 12 children get a column each", () => {
  const kids = Array.from({ length: 14 }, (_, i) => `K${i}`);
  const m: ViewModel = {
    nodes: [{ id: "A", parent: null, kind: "exchange" }, ...kids.map((id) => ({ id, parent: "A", kind: "exchange" as const }))],
    focus: "K3",
  };
  const out = renderGraph(m);
  expect(out).toContain("repeat(14,");
  for (const k of kids) expect(count(out, `id="${k}"`)).toBe(1);
});
