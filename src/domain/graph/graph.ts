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

// The conversation graph and every operation on it, as pure functions.
// Nodes are replies (`n4`); their `##` headings are sections (`n4.1`). The
// focus is where the next reply goes. Nothing here does IO: src/app/ loads
// and saves the graph.
import { type Address, formatAddress, isSection, parseAddress, parseTargets } from "../address/address.ts";
import { type Doc, type Section, carryFolds, dropGhosts, emptyDoc, locate, oneLine, parseDoc, walk, writeDoc, writeSections } from "../document/document.ts";

export type Revision = { prompt: string; source: string; at: string };

export type Node = {
  id: string;
  parent: string | null;
  prompt: string;
  doc: Doc;
  rev: number;
  history: Revision[];
  created: string;
  dead?: boolean;
  folded?: boolean;
  /** A chat reply kept because it never reached the draft. */
  chat?: string;
  /** What this node is for (a todo list, a diagram, Q&A), given to the agent whenever it writes the node. */
  instruction?: string;
};

/** A node deleted by the last command, drawn once as a ghost. */
export type Ghost = { id: string; parent: string | null; op: number };

export type Pending = {
  op: "new" | "revise"; target: string; prompt: string; draftHash: string;
  /** What a new reply took from `Graph.next`, given back if it's dropped unwritten. */
  took?: Next;
};

export type Graph = {
  name: string;
  seq: number;
  focus: string | null;
  /** Where the focus was before it last moved or was lost. */
  prev: string | null;
  /** While set, every prompt revises this node or section. */
  stay: string | null;
  /** Up to 3 nodes drawn side by side below the graph. */
  staged: string[];
  nodes: Record<string, Node>;
  ghosts: Ghost[];
  /** Counts operations, so ghosts can be dropped one operation later. */
  op: number;
  /** The reply the agent is writing this turn. */
  pending?: Pending;
  /** Set up by bare `:stay` and `:instruct …` for the next new reply, which takes it. */
  next?: Next;
};

/** What the next new reply starts with: its instruction, and whether to stay on it. */
export type Next = { instruction?: string; stay?: boolean };

/** The outcome of an operation: a message for the user, and whether it was refused. */
export type Outcome = { ok: boolean; msg: string };
const ok = (msg: string): Outcome => ({ ok: true, msg });
const no = (msg: string): Outcome => ({ ok: false, msg });

export function newGraph(name: string): Graph {
  return { name, seq: 0, focus: null, prev: null, stay: null, staged: [], nodes: {}, ghosts: [], op: 0 };
}

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

const num = (id: string) => Number(id.slice(1).split(".")[0]);
export const nodeOf = (id: string) => id.split(".")[0]!;

export function children(g: Graph, id: string | null): Node[] {
  return Object.values(g.nodes)
    .filter((n) => n.parent === id)
    .sort((a, b) => num(a.id) - num(b.id));
}

export function root(g: Graph): Node | undefined {
  return children(g, null)[0];
}

export function descendants(g: Graph, id: string): string[] {
  const out: string[] = [];
  const go = (x: string) => children(g, x).forEach((c) => (out.push(c.id), go(c.id)));
  go(id);
  return out;
}

/** The node or section above `id`: n4.2.1 → n4.2 → n4 → n4's parent. */
export function parentOf(g: Graph, id: string): string | null {
  const i = id.lastIndexOf(".");
  if (i >= 0) return id.slice(0, i);
  return g.nodes[id]?.parent ?? null;
}

/** `id` and everything above it, nearest first. */
export function lineage(g: Graph, id: string | null): string[] {
  const out: string[] = [];
  for (let x = id; x && !out.includes(x); x = parentOf(g, x)) out.push(x);
  return out;
}

/**
 * The conversation from the first reply down to `id`: each node's prompt and
 * reply, oldest first. A reply that never reached the draft is its kept chat.
 * Nodes in `skip` are left out.
 */
