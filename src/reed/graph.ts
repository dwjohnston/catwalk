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

// The reed conversation graph. Scripts own every structural decision (ids,
// parents, statuses, which file to write); the agent only writes markdown into
// draft.md, which `ingest` turns into nodes.
//
//   .agent-modes/reed/<name>/
//     graph.json       this file's Graph, written only by these scripts
//     events.jsonl     append-only log of every operation
//     draft.md         the ONE file the agent writes
//     nodes/<id>.md    each reply's last ingested draft, for reading back
//     conversation.md  the view (view/document.ts), and index.html
//
// Ids:  n7   a reply: one user prompt and the agent's answer
//       n7b  option B offered in n7's reply (`## option: ...`)
//
// Room is left for open questions (q3) and decisions: not built yet.
import { join } from "node:path";
import { hash, type Services } from "../services.ts";
import { ensureModesDir, modesDir, readJson, writeJson } from "../state.ts";

export type Status = "open" | "dead" | "superseded";

export type Revision = { prompt: string; source: string; at: string };

export type Exchange = {
  kind: "exchange";
  id: string;
  /** A reply or option id; null for the first reply of a conversation. */
  parent: string | null;
  prompt: string;
  /** The ingested draft, verbatim (so a revision can start from it). */
  source: string;
  /** source minus option sections: what is shown as the reply body. */
  body: string;
  title: string;
  status: Status;
  rev: number;
  history: Revision[];
  created: string;
  /** A long chat reply from the turn that wrote this node, kept so it isn't lost. */
  chat?: string;
  /** Option letters handed out so far; letters are never reused. */
  letters?: number;
};

export type Option = {
  kind: "option";
  id: string;
  parent: string;
  title: string;
  body: string;
  status: Status;
};

export type GraphNode = Exchange | Option;

export type Pending = {
  op: "new" | "revise";
  target: string;
  draftHash: string;
  prompt: string;
  /** What the agent said in chat when its turn was sent back for skipping the draft. */
  said?: string;
};

export type Graph = {
  name: string;
  created: string;
  seq: number;
  focus: string | null;
  /** End of the active branch: the newest reply, unless set with `:active`. Revisions don't move it. */
  active?: string | null;
  nodes: Record<string, GraphNode>;
  pending?: Pending;
  /** 1-3 nodes on stage, side by side below the tree (`:stage`). */
  staged?: string[];
};

export function convDir(root: string, name: string): string {
  return join(modesDir(root), "reed", name);
}

export const paths = (root: string, name: string) => {
  const dir = convDir(root, name);
  return {
    dir,
    graph: join(dir, "graph.json"),
    events: join(dir, "events.jsonl"),
    draft: join(dir, "draft.md"),
    nodes: join(dir, "nodes"),
    view: join(dir, "conversation.md"),
    html: join(dir, "index.html"),
  };
};

export async function loadGraph(svc: Services, root: string, name: string): Promise<Graph> {
  return readJson<Graph>(svc.fs, paths(root, name).graph, {
    name,
    created: svc.clock.nowIso(),
    seq: 0,
    focus: null,
    nodes: {},
  });
}

export async function saveGraph(svc: Services, root: string, g: Graph, event?: Record<string, unknown>): Promise<void> {
  await ensureModesDir(svc.fs, root);
  const p = paths(root, g.name);
  await svc.fs.mkdirp(p.nodes);
  await writeJson(svc.fs, p.graph, g);
  if (event) await svc.fs.append(p.events, JSON.stringify({ at: svc.clock.nowIso(), ...event }) + "\n");
}

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

export function exchanges(g: Graph): Exchange[] {
  return Object.values(g.nodes).filter((n): n is Exchange => n.kind === "exchange");
}

export function cmpId(a: string, b: string): number {
  const na = parseInt(a.slice(1)), nb = parseInt(b.slice(1));
  return na !== nb ? na - nb : a.localeCompare(b);
}

/** Options first (they belong to the reply), then follow-up replies in order. */
export function children(g: Graph, id: string | null): GraphNode[] {
  return Object.values(g.nodes)
    .filter((n) => n.parent === id)
    .sort((a, b) => (a.kind === b.kind ? cmpId(a.id, b.id) : a.kind === "option" ? -1 : 1));
}

/** root ... id */
export function ancestry(g: Graph, id: string | null): GraphNode[] {
  const out: GraphNode[] = [];
  let cur = id ? g.nodes[id] : undefined;
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.unshift(cur);
    cur = cur.parent ? g.nodes[cur.parent] : undefined;
  }
  return out;
}

/** The reply a node belongs to: itself, or an option's parent. */
export function owningExchange(g: Graph, id: string | null): Exchange | undefined {
  const n = id ? g.nodes[id] : undefined;
  if (!n) return undefined;
  return n.kind === "exchange" ? n : (g.nodes[n.parent] as Exchange | undefined);
}

