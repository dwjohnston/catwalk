/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLiJUc2spc56txWuXQs
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Where a prompt's reply goes. Pure: it reads the graph and may move the focus,
// but creating the node and the draft is the caller's job.
import { parseAddress } from "../address/address.ts";
import type { Parsed } from "../prompt/prompt.ts";
import { type Graph, exists, hidden, nodeOf, root, setFocus, writingJob } from "./graph.ts";

export type Route =
  | { kind: "moved"; msg: string } // the prompt only moved the focus
  | { kind: "refused"; msg: string }
  | { kind: "new"; parent: string | null; text: string }
  | { kind: "revise"; target: string; text: string };

const noFocus = (g: Graph) =>
  `there's no focus${g.prev ? ` (it was on ${g.prev})` : ""}. Move it with @n4, or say where the reply goes: @n4 …`;

export function route(g: Graph, p: Extract<Parsed, { kind: "prompt" }>): Route {
  const r = where(g, p);
  // A node a background job is still writing has no reply yet: nothing can hang from it or revise it.
  const busy = r.kind === "new" ? r.parent : r.kind === "revise" ? nodeOf(r.target) : null;
  const job = busy ? writingJob(g, busy) : undefined;
  if (job) {
    const what = r.kind === "new" ? "reply under it" : "revise it";
    return { kind: "refused", msg: `${busy} is still being written in the background${job.status === "failed" ? ` (its job failed: :retry ${busy})` : ""}. ${what[0]!.toUpperCase()}${what.slice(1)} once it lands, or branch elsewhere with @n4 ….` };
  }
  return r;
}

function where(g: Graph, p: Extract<Parsed, { kind: "prompt" }>): Route {
  const prefixed = p.ref !== undefined || p.up > 0;

  if (g.stay) {
    if (prefixed && !p.text) {
      const r = setFocus(g, p.ref ?? "");
      if (p.up) return { kind: "refused", msg: `you're staying on ${g.stay}. :unstay first.` };
      return r.ok ? { kind: "moved", msg: r.msg } : { kind: "refused", msg: r.msg };
    }
    if (prefixed) return { kind: "refused", msg: `you're staying on ${g.stay}: every prompt revises it. Type the prompt without a prefix, or :unstay first.` };
    if (!p.text) return { kind: "refused", msg: "nothing to do." };
    return { kind: "revise", target: g.stay, text: p.text };
  }

  let at: string | null;
  if (p.ref !== undefined) {
    const a = parseAddress(p.ref);
    if (!a || !exists(g, p.ref)) return { kind: "refused", msg: `there is no ${p.ref}.` };
    at = p.ref;
  } else {
    at = g.focus;
    if (!at && !(p.op === "new" && !root(g))) return { kind: "refused", msg: noFocus(g) };
  }

  // ^ counts from the focus's node, even when the focus is a section
  for (let i = 0; i < p.up; i++) {
    const n = g.nodes[nodeOf(at!)]!;
    if (!n.parent) return { kind: "refused", msg: `${n.id} is the first reply: there is nothing above it.` };
    at = n.parent;
  }

  if (!p.text) {
    if (!at) return { kind: "refused", msg: "nothing to do." };
    const r = setFocus(g, at);
    return r.ok ? { kind: "moved", msg: r.msg } : { kind: "refused", msg: r.msg };
  }

  if (at && hidden(g, at) && !g.staged.includes(nodeOf(at))) return { kind: "refused", msg: `${at} is hidden under a folded or dead node.` };

  if (p.op === "revise") {
    if (!at) return { kind: "refused", msg: "nothing to revise yet." };
    return { kind: "revise", target: at, text: p.text };
  }

  if (at && p.ref !== undefined && at.includes(".")) return { kind: "refused", msg: `a reply hangs from a node, not a section: @${nodeOf(at)} …` };
  const parent = at ? nodeOf(at) : null;
  if (parent && g.nodes[parent]!.dead) return { kind: "refused", msg: `${parent} is dead. :alive ${parent} first.` };
  if (parent) delete g.nodes[parent]!.folded; // replying under a folded node unfolds it
  return { kind: "new", parent, text: p.text };
}