export function branchTranscript(g: Graph, id: string | null, skip: readonly string[] = []): string {
  return lineage(g, id ? nodeOf(id) : null)
    .reverse()
    .filter((x) => !skip.includes(x))
    .map((x) => g.nodes[x])
    .filter((n): n is Node => !!n)
    .map((n) => {
      const reply = (writeDoc(n.doc).trim() || n.chat?.trim()) ?? "";
      const instruction = n.instruction ? ["<instruction>", n.instruction, "</instruction>"] : [];
      return [`<catwalk-node id="${n.id}">`, ...instruction, "<prompt>", n.prompt.trim(), "</prompt>", "<reply>", reply || "(no reply)", "</reply>", "</catwalk-node>"].join("\n");
    })
    .join("\n\n");
}

export function sectionAt(g: Graph, id: string): Section | undefined {
  const a = parseAddress(id);
  if (!a || !isSection(a)) return undefined;
  const n = g.nodes[a.node];
  if (!n) return undefined;
  // a section under a ghost is gone with it
  for (let k = 1; k <= a.path.length; k++) if (locate(n.doc, a.path.slice(0, k))?.section.ghost !== undefined) return undefined;
  return locate(n.doc, a.path)?.section;
}

export function exists(g: Graph, id: string): boolean {
  return id.includes(".") ? sectionAt(g, id) !== undefined : g.nodes[id] !== undefined;
}

const isFolded = (g: Graph, id: string) => (id.includes(".") ? sectionAt(g, id)?.folded : g.nodes[id]?.folded) === true;
const isDead = (g: Graph, id: string) => !id.includes(".") && g.nodes[id]?.dead === true;

/** Hidden: something above it is folded or dead. */
export function hidden(g: Graph, id: string): boolean {
  return lineage(g, id).slice(1).some((x) => isFolded(g, x) || isDead(g, x));
}

/** Every section id of a node, depth first. */
export function sectionIds(g: Graph, nodeId: string): string[] {
  const n = g.nodes[nodeId];
  return n ? walk(n.doc).map((w) => formatAddress({ node: nodeId, path: w.path })).filter((id) => sectionAt(g, id)) : [];
}

export function title(n: Node): string {
  return oneLine(n.doc.preamble) || oneLine(n.doc.sections[0]?.heading ?? "") || oneLine(n.prompt) || n.id;
}

// ---------------------------------------------------------------------------
// Focus
// ---------------------------------------------------------------------------

function loseFocus(g: Graph, why: string): string {
  g.prev = g.focus;
  g.focus = null;
  return ` The focus was lost: ${why}. Move it with @<node> before the next prompt.`;
}

export function setFocus(g: Graph, id: string): Outcome {
  if (!exists(g, id)) return no(`there is no ${id}.`);
  if (hidden(g, id) && !g.staged.includes(nodeOf(id))) return no(`${id} is hidden under a folded or dead node. Only a staged node can be focused while hidden.`);
  if (g.focus !== id) {
    g.prev = g.focus;
    g.focus = id;
  }
  let msg = `focus on ${id}.`;
  if (g.stay && g.stay !== id) {
    msg += ` No longer staying on ${g.stay}.`;
    g.stay = null;
  }
  return ok(msg);
}

/** After `ids` were hidden or removed: is the focus (or the stay) now on or under one of them? */
function checkFocus(g: Graph, ids: string[], verb: string, includeSelf: boolean): string {
  let msg = "";
  if (g.stay && lineage(g, g.stay).some((x) => ids.includes(x))) {
    g.stay = null;
    if (g.focus && ids.includes(g.focus)) return loseFocus(g, `${g.focus} was ${verb}`);
  }
  if (!g.focus) return msg;
  const line = lineage(g, g.focus);
  const hit = (includeSelf ? line : line.slice(1)).find((x) => ids.includes(x));
  const removed = !exists(g, g.focus);
  if ((hit && !g.staged.includes(nodeOf(g.focus))) || removed) msg += loseFocus(g, `${hit ?? g.focus} was ${verb}`);
  return msg;
}

// ---------------------------------------------------------------------------
// Targets
// ---------------------------------------------------------------------------

type Resolved = { nodes: string[]; sections: Address[]; range: boolean };

