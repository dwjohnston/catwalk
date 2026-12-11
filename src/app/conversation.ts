/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLiJUc2spc56txWuXQs
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// A turn in catwalk mode: a prompt prepares the draft, the agent writes it, and
// the Stop hook takes it into the graph. Navigation commands run here too, with
// no model turn.
import { join, relative } from "node:path";
import { writeDoc } from "../domain/document/document.ts";
import * as G from "../domain/graph/graph.ts";
import { route } from "../domain/graph/route.ts";
import { parsePrompt } from "../domain/prompt/prompt.ts";
import { document } from "../domain/view/view.ts";
import { type Deps, hash } from "./deps.ts";
import type { Host } from "./hooks.ts";
import * as J from "./jobs.ts";
import { withLock } from "./lock.ts";
import { catwalkDir, ensureDir, readState, writeJson } from "./state.ts";

/** A long chat reply is kept on the node, so nothing said only in chat is lost. */
const CHAT_KEEP_CHARS = 400;

export function paths(root: string, name: string) {
  const dir = join(catwalkDir(root), "conversations", name);
  return {
    dir, graph: join(dir, "graph.json"), draft: join(dir, "draft.md"), view: join(dir, "conversation.md"), nodes: join(dir, "nodes"), events: join(dir, "events.jsonl"),
    drafts: join(dir, "drafts"), jobs: join(dir, "jobs"), lock: join(dir, "graph.lock"), locks: join(dir, "locks"),
  };
}

export type Conv = { g: G.Graph; p: ReturnType<typeof paths> };

export async function openConv(d: Deps, root: string, name?: string): Promise<Conv> {
  const n = name ?? (await readState(d, root)).conversation;
  const p = paths(root, n);
  const text = await d.fs.read(p.graph);
  let g = G.newGraph(n);
  if (text) {
    try {
      g = { ...g, ...(JSON.parse(text) as G.Graph) };
    } catch {
      /* a broken graph starts again rather than breaking the session */
    }
  }
  return { g, p };
}

/**
 * Open the conversation holding its graph lock, run `fn`, and release. Every change to
 * graph.json goes through here: the hooks of the main session and of background workers run at once.
 */
export async function withConv<T>(d: Deps, root: string, fn: (c: Conv) => Promise<T>, name?: string): Promise<T> {
  const n = name ?? (await readState(d, root)).conversation;
  return withLock(d, paths(root, n).lock, async () => fn(await openConv(d, root, n)));
}

export async function saveConv(d: Deps, root: string, c: Conv, event?: Record<string, unknown>): Promise<void> {
  await ensureDir(d, root);
  await writeJson(d, c.p.graph, c.g);
  for (const n of Object.values(c.g.nodes)) {
    if ((c.g.pending?.target === n.id && c.g.pending.op === "new") || G.writingJob(c.g, n.id)) continue;
    await d.fs.write(join(c.p.nodes, `${n.id}.md`), `<!-- ${n.id} · prompt: ${n.prompt.split("\n")[0]} -->\n${writeDoc(n.doc)}\n`);
  }
  for (const x of c.g.ghosts) if (!c.g.nodes[x.id]) await d.fs.remove(join(c.p.nodes, `${x.id}.md`));
  await d.fs.write(c.p.view, document(c.g));
  if (event) await d.fs.append(c.p.events, `${JSON.stringify({ at: d.clock.nowIso(), ...event })}\n`);
}

// ---------------------------------------------------------------------------
// The draft
// ---------------------------------------------------------------------------

export function header(g: G.Graph, root: string, p: ReturnType<typeof paths>, pend: G.Pending = g.pending!): string {
  const t = pend.target;
  const task = pend.op === "new"
    ? `Write reply ${t}, under ${g.nodes[t]!.parent ?? "nothing (the first reply)"}.`
    : t.includes(".")
      ? `Revise section ${t} in place. Below is its current text: edit it to answer the prompt, and keep what still holds. Only this section changes.`
      : `Revise ${t} in place. Below is its current text (rev ${g.nodes[t]!.rev}): edit it to answer the prompt, and keep what still holds.`;
  const branch = G.lineage(g, G.nodeOf(t)).reverse().join(" › ");
  return [
    `<!-- catwalk: ${task}`,
    `Branch, first reply to this one: ${branch}. Replies on it are in ${relative(root, p.nodes)}/<id>.md.`,
    "Write your whole reply below this comment. It replaces what's here when your turn ends.",
    "-->",
    "",
  ].join("\n").replace(/-->(?=[\s\S]*-->)/g, "-- >");
}

export const stripHeader = (draft: string) => draft.replace(/^\s*<!--\s*catwalk:[\s\S]*?-->\s*\n?/, "");

async function prepareDraft(d: Deps, root: string, c: Conv, op: "new" | "revise", target: string, prompt: string): Promise<void> {
  c.g.pending = { op, target, prompt, draftHash: "" };
  const text = header(c.g, root, c.p) + (op === "revise" ? G.revisionSource(c.g, target) : "");
  c.g.pending.draftHash = hash(text);
  await d.fs.write(c.p.draft, text);
}

