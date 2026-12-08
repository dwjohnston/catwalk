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

// Hook behaviour for reed = conversation.
import { relative } from "node:path";
import type { Services } from "../services.ts";
import { readState, writeState } from "../state.ts";
import { renderHtml, renderMarkdown } from "../view/document.ts";
import {
  activeTip, ancestry, deleteExchange, draftChanged, draftHeader, ingest, loadGraph, newExchange, newestExchange,
  oneLine, owningExchange, paths, prepareDraft, readDraft, resolveRef, saveGraph, setStatus, spliceExchange,
  type Exchange, type Graph,
} from "./graph.ts";
import { parsePrefix } from "./prefix.ts";

export const DEFAULT_CONVERSATION = "main";

/** Long chat replies are kept on the node, so nothing said only in chat is lost. */
const CHAT_KEEP_CHARS = 400;

export async function conversationName(svc: Services, root: string): Promise<string> {
  return (await readState(svc.fs, root)).conversation || DEFAULT_CONVERSATION;
}

export async function openGraph(svc: Services, root: string): Promise<Graph> {
  return loadGraph(svc, root, await conversationName(svc, root));
}

/** Write conversation.md and index.html. Returns the path of conversation.md. */
export async function render(svc: Services, root: string, g: Graph): Promise<string> {
  const p = paths(root, g.name);
  const md = renderMarkdown(g);
  await svc.fs.write(p.view, md);
  await svc.fs.write(p.html, renderHtml(g, md));
  return p.view;
}

const q = (s: string) => JSON.stringify(s);

function label(g: Graph, id: string): string {
  const n = g.nodes[id];
  if (!n) return id;
  return n.kind === "option" ? `${id} (option ${q(n.title)})` : `${id} ${q(n.title)}`;
}

export function breadcrumb(g: Graph, id: string | null): string {
  return ancestry(g, id).map((n) => label(g, n.id)).join(" › ") || "(start of conversation)";
}

/** The turn's task and branch: short, never the document itself. */
function turnLines(root: string, g: Graph): string[] {
  const p = paths(root, g.name);
  const pend = g.pending!;
  const ex = g.nodes[pend.target] as Exchange;
  const task = pend.op === "new"
    ? `Write reply ${ex.id}, under ${ex.parent ? label(g, ex.parent) : "nothing (first reply)"}.`
    : `Revise ${ex.id} in place. The draft already holds its current version (rev ${ex.rev}): edit it to address the prompt and keep what still holds.`;
  return [
    task,
    `Branch, root to focus: ${pend.op === "revise" ? breadcrumb(g, ex.id) : `${breadcrumb(g, ex.parent)} › ${ex.id}`}`,
    `Earlier chat turns that are not on this branch are side branches: build on this branch only. Replies on the branch are in ${relative(root, p.nodes) || p.nodes}/<id>.md if you need to re-read one.`,
  ];
}

/** Per-prompt context (Claude Code). Hook context is capped at about 10k characters, so keep it short. */
function turnContext(root: string, g: Graph): string {
  return [
    `<reed-conversation name=${q(g.name)}>`,
    `Write your reply into: ${paths(root, g.name).draft}`,
    ...turnLines(root, g),
    `</reed-conversation>`,
  ].join("\n");
}

export type PromptResult = { block?: string; context?: string };

/** Finish an interrupted turn: a draft that was written but never read in. */
async function settlePending(svc: Services, root: string, g: Graph): Promise<void> {
  if (g.pending && (await draftChanged(svc, root, g))) await ingest(svc, root, g, await readDraft(svc, root, g.name));
  if (g.pending) {
    // Never written: drop an empty new node rather than leave a hole.
    const ex = g.nodes[g.pending.target] as Exchange | undefined;
    if (ex && g.pending.op === "new" && !ex.source) {
      delete g.nodes[ex.id];
      if (g.focus === ex.id) g.focus = ex.parent;
      if (g.active === ex.id) g.active = null;
    }
    delete g.pending;
    await saveGraph(svc, root, g, { op: "abandon" });
  }
}