function resolve(g: Graph, args: string[]): Resolved | string {
  const t = parseTargets(args);
  if (typeof t === "string") return t;
  if (t.kind === "set") {
    for (const a of t.items) if (!exists(g, formatAddress(a))) return `there is no ${formatAddress(a)}`;
    return { nodes: t.items.filter((a) => !isSection(a)).map((a) => a.node), sections: t.items.filter(isSection), range: false };
  }
  const from = formatAddress(t.from), to = formatAddress(t.to);
  if (!exists(g, from)) return `there is no ${from}`;
  if (!exists(g, to)) return `there is no ${to}`;
  if (!isSection(t.from)) {
    const chain = lineage(g, to);
    const i = chain.indexOf(from);
    if (i < 0) return `${from}..${to} isn't a range: ${from} must be above ${to} on one branch`;
    return { nodes: chain.slice(0, i + 1).reverse(), sections: [], range: true };
  }
  const a = t.from.path[t.from.path.length - 1]!, b = t.to.path[t.to.path.length - 1]!;
  if (a > b) return `${from}..${to} runs backwards`;
  const base = t.from.path.slice(0, -1);
  const sections: Address[] = [];
  for (let k = a; k <= b; k++) sections.push({ node: t.from.node, path: [...base, k] });
  return { nodes: [], sections, range: true };
}

const noSections = (cmd: string, r: Resolved) => (r.sections.length ? `:${cmd} takes nodes, not sections (${r.sections.map(formatAddress).join(", ")})` : undefined);

/** Drop sections already inside another listed section, then sort deepest-last-first for safe removal. */
function topSections(list: Address[]): Address[] {
  const ids = list.map(formatAddress);
  return list.filter((a) => !ids.some((o) => formatAddress(a).startsWith(`${o}.`)));
}

// ---------------------------------------------------------------------------
// Ghosts: what the last command deleted is drawn once, then dropped
// ---------------------------------------------------------------------------

/** Call at the start of every operation; call the result at its end. */
export function beginOp(g: Graph): () => void {
  const op = ++g.op;
  return () => {
    g.ghosts = g.ghosts.filter((x) => x.op >= op);
    for (const n of Object.values(g.nodes)) dropGhosts(n.doc, op);
  };
}

// ---------------------------------------------------------------------------
// Replies
// ---------------------------------------------------------------------------

export function newNode(g: Graph, parent: string | null, prompt: string, at: string): Node {
  const id = `n${++g.seq}`;
  const n: Node = { id, parent, prompt, doc: emptyDoc(), rev: 0, history: [], created: at };
  g.nodes[id] = n;
  g.prev = g.focus;
  g.focus = id;
  return n;
}

/** The text a revision starts from: the whole node, or one section written as `##`. */
export function revisionSource(g: Graph, target: string): string {
  if (!target.includes(".")) return writeDoc(g.nodes[target]!.doc);
  return writeSections([sectionAt(g, target)!]);
}

/** Put the agent's draft into the pending target. Returns problems, or none. */
export function applyReply(g: Graph, draft: string, at: string): string[] {
  const p = g.pending;
  if (!p) return [];
  const n = g.nodes[nodeOf(p.target)];
  if (!n || !exists(g, p.target)) return [`${p.target} no longer exists`];
  const text = draft.trim();
  if (!text) return ["the draft is empty: write your reply into it"];
  if (p.op === "revise") {
    n.history.push({ prompt: n.prompt, source: writeDoc(n.doc), at });
    n.rev += 1;
    if (p.prompt) n.prompt = `${n.prompt}\n\n↻ ${p.prompt}`;
  }
  if (!p.target.includes(".")) {
    const doc = parseDoc(text);
    carryFolds(n.doc, doc);
    n.doc = doc;
  } else {
    const a = parseAddress(p.target)!;
    const hit = locate(n.doc, a.path)!;
    const parsed = parseDoc(text);
    let replacement: Section[];
    if (!parsed.sections.length) replacement = [{ ...hit.section, body: parsed.preamble }];
    else {
      replacement = parsed.sections;
      if (parsed.preamble) replacement[0]!.body = [parsed.preamble, replacement[0]!.body].filter(Boolean).join("\n\n");
      if (hit.section.folded) replacement[0]!.folded = true;
    }
    hit.list.splice(hit.index, 1, ...replacement);
  }
  delete g.pending;
  return [];
}

// ---------------------------------------------------------------------------
// Navigation commands
// ---------------------------------------------------------------------------

