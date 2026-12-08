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

// Every scenario on the "Conversation graph layout scenarios" page, as view
// models. The trees are written as edges: `A-B` is B under A, and `C~D` is D
// under C, deleted (drawn as a ghost where it was).
import type { NodeStatus, SectionStatus, ViewModel, ViewNode, ViewSection } from "../src/view/model.ts";

type Sec = { id: string; s?: Sec[] };
type Opts = {
  focus?: string;
  prev?: string;
  stay?: string;
  stg?: string[];
  /** d dead, c collapsed, x deleted (sections only; nodes are deleted with `~`). */
  st?: Record<string, "d" | "c" | "x">;
  h?: Record<string, number>;
  secs?: Record<string, Sec[]>;
};
export type Scenario = { id: string; title: string; model: ViewModel };

const STATUS = { d: "dead", c: "collapsed", x: "deleted" } as const;

function build(edges: string, o: Opts): ViewModel {
  const parent = new Map<string, string | null>();
  const ghost = new Set<string>();
  for (const tok of edges.split(" ")) {
    const g = tok.includes("~");
    const [f, t] = tok.split(g ? "~" : "-") as [string, string];
    if (!parent.has(f)) parent.set(f, null);
    parent.set(t, f);
    if (g) ghost.add(t);
  }
  const st = o.st ?? {}, h = o.h ?? {};
  const secs = (owner: string, list: Sec[]): ViewSection[] =>
    list.map((s) => {
      const id = `${owner}.${s.id}`;
      const k = st[id];
      return { id, height: h[id] ?? 1, status: k ? (STATUS[k] as SectionStatus) : undefined, sections: s.s ? secs(id, s.s) : undefined };
    });
  const nodes: ViewNode[] = [...parent].map(([id, p]) => ({
    id,
    parent: p,
    kind: "exchange",
    height: h[id] ?? 2,
    status: ghost.has(id) ? "deleted" : st[id] ? (STATUS[st[id]!] as NodeStatus) : "open",
    sections: o.secs?.[id] ? secs(id, o.secs[id]!) : undefined,
  }));
  return { nodes, focus: o.focus ?? null, prev: o.prev ?? null, stayed: o.stay ?? null, staged: o.stg ?? [] };
}

const T5 = "A-B A-C C-D D-E", T3 = "A-B A-C C-D D-E D-F D-G";
const SC: Sec[] = [{ id: "1" }, { id: "2", s: [{ id: "1" }, { id: "2" }] }, { id: "3" }];
const S = (id: string, title: string, edges: string, o: Opts = {}): Scenario => ({ id, title, model: build(edges, o) });

export const SCENARIOS: Scenario[] = [
  S("1a", "Base case", T5, { focus: "E" }),
  S("1b", "B taller than C", T5, { focus: "E", h: { B: 6 } }),
  S("1c", "C taller than B", T5, { focus: "E", h: { C: 6 } }),
  S("1d", "B taller than C, D and E combined", T5, { focus: "E", h: { B: 16, C: 2, D: 2, E: 2 } }),
  S("1e", "B is dead", T5, { focus: "E", st: { B: "d" } }),
  S("1f", "B is collapsed but alive", T5, { focus: "E", st: { B: "c" } }),
  S("2a", "C is collapsed", T5, { focus: "B", st: { C: "c" } }),
  S("3a", "Fan-out at depth", T3, { focus: "F" }),
  S("3b", "D collapsed and focused", T3, { focus: "D", st: { D: "c" } }),
  S("3c", "B and G are staged", T3, { focus: "F", stg: ["B", "G"] }),
  S("3d", "D has six children", "A-B A-C C-D D-E D-F D-G D-H D-I D-J", { focus: "F" }),
  S("4a", "A leaf is stayed", T5, { focus: "E", stay: "E" }),
  S("4b", "A node with children is stayed", T5, { focus: "D", stay: "D" }),
  S("5a", "A node with sections", T5, { focus: "E", secs: { C: SC } }),
  S("5b", "A sibling with sections", T5, { focus: "E", secs: { C: SC, B: [{ id: "1" }, { id: "2" }] }, h: { "B.1": 6, "B.2": 6 } }),
  S("5c", "Revising a section in place", T5, { focus: "C.2", secs: { C: SC } }),
  S("5d", "Stayed on a sub-section", T5, { focus: "C.2.1", stay: "C.2.1", secs: { C: SC } }),
  S("5e", "Deleting sections", T5, { focus: "E", secs: { C: SC }, st: { "C.1": "x", "C.2.2": "x" } }),
  S("5f", "Deleting a section with sub-sections", T5, { focus: "E", secs: { C: SC }, st: { "C.2": "x", "C.2.1": "x", "C.2.2": "x" } }),
  S("5g", "Dead and collapsed sections", T5, { focus: "E", secs: { C: SC }, st: { "C.1": "d", "C.2": "c" } }),
  S("5h", "A section on stage", T5, { focus: "E", secs: { C: SC }, stg: ["C.2.1"] }),
  S("5i", "Uneven section heights", T5, { focus: "E", secs: { C: SC }, h: { "C.1": 8 } }),
  S("6a", "Deleting a node mid-chain", "A-B A-C C-E C~D", { focus: "E" }),
  S("6b", "Deleting a range", "A-B A-E A~C C~D", { focus: "E" }),
  S("7a", "Two deep branches", "A-B B-F F-G G-H A-C C-D D-E", { focus: "E" }),
  S("7b", "A long chain", "A-B A-C C-D D-E E-F F-G G-H H-I I-J J-K K-L L-M", { focus: "M" }),
  S("7c", "A wide fan-out at the root", "A-B A-C A-G A-H A-I A-J C-D D-E", { focus: "E" }),
  S("7c-2", "Wide fan-out, three dead", "A-B A-C A-G A-H A-I A-J C-D D-E", { focus: "E", st: { B: "d", H: "d", J: "d" } }),
  S("7d", "Many dead siblings", "A-B A-C C-D D-E D-F D-G D-H D-I D-J", { focus: "F", st: { E: "d", G: "d", H: "d", I: "d" } }),
  S("7e", "Small branches at many levels", "A-B A-C B-D B-E C-F C-G C-H D-I D-J F-K F-L G-M G-N K-O K-P M-Q M-R Q-S Q-T", { focus: "S" }),
  S("8a", "The focus jumps to another branch", "A-B A-C C-D D-E B-F", { focus: "F", prev: "E" }),
  S("8b", "A revision makes an ancestor taller", T5, { focus: "C", h: { C: 10 } }),
  S("9a", "A staged node hidden by a collapse", T3, { focus: "D", st: { D: "c" }, stg: ["G"] }),
  S("9a-2", "Focus on a staged node hidden by a fold", T3, { focus: "G", st: { D: "c" }, stg: ["G"] }),
  S("9b", "Collapsing a stayed node", T5, { stay: "D", prev: "D", st: { D: "c" } }),
  S("9c", "A dead end above the focus", T5, { prev: "E", st: { D: "d" } }),
];