export async function onPrompt(svc: Services, root: string, prompt: string): Promise<PromptResult> {
  let g = await openGraph(svc, root);
  await settlePending(svc, root, g);
  const parsed = parsePrefix(prompt);
  const view = () => paths(root, g.name).view;

  if (parsed.kind === "command") {
    const msg = await runCommand(svc, root, g, parsed.name, parsed.args);
    g = await openGraph(svc, root);
    await render(svc, root, g);
    return { block: `reed: ${msg}\nView: ${view()}` };
  }

  // Where the new reply goes.
  let anchor = g.focus;
  if (parsed.ref) {
    const id = resolveRef(g, parsed.ref);
    if (!id) return { block: `reed: no node ${parsed.ref}. Focus is ${g.focus ?? "unset"}.` };
    anchor = id;
  }
  for (let i = 0; i < parsed.up; i++) anchor = anchor ? (g.nodes[anchor]?.parent ?? null) : null;

  if (!parsed.text) {
    g.focus = anchor;
    await saveGraph(svc, root, g, { op: "focus", id: anchor });
    await render(svc, root, g);
    return { block: `reed: focus → ${breadcrumb(g, anchor)}\nView: ${view()}` };
  }

  if (parsed.op === "revise") {
    const ex = owningExchange(g, anchor);
    if (!ex) return { block: "reed: nothing to revise yet." };
    g.focus = ex.id;
    g.pending = { op: "revise", target: ex.id, prompt: parsed.text, draftHash: "" };
    await prepareDraft(svc, root, g, "revise", ex.id, parsed.text, turnLines(root, g).join("\n"));
  } else {
    const ex = newExchange(g, parsed.text, anchor, svc.clock.nowIso());
    g.pending = { op: "new", target: ex.id, prompt: "", draftHash: "" };
    await prepareDraft(svc, root, g, "new", ex.id, "", turnLines(root, g).join("\n"));
    await saveGraph(svc, root, g, { op: "prompt", id: ex.id, parent: anchor });
  }
  await render(svc, root, g);
  return { context: turnContext(root, g) };
}

async function runCommand(svc: Services, root: string, g: Graph, name: string, args: string[]): Promise<string> {
  const ref = (r?: string) => (r ? resolveRef(g, r) : (g.focus ?? undefined));
  switch (name) {
    case "dead": {
      const id = ref(args[0]);
      if (!id || !g.nodes[id]) return `no node ${args[0] ?? "in focus"}`;
      setStatus(g, id, "dead");
      if (g.focus === id || (g.focus && ancestry(g, g.focus).some((n) => n.id === id))) g.focus = g.nodes[id]!.parent;
      await saveGraph(svc, root, g, { op: "dead", id });
      return `${id} marked dead end. Focus → ${breadcrumb(g, g.focus)}`;
    }
    case "reopen": {
      const id = ref(args[0]);
      if (!id || !g.nodes[id]) return `no node ${args[0] ?? "in focus"}`;
      setStatus(g, id, "open");
      await saveGraph(svc, root, g, { op: "reopen", id });
      return `${id} reopened`;
    }
    case "new":
    case "conv": {
      const nm = (args[0] || "").replace(/[^\w.-]/g, "");
      if (!nm) return `usage: :${name} <name>`;
      const s = await readState(svc.fs, root);
      s.conversation = nm;
      await writeState(svc.fs, root, s);
      const ng = await loadGraph(svc, root, nm);
      await saveGraph(svc, root, ng, { op: "open" });
      await render(svc, root, ng);
      return `conversation ${q(nm)} (${Object.keys(ng.nodes).length ? "existing" : "new"})`;
    }
    case "delete": {
      const id = args[0] ? ref(args[0]) : newestExchange(g);
      if (!id) return args[0] ? `no node ${args[0]}` : "nothing to delete";
      const err = await deleteExchange(svc, root, g, id);
      if (err) return err;
      await saveGraph(svc, root, g, { op: "delete", id });
      return `${id} deleted. Focus → ${breadcrumb(g, g.focus)}`;
    }
    case "splice": {
      const id = args[0] ? ref(args[0]) : undefined;
      if (!id) return args[0] ? `no node ${args[0]}` : "usage: :splice <id>";
      const err = await spliceExchange(svc, root, g, id);
      if (err) return err;
      await saveGraph(svc, root, g, { op: "splice", id });
      return `${id} spliced out. Focus → ${breadcrumb(g, g.focus)}`;
    }
    case "end": {
      g.focus = activeTip(g);
      await saveGraph(svc, root, g, { op: "focus", id: g.focus });
      return `focus → end of the active branch: ${breadcrumb(g, g.focus)}`;
    }
    case "active": {
      const id = ref(args[0]);
      if (!id || !g.nodes[id]) return `no node ${args[0] ?? "in focus"}`;
      g.active = id;
      await saveGraph(svc, root, g, { op: "active", id });
      return `active branch → ${breadcrumb(g, id)}`;
    }
    case "stage": {
      if (!args.length) {
        delete g.staged;
        await saveGraph(svc, root, g, { op: "stage" });
        return "stage cleared";
      }
      if (args.length > 3) return "usage: :stage <id> [id] [id] (1-3 nodes)";
      const ids: string[] = [];
      for (const a of args) {
        const id = resolveRef(g, a);
        if (!id) return `no node ${a}`;
        if (!ids.includes(id)) ids.push(id);
      }
      g.staged = ids;
      await saveGraph(svc, root, g, { op: "stage", id: ids.join(",") });
      return `${ids.join(", ")} on stage, side by side (:stage alone clears it)`;
    }
    case "map":
      return `focus → ${breadcrumb(g, g.focus)}\nactive → ${breadcrumb(g, activeTip(g))}`;
    default:
      return "prefixes: @n4 …, @B …, = …, @n4= …, ^ …, :dead [id], :reopen <id>, :delete [id], :splice <id>, :end, :active [id], :stage <ids>, :map, :new <name>, :conv <name>";
  }
}