export function dead(g: Graph, args: string[], alive: boolean): Outcome {
  const r = resolve(g, args);
  if (typeof r === "string") return no(r);
  const bad = noSections(alive ? "alive" : "dead", r);
  if (bad) return no(bad);
  for (const id of r.nodes) {
    if (alive) delete g.nodes[id]!.dead;
    else g.nodes[id]!.dead = true;
  }
  if (alive) return ok(`${r.nodes.join(", ")} alive again.`);
  return ok(`${r.nodes.join(", ")} marked dead.${checkFocus(g, r.nodes, "marked dead", true)}`);
}

export function fold(g: Graph, args: string[], unfold: boolean): Outcome {
  const r = resolve(g, args);
  if (typeof r === "string") return no(r);
  const ids = [...r.nodes, ...r.sections.map(formatAddress)];
  for (const id of ids) {
    const target = id.includes(".") ? sectionAt(g, id)! : g.nodes[id]!;
    if (unfold) delete target.folded;
    else target.folded = true;
  }
  if (unfold) return ok(`${ids.join(", ")} unfolded.`);
  // Folding the focus itself keeps it; folding above it, or folding a stayed node, loses it.
  const stayHit = g.stay && ids.includes(g.stay) ? loseFocus(g, `${g.stay} is stayed and was folded`) : "";
  if (stayHit) g.stay = null;
  return ok(`${ids.join(", ")} folded.${stayHit || checkFocus(g, ids, "folded", false)}`);
}

export function remove(g: Graph, args: string[], mode: "delete" | "force" | "splice"): Outcome {
  const r = resolve(g, args);
  if (typeof r === "string") return no(r);
  const out: string[] = [];
  if (r.sections.length) {
    for (const a of topSections(r.sections)) locate(g.nodes[a.node]!.doc, a.path)!.section.ghost = g.op;
    out.push(`${topSections(r.sections).map(formatAddress).join(", ")} deleted${mode === "delete" ? "" : ` (for sections :${mode === "force" ? "delete --force" : "splice"} is :delete)`}.`);
  }
  if (r.nodes.length) {
    const set = new Set(r.nodes);
    if (mode === "delete") {
      for (const id of r.nodes) {
        const below = children(g, id).filter((c) => !set.has(c.id));
        if (below.length) return no(`${id} has replies below it (${below.map((c) => c.id).join(", ")}). Use :delete --force to delete them too, or :splice to keep them.`);
      }
    }
    if (mode === "force") for (const id of r.nodes) descendants(g, id).forEach((d) => set.add(d));
    if (mode === "splice") {
      const roots = children(g, null).filter((n) => !set.has(n.id)).length + r.nodes.filter((id) => g.nodes[id]!.parent === null).reduce((k, id) => k + children(g, id).filter((c) => !set.has(c.id)).length, 0);
      if (roots > 1) return no("splicing out the first node would leave more than one first node.");
    }
    const survivor = (id: string | null): string | null => {
      let x = id;
      while (x && set.has(x)) x = g.nodes[x]!.parent;
      return x;
    };
    for (const id of set) {
      const n = g.nodes[id]!;
      if (mode === "splice" || !set.has(n.parent ?? "")) g.ghosts.push({ id, parent: survivor(n.parent), op: g.op });
    }
    if (mode === "splice") for (const n of Object.values(g.nodes)) if (!set.has(n.id) && n.parent && set.has(n.parent)) n.parent = survivor(n.parent);
    for (const id of set) delete g.nodes[id];
    g.staged = g.staged.filter((x) => !set.has(x));
    if (g.pending && set.has(nodeOf(g.pending.target))) delete g.pending;
    const sorted = [...set].sort((a, b) => num(a) - num(b));
    out.push(`${sorted.join(", ")} ${mode === "splice" ? "spliced out: their replies moved up" : "deleted"}.`);
  }
  const msg = out.join(" ");
  if (g.stay && !exists(g, g.stay)) g.stay = null;
  if (g.focus && !exists(g, g.focus)) return ok(msg + loseFocus(g, `${g.focus} was deleted`));
  return ok(msg);
}