async function draftChanged(d: Deps, c: Conv): Promise<boolean> {
  return !!c.g.pending && hash((await d.fs.read(c.p.draft)) ?? "") !== c.g.pending.draftHash;
}

function ingest(d: Deps, c: Conv, draft: string): string[] {
  return G.applyReply(c.g, stripHeader(draft), d.clock.nowIso());
}

/** Finish a turn that was interrupted: take a draft that was written, or drop an empty new node. */
async function settle(d: Deps, c: Conv): Promise<void> {
  const pend = c.g.pending;
  if (!pend) return;
  if (await draftChanged(d, c)) {
    const errors = await ingest(d, c, (await d.fs.read(c.p.draft)) ?? "");
    if (!errors.length) return;
  }
  delete c.g.pending;
  const n = c.g.nodes[pend.target];
  if (pend.op === "new" && n && !n.doc.preamble && !n.doc.sections.length) {
    delete c.g.nodes[n.id];
    if (c.g.focus === n.id) c.g.focus = n.parent;
  }
}

// ---------------------------------------------------------------------------
// Prompts and commands
// ---------------------------------------------------------------------------

/** Starts the message for a prompt or command catwalk refused, so it stands out. */
export const REFUSED = "⚠️⚠️⚠️ refused: ";

export type PromptResult = { block?: string; context?: string };

function runCommand(c: Conv, name: string, args: string[], at: string): G.Outcome {
  const g = c.g;
  switch (name) {
    case "dead": return G.dead(g, args, false);
    case "alive": return G.dead(g, args, true);
    case "delete": {
      const force = args.includes("--force");
      return G.remove(g, args.filter((a) => a !== "--force"), force ? "force" : "delete");
    }
    case "splice": return G.remove(g, args, "splice");
    case "squash": return G.squash(g, args, at);
    case "extract": return G.extract(g, args, at);
    case "fold": return G.fold(g, args, false);
    case "unfold": return G.fold(g, args, true);
    case "stage": return G.stage(g, args);
    case "stay": return G.stay(g, args);
    case "unstay": return G.unstay(g);
    case "end": return G.end(g);
    case "active": return G.active(g, args);
    case "map": return { ok: true, msg: `\n${G.map(g)}` };
    default: return { ok: true, msg: HELP };
  }
}

export const HELP = `in catwalk mode, start a prompt with:
  (nothing) reply under the focus     = …      revise the focus
  @n4 …     reply under n4            @n4= …   revise n4 (@n4.2= … one section)
  ^ …, ^^ … reply under the focus's parent, grandparent
  @n4       alone: move the focus
commands (no model turn; addresses n4, n4.2, ranges n1..n5, sets n1 n3):
  :dead <set>  :alive <set>  :delete [--force] <range|set>  :splice <range|set>
  :squash <range>  :extract <sections> @<node>  :fold <range|set>  :unfold <range|set>
  :stage [up to 3 nodes]  :stay [node|section]  :unstay  :end  :active <node>  :map
  with /catwalk set jobs on: :jobs  :kill <node>  :retry <node>`;

function turnContext(root: string, c: Conv): string {
  const pend = c.g.pending!;
  return [
    `<catwalk-conversation name=${JSON.stringify(c.g.name)}>`,
    `Write your reply into: ${c.p.draft}`,
    pend.op === "new"
      ? `This is a new reply, ${pend.target}, under ${c.g.nodes[pend.target]!.parent ?? "nothing (the first reply)"}.`
      : `This is a revision of ${pend.target}. The draft holds its current text.`,
    `Branch: ${G.lineage(c.g, G.nodeOf(pend.target)).reverse().join(" › ")}. Earlier replies are in ${relative(root, c.p.nodes)}/<id>.md.`,
    "</catwalk-conversation>",
  ].join("\n");
}

export async function onPrompt(d: Deps, root: string, prompt: string, host: Host = "claude"): Promise<PromptResult> {
  const jobs = (await readState(d, root)).jobs === true;
  return withConv(d, root, (c) => prompted(d, root, c, prompt, jobs, host));
}