export function oneLine(text: string, max = 70): string {
  const line =
    text
      .split("\n")
      .map((l) => l.replace(/^#+\s*|^[-*]\s+|[*_`]/g, "").trim())
      .find((l) => l && !l.startsWith("<!--")) ?? "";
  return line.length > max ? line.slice(0, max - 1) + "…" : line;
}

/** Accepts `n4`, `n4b`, `N4B`, and option letters of the focus's reply (`B`). */
export function resolveRef(g: Graph, ref: string): string | undefined {
  const r = ref.trim();
  if (/^[nN]\d+[a-zA-Z]?$/.test(r)) {
    const id = r.toLowerCase();
    return g.nodes[id] ? id : undefined;
  }
  if (/^[a-zA-Z]$/.test(r)) {
    const ex = owningExchange(g, g.focus);
    const id = ex ? ex.id + r.toLowerCase() : undefined;
    return id && g.nodes[id] ? id : undefined;
  }
  return undefined;
}

/** End of the active branch: g.active, else the newest reply. */
export function activeTip(g: Graph): string | null {
  if (g.active && g.nodes[g.active]) return g.active;
  return newestExchange(g) ?? null;
}

/** The newest reply, for `:delete` with no id. */
export function newestExchange(g: Graph): string | undefined {
  const all = exchanges(g).sort((a, b) => cmpId(a.id, b.id));
  return all[all.length - 1]?.id;
}

// ---------------------------------------------------------------------------
// The draft
// ---------------------------------------------------------------------------

/**
 * The draft's header comment. It carries the turn's task, so an agent whose host
 * can't inject per-prompt context (Copilot) still learns it by reading the draft.
 */
export function draftHeader(p: Pending, note = ""): string {
  const safe = note.replace(/-->/g, "-- >").trim();
  return `<!-- reed: ${p.op === "new" ? "reply" : "revision"} for ${p.target}. Write your whole reply below this comment; it replaces the node on ingest.${safe ? `\n${safe}\n` : " "}-->\n`;
}

export async function readDraft(svc: Services, root: string, name: string): Promise<string> {
  return (await svc.fs.read(paths(root, name).draft)) ?? "";
}

export function stripHeader(draft: string): string {
  return draft.replace(/^\s*<!--\s*reed:[\s\S]*?-->\s*\n?/, "");
}

/** Prepare the draft for the next turn and record what it looked like. */
export async function prepareDraft(
  svc: Services, root: string, g: Graph, op: "new" | "revise", target: string, prompt: string, note = "",
): Promise<void> {
  const ex = g.nodes[target] as Exchange;
  const pending: Pending = { op, target, prompt, draftHash: "" };
  const text = draftHeader(pending, note) + (op === "revise" ? ex.source : "");
  pending.draftHash = hash(text);
  g.pending = pending;
  await saveGraph(svc, root, g);
  await svc.fs.write(paths(root, g.name).draft, text);
}

export async function draftChanged(svc: Services, root: string, g: Graph): Promise<boolean> {
  return !!g.pending && hash(await readDraft(svc, root, g.name)) !== g.pending.draftHash;
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

/** New reply under `parent`. It becomes the focus and the end of the active branch. */
export function newExchange(g: Graph, prompt: string, parent: string | null, at: string): Exchange {
  const id = `n${++g.seq}`;
  const ex: Exchange = {
    kind: "exchange", id, parent, prompt, source: "", body: "", title: oneLine(prompt) || id,
    status: "open", rev: 0, history: [], created: at,
  };
  g.nodes[id] = ex;
  g.focus = id;
  g.active = id;
  return ex;
}

/** Delete a reply that nothing has been built on, with its options. Returns an error, or undefined. */
export function deleteExchange(svc: Services, root: string, g: Graph, id: string): Promise<string | undefined> {
  return removeExchange(svc, root, g, id, false);
}

/**
 * Splice a reply out of a chain: like delete, but its one child reply (if any)
 * moves up to its parent. Refuses a branch point: more than one child reply,
 * or a reply built under one of its options.
 */
export function spliceExchange(svc: Services, root: string, g: Graph, id: string): Promise<string | undefined> {
  return removeExchange(svc, root, g, id, true);
}

async function removeExchange(svc: Services, root: string, g: Graph, id: string, splice: boolean): Promise<string | undefined> {
  const ex = g.nodes[id];
  if (!ex || ex.kind !== "exchange") return `${id} is not a reply`;
  const opts = children(g, id).filter((c): c is Option => c.kind === "option");
  const direct = children(g, id).filter((c): c is Exchange => c.kind === "exchange");
  const underOpts = opts.flatMap((o) => children(g, o.id));
  let child: Exchange | undefined;
  if (splice) {
    if (underOpts.length) return `${id} is a branch point (replies under its options: ${underOpts.map((b) => b.id).join(", ")}): can't splice`;
    if (direct.length > 1) return `${id} is a branch point (replies ${direct.map((b) => b.id).join(", ")}): can't splice`;
    child = direct[0];
  } else if (direct.length || underOpts.length) {
    return `${id} has replies under it (${[...direct, ...underOpts].map((b) => b.id).join(", ")}): delete those first, :splice it, or mark it :dead`;
  }
  if (child) child.parent = ex.parent;
  for (const o of opts) delete g.nodes[o.id];
  const gone = new Set([id, ...opts.map((o) => o.id)]);
  delete g.nodes[id];
  if (g.pending?.target === id) delete g.pending;
  if (g.focus && gone.has(g.focus)) g.focus = child?.id ?? ex.parent;
  if (g.active && gone.has(g.active)) g.active = child?.id ?? null;
  if (g.staged) {
    g.staged = g.staged.filter((s) => !gone.has(s));
    if (!g.staged.length) delete g.staged;
  }
  await svc.fs.remove(join(paths(root, g.name).nodes, `${id}.md`));
  return undefined;
}

export type ParsedDraft = { body: string; options: { title: string; body: string }[] };

/**
 * Draft conventions (optional): `## option: <title>` starts an option section;
 * it runs to the next `#` or `##` heading. Headings in code fences don't count.
 */
export function parseDraft(draft: string): ParsedDraft {
  const lines = stripHeader(draft).replace(/\r\n/g, "\n").split("\n");
  const body: string[] = [];
  const options: { title: string; lines: string[] }[] = [];
  let cur: { title: string; lines: string[] } | null = null;
  let fence = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!fence) {
      const opt = line.match(/^##\s+option\s*:\s*(.+?)\s*$/i);
      if (opt) {
        cur = { title: opt[1]!, lines: [] };
        options.push(cur);
        continue;
      }
      if (/^##?\s/.test(line)) cur = null;
    }
    (cur ? cur.lines : body).push(line);
  }
  return {
    body: body.join("\n").trim(),
    options: options.map((o) => ({ title: o.title, body: o.lines.join("\n").trim() })),
  };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Turn the draft into the pending target's content. Returns validation errors (empty = ok). */
export async function ingest(svc: Services, root: string, g: Graph, draft: string): Promise<string[]> {
  const p = g.pending;
  if (!p) return [];
  const ex = g.nodes[p.target] as Exchange | undefined;
  if (!ex) return [`node ${p.target} no longer exists`];
  const parsed = parseDraft(draft);
  const errors: string[] = [];
  if (!parsed.body && parsed.options.length === 0) errors.push("the draft is empty: write your reply into it");
  if (errors.length) return errors;

  const at = svc.clock.nowIso();
  if (p.op === "revise") {
    ex.history.push({ prompt: ex.prompt, source: ex.source, at });
    ex.rev += 1;
    if (p.prompt) ex.prompt = `${ex.prompt}\n\n↻ ${p.prompt}`;
  }
  ex.source = stripHeader(draft).trim();
  ex.body = parsed.body;
  ex.title = oneLine(parsed.body) || oneLine(ex.prompt) || ex.id;

  // Options: keep letters stable across revisions by matching titles.
  const existing = Object.values(g.nodes).filter((n): n is Option => n.kind === "option" && n.parent === ex.id);
  const used = new Set<string>();
  for (const o of parsed.options) {
    let match = existing.find((e) => !used.has(e.id) && norm(e.title) === norm(o.title));
    if (!match) {
      let letter = ex.letters ?? 0;
      while (g.nodes[ex.id + String.fromCharCode(97 + letter)] && letter < 25) letter++;
      ex.letters = letter + 1;
      const id = ex.id + String.fromCharCode(97 + letter);
      match = { kind: "option", id, parent: ex.id, title: o.title, body: "", status: "open" };
      g.nodes[id] = match;
    }
    match.title = o.title;
    match.body = o.body;
    if (match.status === "superseded") match.status = "open";
    used.add(match.id);
  }
  for (const e of existing) {
    if (used.has(e.id)) continue;
    if (children(g, e.id).length) e.status = "superseded";
    else delete g.nodes[e.id];
  }

  await svc.fs.write(join(paths(root, g.name).nodes, `${ex.id}.md`), `<!-- ${ex.id} · prompt: ${oneLine(ex.prompt, 200)} -->\n${ex.source}\n`);
  delete g.pending;
  await saveGraph(svc, root, g, { op: p.op === "new" ? "reply" : "revise", id: ex.id, rev: ex.rev });
  return [];
}

export function setStatus(g: Graph, id: string, status: Status): void {
  const n = g.nodes[id];
  if (n) n.status = status;
}