export function squash(g: Graph, args: string[], at: string): Outcome {
  const r = resolve(g, args);
  if (typeof r === "string") return no(r);
  if (!r.range) return no(":squash takes a range, e.g. n2..n4 or n4.1..n4.3");
  if (r.sections.length) {
    if (r.sections.length < 2) return no("give at least two sections to squash.");
    const n = g.nodes[r.sections[0]!.node]!;
    n.history.push({ prompt: n.prompt, source: writeDoc(n.doc), at });
    const first = locate(n.doc, r.sections[0]!.path)!;
    const merged = first.list.slice(first.index, first.index + r.sections.length);
    const into = merged[0]!;
    into.body = merged.map((s) => s.body).filter(Boolean).join("\n\n");
    into.sections = merged.flatMap((s) => s.sections);
    first.list.splice(first.index + 1, merged.length - 1);
    const id = formatAddress(r.sections[0]!);
    const ids = r.sections.map(formatAddress);
    for (const k of ["focus", "stay"] as const) if (g[k] && ids.some((x) => g[k] === x || g[k]!.startsWith(`${x}.`))) g[k] = id;
    return ok(`${ids[0]}..${ids[ids.length - 1]} squashed into ${id}.`);
  }
  const chain = r.nodes;
  if (chain.length < 2) return no("give at least two nodes to squash.");
  const top = g.nodes[chain[0]!]!;
  top.history.push({ prompt: top.prompt, source: writeDoc(top.doc), at });
  top.rev += 1;
  top.doc = parseDoc(chain.map((id) => writeDoc(g.nodes[id]!.doc)).filter(Boolean).join("\n\n"));
  top.prompt = chain.map((id) => g.nodes[id]!.prompt).join("\n\n");
  const rest = new Set(chain.slice(1));
  for (const n of Object.values(g.nodes)) if (n.parent && rest.has(n.parent) && !rest.has(n.id)) n.parent = top.id;
  for (const id of rest) delete g.nodes[id];
  const redirect = (x: string | null) => (x && rest.has(nodeOf(x)) ? top.id : x);
  g.focus = redirect(g.focus);
  g.stay = redirect(g.stay);
  g.staged = [...new Set(g.staged.map((x) => redirect(x)!))];
  if (g.pending && rest.has(nodeOf(g.pending.target))) delete g.pending;
  return ok(`${chain.join(", ")} squashed into ${top.id}.`);
}

export function extract(g: Graph, args: string[], at: string): Outcome {
  const dest = args[args.length - 1] ?? "";
  if (!dest.startsWith("@")) return no("usage: :extract <sections of one node> @<node>, e.g. :extract n4.2 n4.3 @n2");
  const parent = dest.slice(1).toLowerCase();
  if (!g.nodes[parent]) return no(`there is no node ${parent}.`);
  const r = resolve(g, args.slice(0, -1));
  if (typeof r === "string") return no(r);
  if (r.nodes.length || !r.sections.length) return no(":extract takes sections, not whole nodes.");
  const from = r.sections[0]!.node;
  if (r.sections.some((a) => a.node !== from)) return no(":extract takes sections of one node.");
  const src = g.nodes[from]!;
  const tops = topSections(r.sections).sort((a, b) => formatAddress(a).localeCompare(formatAddress(b), "en", { numeric: true }));
  const picked = tops.map((a) => locate(src.doc, a.path)!.section);
  const ids = tops.map(formatAddress);
  src.history.push({ prompt: src.prompt, source: writeDoc(src.doc), at });
  const copy = (s: Section): Section => ({ heading: s.heading, body: s.body, sections: s.sections.map(copy), ...(s.folded ? { folded: true } : {}) });
  const focus = g.focus, stay = g.stay;
  const n = newNode(g, parent, `Extracted from ${from}: ${picked.map((s) => s.heading).join(", ")}`, at);
  n.doc = { preamble: "", sections: picked.map(copy) };
  const pickedSet = new Set(picked);
  const prune = (list: Section[]): Section[] => list.filter((s) => !pickedSet.has(s)).map((s) => ((s.sections = prune(s.sections)), s));
  src.doc.sections = prune(src.doc.sections);
  g.focus = focus;
  g.prev = null;
  const inside = (x: string | null) => !!x && ids.some((i) => x === i || x.startsWith(`${i}.`));
  if (inside(focus)) g.focus = n.id;
  if (inside(stay)) g.stay = n.id;
  return ok(`${ids.join(", ")} extracted into ${n.id}, under ${parent}.`);
}