async function prompted(d: Deps, root: string, c: Conv, prompt: string, jobs: boolean, host: Host): Promise<PromptResult> {
  await settle(d, c);
  await J.reap(d, c);
  const done = G.beginOp(c.g);
  const parsed = parsePrompt(prompt);
  const at = d.clock.nowIso();
  const view = relative(root, c.p.view);

  if (parsed.kind === "command") {
    const r = J.COMMANDS.has(parsed.name) ? await J.command(d, root, c, parsed.name, parsed.args, host) : runCommand(c, parsed.name, parsed.args, at);
    // a node a command removed takes its running job with it
    await J.dropOrphans(d, c);
    done();
    await saveConv(d, root, c, r.ok ? { op: parsed.name, args: parsed.args } : undefined);
    return { block: `catwalk: ${r.ok ? "" : REFUSED}${r.msg}\nView: ${view}` };
  }

  const r = route(c.g, parsed);
  done();
  if (r.kind === "refused" || r.kind === "moved") {
    await saveConv(d, root, c, r.kind === "moved" ? { op: "focus", id: c.g.focus } : undefined);
    return { block: `catwalk: ${r.kind === "refused" ? REFUSED : ""}${r.msg}\nView: ${view}` };
  }
  if (jobs) {
    const refused = J.unsupported(host);
    if (refused) {
      await saveConv(d, root, c);
      return { block: `catwalk: ${REFUSED}${refused}\nView: ${view}` };
    }
    const target = r.kind === "new" ? G.newNode(c.g, r.parent, r.text, at).id : r.target;
    if (r.kind === "revise") G.setFocus(c.g, r.target);
    const msg = await J.start(d, root, c, r.kind, target, r.text);
    return { block: `catwalk: ${msg}\nView: ${view}` };
  }
  if (r.kind === "new") {
    const n = G.newNode(c.g, r.parent, r.text, at);
    await prepareDraft(d, root, c, "new", n.id, r.text);
    await saveConv(d, root, c, { op: "prompt", id: n.id, parent: r.parent });
  } else {
    G.setFocus(c.g, r.target);
    await prepareDraft(d, root, c, "revise", r.target, r.text);
    await saveConv(d, root, c, { op: "revise", id: r.target });
  }
  return { context: turnContext(root, c) };
}

/** Run a navigation command from a terminal: `catwalk :dead n4`. */
export async function runNavigation(d: Deps, root: string, prompt: string): Promise<string> {
  const parsed = parsePrompt(prompt);
  if (parsed.kind === "prompt" && parsed.text) return "that's a prompt, not a navigation command. Send it in the agent's chat.";
  const r = await onPrompt(d, root, prompt);
  return r.block ?? "";
}

export type StopResult = { block?: string };

export async function onStop(d: Deps, root: string, lastMessage: string, stopHookActive: boolean): Promise<StopResult> {
  return withConv(d, root, (c) => stopped(d, root, c, lastMessage, stopHookActive));
}

async function stopped(d: Deps, root: string, c: Conv, lastMessage: string, stopHookActive: boolean): Promise<StopResult> {
  const pend = c.g.pending;
  if (!pend) return {};
  const msg = lastMessage.trim();
  const draft = (await d.fs.read(c.p.draft)) ?? "";

  if (await draftChanged(d, c)) {
    const errors = await ingest(d, c, draft);
    if (errors.length && !stopHookActive) {
      return { block: `The catwalk draft ${c.p.draft} has problems:\n- ${errors.join("\n- ")}\nFix the draft, and keep your chat reply to one line.` };
    }
    if (errors.length) delete c.g.pending;
  } else if (!stopHookActive) {
    return { block: `catwalk mode: write your reply into ${c.p.draft}, not in the chat. The chat isn't kept. Put the whole answer in that file now, then end with a one-line chat message.` };
  } else if (msg) {
    // Refused once already: keep what was said rather than lose it.
    if (pend.op === "new") await ingest(d, c, msg);
    else {
      c.g.nodes[G.nodeOf(pend.target)]!.chat = msg;
      delete c.g.pending;
    }
  } else delete c.g.pending;

  const n = c.g.nodes[G.nodeOf(pend.target)];
  if (n && msg.length > CHAT_KEEP_CHARS && !n.chat && msg !== stripHeader(draft).trim()) n.chat = msg;
  await saveConv(d, root, c, { op: pend.op === "new" ? "reply" : "revised", id: pend.target });
  return {};
}

/** For the agent at the start of a session. */
export async function sessionContext(d: Deps, root: string): Promise<string> {
  const c = await openConv(d, root);
  const lines = [
    `catwalk conversation ${JSON.stringify(c.g.name)}. Draft (the only file you write replies to): ${c.p.draft}`,
    `View: ${c.p.view}`,
    `Focus: ${c.g.focus ?? "none"}`,
  ];
  const branch = G.branchTranscript(c.g, c.g.focus);
  if (branch) lines.push("", "The conversation so far on the focused branch, from the first reply to the focus:", "", branch);
  return lines.join("\n");
}

/** For the user: where the conversation is. */
export async function status(d: Deps, root: string): Promise<string[]> {
  const c = await openConv(d, root);
  const g = c.g;
  const lines = [`  conversation  ${g.name} (${Object.keys(g.nodes).length} replies)`];
  lines.push(`  focus         ${g.focus ? `${g.focus} · ${G.lineage(g, g.focus).reverse().join(" › ")}` : `none${g.prev ? ` (was ${g.prev})` : ""}`}`);
  if (g.stay) lines.push(`  staying on    ${g.stay}`);
  if (g.staged.length) lines.push(`  on stage      ${g.staged.join(", ")}`);
  if (g.jobs?.length) lines.push(`  jobs          ${g.jobs.map((j) => `${j.target} ${j.status}`).join(", ")} (:jobs)`);
  lines.push(`  view          ${relative(root, c.p.view)}`);
  return lines;
}