export type StopResult = { block?: string };

export async function onStop(svc: Services, root: string, lastMessage: string, stopHookActive: boolean): Promise<StopResult> {
  const g = await openGraph(svc, root);
  const pend = g.pending;
  if (!pend) return {};
  const p = paths(root, g.name);
  const msg = lastMessage.trim();

  if (await draftChanged(svc, root, g)) {
    const errors = await ingest(svc, root, g, await readDraft(svc, root, g.name));
    if (errors.length && !stopHookActive) {
      return { block: `The reed draft ${p.draft} has problems:\n- ${errors.join("\n- ")}\nFix the draft; keep your chat reply to one line.` };
    }
    if (errors.length) {
      await render(svc, root, g);
      return {};
    }
  } else if (!stopHookActive) {
    // Keep what was said: if the agent answers only in chat again, this is the answer.
    if (msg) {
      pend.said = msg;
      await saveGraph(svc, root, g);
    }
    return {
      block: `Reed conversation mode: write your reply into ${p.draft}, not in the chat. The chat is not kept. Put the whole answer in that file now, then end with a one-line chat message.`,
    };
  } else if (msg || pend.said) {
    // Sent back once already: keep everything said in chat rather than lose it.
    const said = [...new Set([pend.said, msg].filter((x): x is string => !!x))].join("\n\n");
    if (pend.op === "new") {
      await ingest(svc, root, g, draftHeader(pend) + said);
    } else {
      const ex = g.nodes[pend.target] as Exchange;
      ex.chat = said;
      delete g.pending;
      await saveGraph(svc, root, g, { op: "chat-only", id: ex.id });
    }
    await render(svc, root, g);
    return {};
  }

  const fresh = await openGraph(svc, root);
  const ex = fresh.nodes[pend.target] as Exchange | undefined;
  if (ex && msg.length > CHAT_KEEP_CHARS) {
    ex.chat = msg;
    await saveGraph(svc, root, fresh);
  }
  await render(svc, root, fresh);
  return {};
}

/** The conversation part of `catwalk` status, for the user rather than the agent. */
export async function humanStatus(svc: Services, root: string): Promise<string[]> {
  const g = await openGraph(svc, root);
  const p = paths(root, g.name);
  const chain = ancestry(g, g.focus);
  const at = chain.pop();
  const lines = [
    at ? `  📍 at       ${at.id}  ${oneLine(at.kind === "option" ? `option: ${at.title}` : at.title, 60)}` : "  📍 at       (start of conversation)",
  ];
  if (chain.length) lines.push(`              ↳ ${chain.map((n) => n.id).join(" › ")}`);
  const tip = activeTip(g);
  if (tip && tip !== g.focus) lines.push(`  ▶️ active   ${tip}  (:end jumps there)`);
  if (g.staged?.length) lines.push(`  ◆ staged   ${g.staged.join(", ")}`);
  lines.push(`  👁 view     ${relative(root, p.view)}`);
  return lines;
}

/** Context for the start of a session: where the conversation is. */
export async function sessionContext(svc: Services, root: string): Promise<string> {
  const g = await openGraph(svc, root);
  const p = paths(root, g.name);
  return [
    `Reed conversation ${q(g.name)}. Draft (the only file you write for replies): ${p.draft}`,
    `View: ${p.view}`,
    `Focus: ${breadcrumb(g, g.focus)}`,
  ].join("\n");
}

export async function draftPath(svc: Services, root: string): Promise<string> {
  return paths(root, await conversationName(svc, root)).draft;
}