export function stage(g: Graph, args: string[]): Outcome {
  if (!args.length) {
    g.staged = [];
    return ok("stage cleared.");
  }
  const r = resolve(g, args);
  if (typeof r === "string") return no(r);
  const bad = noSections("stage", r);
  if (bad) return no(bad);
  if (r.nodes.length > 3) return no("at most 3 nodes can be on stage.");
  g.staged = r.nodes;
  return ok(`${r.nodes.join(", ")} on stage.`);
}

/** `:stay <node or section>`, or bare `:stay` for the focus. */
/**
 * `:stay [node|section]`. Like a prompt, bare `:stay` means the next new reply:
 * once it's written, every prompt revises it. `=:stay` stays on the focus.
 */
export function stay(g: Graph, args: string[], focus = false): Outcome {
  if (!args.length && !focus) {
    if (g.stay) return ok(`already staying on ${g.stay}: every prompt revises it. :unstay first to stay on a new reply.`);
    g.next = { ...g.next, stay: true };
    return ok("the next new reply will be stayed on: once it's written, every prompt revises it until :unstay. To stay on the focus, use =:stay.");
  }
  if (!args.length && !g.focus) return no("there's no focus to stay on. Use =:stay <node or section>, e.g. :stay n4.");
  const a = args.length === 0 ? parseAddress(g.focus!) : args.length === 1 ? parseAddress(args[0]!) : undefined;
  if (!a) return no("usage: :stay [node or section], e.g. :stay n4 or :stay n4.2. =:stay stays on the focus; bare :stay, on the next new reply.");
  const id = formatAddress(a);
  const f = setFocus(g, id);
  if (!f.ok) return f;
  g.stay = id;
  return ok(`staying on ${id}: every prompt revises it until :unstay.`);
}

export function unstay(g: Graph): Outcome {
  if (g.next?.stay) {
    clearNext(g, "stay");
    if (!g.stay) return ok("the next new reply won't be stayed on.");
  }
  if (!g.stay) return ok("not staying on anything.");
  const was = g.stay;
  g.stay = null;
  return ok(`no longer staying on ${was}. Prompts use the prefixes again.`);
}

/** Where a bare or `=` `:instruct` goes: the focus, a stayed node, or the next new reply. */
function instructTarget(g: Graph, focus: boolean): { id: string } | { next: true } | Outcome {
  if (focus) return g.focus ? { id: nodeOf(g.focus) } : no("there's no focus. Use :instruct <node> <text>, e.g. :instruct n4 a todo list: one checkbox per item.");
  // While staying, a prompt revises the stayed node, so an instruction goes there too.
  return g.stay ? { id: nodeOf(g.stay) } : { next: true };
}

function clearNext(g: Graph, key: keyof Next): void {
  if (!g.next) return;
  delete g.next[key];
  if (!Object.keys(g.next).length) delete g.next;
}

/**
 * `:instruct [node] [text]`: says what a node is for, e.g. "a todo list: one
 * checkbox per item". The agent gets it every time it writes or revises that
 * node, so the prompts can stay short. Without text it shows the instruction.
 * Like a prompt, without a node it means the next new reply (or the stayed
 * node, while staying), and `=:instruct` means the focus.
 */
export function instruct(g: Graph, args: string[], focus = false): Outcome {
  const a = args.length ? parseAddress(args[0]!) : undefined;
  if (a && isSection(a)) return no(`an instruction goes on a node, not a section: use :instruct ${a.node} …`);
  const text = (a ? args.slice(1) : args).join(" ").trim();
  const t = a ? { id: a.node } : instructTarget(g, focus);
  if ("ok" in t) return t;
  if ("next" in t) {
    if (!text) return ok(g.next?.instruction ? `the next new reply's instruction: ${g.next.instruction}` : "the next new reply has no instruction. Set one with :instruct <text>, or use =:instruct for the focus.");
    g.next = { ...g.next, instruction: text };
    return ok(`the next new reply's instruction is now: ${text}`);
  }
  const id = t.id;
  const n = g.nodes[id];
  if (!n) return no(`there is no ${id}.`);
  if (!text) return ok(n.instruction ? `${id}'s instruction: ${n.instruction}` : `${id} has no instruction. Set one with :instruct ${id} <text>.`);
  n.instruction = text;
  return ok(`${id}'s instruction is now: ${text}`);
}

export function uninstruct(g: Graph, args: string[], focus = false): Outcome {
  const a = args.length === 1 ? parseAddress(args[0]!) : undefined;
  if (args.length && (!a || isSection(a))) return no("usage: :uninstruct [node], e.g. :uninstruct n4. =:uninstruct clears the focus's; bare :uninstruct, the next new reply's.");
  const t = a ? { id: a.node } : instructTarget(g, focus);
  if ("ok" in t) return t;
  if ("next" in t) {
    if (!g.next?.instruction) return ok("the next new reply has no instruction.");
    clearNext(g, "instruction");
    return ok("the next new reply's instruction is cleared.");
  }
  const id = t.id;
  const n = g.nodes[id];
  if (!n) return no(`there is no ${id}.`);
  if (!n.instruction) return ok(`${id} has no instruction.`);
  delete n.instruction;
  return ok(`${id}'s instruction is cleared.`);
}

/** A new reply was made: it takes what was set up for it. Returns what it took, to give back if the turn is dropped. */
export function takeNext(g: Graph, id: string): Next | undefined {
  const next = g.next;
  if (!next) return undefined;
  delete g.next;
  if (next.instruction) g.nodes[id]!.instruction = next.instruction;
  if (next.stay) g.stay = id;
  return next;
}

/** The new reply was dropped before it was written: set its setup aside for the next one. */
export function giveBackNext(g: Graph, id: string, next: Next): void {
  g.next = { ...next, ...g.next };
  if (g.stay === id) g.stay = null;
}

/** From a node, follow the newest living reply down to a leaf. */
export function branchEnd(g: Graph, from: string): string {
  let x = from;
  for (;;) {
    const next = children(g, x).filter((c) => !c.dead).pop();
    if (!next) return x;
    x = next.id;
  }
}

export function end(g: Graph): Outcome {
  const start = g.focus ? nodeOf(g.focus) : root(g)?.id;
  if (!start) return no("the conversation is empty.");
  return setFocus(g, branchEnd(g, start));
}

export function active(g: Graph, args: string[]): Outcome {
  const a = args.length === 1 ? parseAddress(args[0]!) : undefined;
  if (!a || isSection(a)) return no("usage: :active <node>: makes the branch through that node active and moves the focus to its end.");
  if (!g.nodes[a.node]) return no(`there is no ${a.node}.`);
  return setFocus(g, branchEnd(g, a.node));
}

/** A text outline of the graph, for `:map`. */
export function map(g: Graph): string {
  const lines: string[] = [];
  const onBranch = new Set(lineage(g, g.focus).map(nodeOf));
  const go = (id: string, depth: number) => {
    const n = g.nodes[id]!;
    const marks = [
      g.focus && nodeOf(g.focus) === id ? (g.focus === id ? "* focus" : `* focus on ${g.focus}`) : "",
      g.stay && nodeOf(g.stay) === id ? `= stayed${g.stay === id ? "" : ` on ${g.stay}`}` : "",
      n.dead ? "✕ dead" : "",
      n.folded ? `▸ folded, ${descendants(g, id).length} below` : "",
      g.staged.includes(id) ? "◆ staged" : "",
      n.instruction ? `✎ ${n.instruction}` : "",
    ].filter(Boolean);
    lines.push(`${"  ".repeat(depth)}${onBranch.has(id) ? "│" : "·"} ${id} ${title(n)}${marks.length ? `  [${marks.join(", ")}]` : ""}`);
    if (!n.folded && !n.dead) children(g, id).forEach((c) => go(c.id, depth + 1));
  };
  children(g, null).forEach((c) => go(c.id, 0));
  if (!lines.length) return "the conversation is empty.";
  if (!g.focus) lines.push(`No focus${g.prev ? ` (it was on ${g.prev})` : ""}. Move it with @<node>.`);
  return lines.join("\n");
}
