/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLmBgf5SUUj8Wem9yKS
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
import { join, relative, resolve } from "node:path";
import { writeDoc } from "../domain/document/document.ts";
import * as G from "../domain/graph/graph.ts";
import { route } from "../domain/graph/route.ts";
import { parsePrompt } from "../domain/prompt/prompt.ts";
import { document } from "../domain/view/view.ts";
import { type Deps, hash } from "./deps.ts";
import { configPath, readConfig } from "./config.ts";
import { DIR, catwalkDir, ensureDir, writeJson } from "./state.ts";

/** A long chat reply is kept on the node, so nothing said only in chat is lost. */
const CHAT_KEEP_CHARS = 400;

export function paths(root: string, name: string) {
  const dir = join(catwalkDir(root), "conversations", name);
  return { dir, prompt: join(dir, "prompt.md"), graph: join(dir, "graph.json"), draft: join(dir, "draft.md"), view: join(dir, "conversation.md"), nodes: join(dir, "nodes"), events: join(dir, "events.jsonl") };
}

export type Conv = { g: G.Graph; p: ReturnType<typeof paths> };

export async function openConv(d: Deps, root: string, n: string): Promise<Conv> {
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

export async function saveConv(d: Deps, root: string, c: Conv, event?: Record<string, unknown>): Promise<void> {
  await ensureDir(d, root);
  await writeJson(d, c.p.graph, c.g);
  // Empty until the user writes this conversation's own instructions into it.
  if (!(await d.fs.exists(c.p.prompt))) await d.fs.write(c.p.prompt, "");
  for (const n of Object.values(c.g.nodes)) {
    if (c.g.pending?.target === n.id && c.g.pending.op === "new") continue;
    await d.fs.write(join(c.p.nodes, `${n.id}.md`), `<!-- ${n.id} · prompt: ${n.prompt.split("\n")[0]}${n.instruction ? ` · instruction: ${n.instruction}` : ""} -->\n${writeDoc(n.doc)}\n`);
  }
  for (const x of c.g.ghosts) if (!c.g.nodes[x.id]) await d.fs.remove(join(c.p.nodes, `${x.id}.md`));
  await d.fs.write(c.p.view, document(c.g));
  if (event) await d.fs.append(c.p.events, `${JSON.stringify({ at: d.clock.nowIso(), ...event })}\n`);
}

// ---------------------------------------------------------------------------
// The draft
// ---------------------------------------------------------------------------

function header(g: G.Graph, root: string, p: ReturnType<typeof paths>): string {
  const pend = g.pending!;
  const t = pend.target;
  const task = pend.op === "new"
    ? `Write reply ${t}, under ${g.nodes[t]!.parent ?? "nothing (the first reply)"}.`
    : t.includes(".")
      ? `Revise section ${t} in place. Below is its current text: edit it to answer the prompt, and keep what still holds. Only this section changes.`
      : `Revise ${t} in place. Below is its current text (rev ${g.nodes[t]!.rev}): edit it to answer the prompt, and keep what still holds.`;
  const branch = G.lineage(g, G.nodeOf(t)).reverse().join(" › ");
  return [
    `<!-- catwalk: ${task}`,
    ...(instruction(g, t) ?? []),
    `Branch, first reply to this one: ${branch}. Replies on it are in ${relative(root, p.nodes)}/<id>.md.`,
    "Write your whole reply below this comment. It replaces what's here when your turn ends.",
    "-->",
    "",
  ].join("\n").replace(/-->(?=[\s\S]*-->)/g, "-- >");
}

const stripHeader = (draft: string) => draft.replace(/^\s*<!--\s*catwalk:[\s\S]*?-->\s*\n?/, "");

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
    if (pend.took) G.giveBackNext(c.g, n.id, pend.took);
  }
}

// ---------------------------------------------------------------------------
// Prompts and commands
// ---------------------------------------------------------------------------

/** Starts the message for a prompt or command catwalk refused, so it stands out. */
export const REFUSED = "⚠️⚠️⚠️ refused: ";

export type PromptResult = { block?: string; context?: string };

function runCommand(c: Conv, name: string, args: string[], at: string, focus = false): G.Outcome {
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
    case "stay": return G.stay(g, args, focus);
    case "unstay": return G.unstay(g);
    case "instruct": return G.instruct(g, args, focus);
    case "uninstruct": return G.uninstruct(g, args, focus);
    case "end": return G.end(g);
    case "active": return G.active(g, args);
    case "map": return { ok: true, msg: `\n${G.map(g)}` };
    default: return { ok: true, msg: HELP };
  }
}

export const HELP = `in catwalk mode, start a prompt with:
  (nothing) reply under the focus     = …      revise the focus
  @n4 …     reply under n4            @n4= …   revise n4 (@n4.2= … one section)
  @n4       alone: move the focus
commands (no model turn; addresses n4, n4.2, ranges n1..n5, sets n1 n3):
  :dead <set>  :alive <set>  :delete [--force] <range|set>  :splice <range|set>
  :squash <range>  :extract <sections> @<node>  :fold <range|set>  :unfold <range|set>
  :stage [up to 3 nodes]  :end  :active <node>  :map
  :snapshot [name] [location]   copy the conversation as it is now, for debugging (never overwrites)
  :preserve [name] [location]   keep the conversation: saving again updates the same copy
commands that read like prompts (bare: the next new reply; =: the focus; or a node):
  :stay [node|section]  =:stay  :unstay              revise it with every prompt
  :instruct [node] [text]  =:instruct [text]  :uninstruct [node]  =:uninstruct
                                                     what a node is for, e.g. a todo list`;

/** The user's instruction for the node being written, as lines for the agent. */
function instruction(g: G.Graph, target: string): string[] | undefined {
  const id = G.nodeOf(target);
  const text = g.nodes[id]?.instruction;
  return text ? [`What ${id} is for, set by the user with :instruct (follow it in this reply):`, text] : undefined;
}

function turnContext(root: string, c: Conv): string {
  const pend = c.g.pending!;
  return [
    `<catwalk-conversation name=${JSON.stringify(c.g.name)}>`,
    `Write your reply into: ${c.p.draft}`,
    pend.op === "new"
      ? `This is a new reply, ${pend.target}, under ${c.g.nodes[pend.target]!.parent ?? "nothing (the first reply)"}.`
      : `This is a revision of ${pend.target}. The draft holds its current text.`,
    ...(instruction(c.g, pend.target) ?? []),
    `Branch: ${G.lineage(c.g, G.nodeOf(pend.target)).reverse().join(" › ")}. Earlier replies are in ${relative(root, c.p.nodes)}/<id>.md.`,
    "</catwalk-conversation>",
  ].join("\n");
}

export async function onPrompt(d: Deps, root: string, name: string, prompt: string): Promise<PromptResult> {
  const c = await openConv(d, root, name);
  await settle(d, c);
  const done = G.beginOp(c.g);
  const parsed = parsePrompt(prompt);
  const at = d.clock.nowIso();
  const view = relative(root, c.p.view);

  if (parsed.kind === "command" && (parsed.name === "snapshot" || parsed.name === "preserve")) {
    done();
    const r = await (parsed.name === "snapshot" ? snapshot : preserve)(d, root, c, parsed.args);
    return { block: `catwalk: ${r.ok ? "" : REFUSED}${r.msg}\nView: ${view}` };
  }

  if (parsed.kind === "command") {
    const r = runCommand(c, parsed.name, parsed.args, at, parsed.focus);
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
  if (r.kind === "new") {
    const n = G.newNode(c.g, r.parent, r.text, at);
    const took = G.takeNext(c.g, n.id);
    await prepareDraft(d, root, c, "new", n.id, r.text);
    if (took) c.g.pending!.took = took;
    await saveConv(d, root, c, { op: "prompt", id: n.id, parent: r.parent });
  } else {
    G.setFocus(c.g, r.target);
    await prepareDraft(d, root, c, "revise", r.target, r.text);
    await saveConv(d, root, c, { op: "revise", id: r.target });
  }
  return { context: turnContext(root, c) };
}

/** Run a navigation command from a terminal: `catwalk :dead n4`. */
export async function runNavigation(d: Deps, root: string, name: string, prompt: string): Promise<string> {
  const parsed = parsePrompt(prompt);
  if (parsed.kind === "prompt" && parsed.text) return "that's a prompt, not a navigation command. Send it in the agent's chat.";
  const r = await onPrompt(d, root, name, prompt);
  return r.block ?? "";
}

export type StopResult = { block?: string };

export async function onStop(d: Deps, root: string, name: string, lastMessage: string, stopHookActive: boolean): Promise<StopResult> {
  const c = await openConv(d, root, name);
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
export async function sessionContext(d: Deps, root: string, name: string): Promise<string> {
  const c = await openConv(d, root, name);
  const lines = [
    `catwalk conversation ${JSON.stringify(c.g.name)}. Draft (the only file you write replies to): ${c.p.draft}`,
    `View: ${c.p.view}`,
    `Focus: ${c.g.focus ?? "none"}`,
  ];
  const branch = G.branchTranscript(c.g, c.g.focus);
  if (branch) lines.push("", "The conversation so far on the focused branch, from the first reply to the focus:", "", branch);
  return lines.join("\n");
}

/** The replies on the focused branch, which `sessionContext` sends. */
export async function focusedBranch(d: Deps, root: string, name: string): Promise<string[]> {
  const { g } = await openConv(d, root, name);
  return G.lineage(g, g.focus ? G.nodeOf(g.focus) : null);
}

/**
 * The branch above the reply being written, less the replies the session has
 * already seen: up to the parent of a new reply, or up to the node being
 * revised. `seen` is every reply the session has seen once this turn's are added.
 */
export async function pendingHistory(d: Deps, root: string, name: string, sent: readonly string[]): Promise<{ text: string; seen: string[] }> {
  const { g } = await openConv(d, root, name);
  if (!g.pending) return { text: "", seen: [...sent] };
  const id = G.nodeOf(g.pending.target);
  const upTo = g.pending.op === "new" ? (g.nodes[id]?.parent ?? null) : id;
  const seen = [...new Set([...sent, ...G.lineage(g, upTo), id])];
  const branch = upTo ? G.branchTranscript(g, upTo, sent) : "";
  if (!branch) return { text: "", seen };
  const intro = sent.length
    ? `Earlier replies on this branch you haven't been given yet, up to ${upTo} (inject-history is on):`
    : `The conversation so far on this branch, from the first reply to ${upTo} (inject-history is on):`;
  return { text: `${intro}\n\n${branch}`, seen };
}

/** For the user: where the conversation is. */
export async function status(d: Deps, root: string, name: string): Promise<string[]> {
  const c = await openConv(d, root, name);
  const g = c.g;
  const lines = [`  conversation  ${g.name} (${Object.keys(g.nodes).length} replies)`];
  lines.push(`  focus         ${g.focus ? `${g.focus} · ${G.lineage(g, g.focus).reverse().join(" › ")}` : `none${g.prev ? ` (was ${g.prev})` : ""}`}`);
  if (g.stay) lines.push(`  staying on    ${g.stay}`);
  if (g.next) lines.push(`  next reply    ${[g.next.stay ? "stayed on" : "", g.next.instruction ? `✎ ${g.next.instruction}` : ""].filter(Boolean).join(" · ")}`);
  if (g.staged.length) lines.push(`  on stage      ${g.staged.join(", ")}`);
  lines.push(`  view          ${relative(root, c.p.view)}`);
  return lines;
}

// ---------------------------------------------------------------------------
// :snapshot
// ---------------------------------------------------------------------------

/** `2026-12-11T10:32:05.123Z` → `2026-12-11-1032`: sortable, and safe in a path. */
export const stamp = (iso: string) => iso.slice(0, 16).replace("T", "-").replace(":", "");

/** The conversation's files, absolute. */
function convFiles(c: Conv): string[] {
  return [c.p.graph, c.p.view, c.p.events, c.p.prompt, ...Object.keys(c.g.nodes).map((id) => join(c.p.nodes, `${id}.md`))];
}

const usableName = (name: string) => /^[\w.-]+$/.test(name) && !name.startsWith(".");

/** The folder a copy goes in: `<where ?? the config's dir ?? .catwalk/<fallback>>/<name>`. */
async function copyDest(d: Deps, root: string, name: string, where: string | undefined, key: "snapshotDir" | "preserveDir", fallback: string): Promise<G.Outcome & { dest?: string }> {
  if (!usableName(name)) return { ok: false, msg: `"${name}" isn't a usable name: use letters, digits, "-", "_" and ".".` };
  try {
    const base = where ?? (await readConfig(d, root))[key] ?? join(DIR, fallback);
    return { ok: true, msg: "", dest: resolve(root, base, name) };
  } catch (e) {
    return { ok: false, msg: `couldn't load ${relative(root, configPath(root))}: ${(e as Error).message}` };
  }
}

async function copyConv(d: Deps, c: Conv, dest: string): Promise<void> {
  for (const f of convFiles(c)) {
    const text = await d.fs.read(f);
    if (text !== undefined) await d.fs.write(join(dest, relative(c.p.dir, f)), text);
  }
}

/**
 * `:snapshot [name] [location]`: copy the conversation's files, as they are now,
 * into `<location>/<name>/`. The name defaults to `<conversation>-<date>-<time>`;
 * the location to the config's `snapshotDir`, then `.catwalk/snapshots`. Never
 * overwrites: each snapshot is a fixed moment, for debugging the layout.
 */
export async function snapshot(d: Deps, root: string, c: Conv, args: string[]): Promise<G.Outcome> {
  if (args.length > 2) return { ok: false, msg: "usage: :snapshot [name] [location]" };
  const [given, where] = args;
  const to = await copyDest(d, root, given ?? `${c.g.name}-${stamp(d.clock.nowIso())}`, where, "snapshotDir", "snapshots");
  if (!to.dest) return to;
  if (await d.fs.exists(join(to.dest, "graph.json"))) return { ok: false, msg: `${relative(root, to.dest)} already exists. Give the snapshot another name.` };
  await copyConv(d, c, to.dest);
  return { ok: true, msg: `snapshot of "${c.g.name}" saved to ${relative(root, to.dest)}` };
}

/**
 * `:preserve [name] [location]`: keep the conversation, as it is now, in
 * `<location>/<name>/`. The name defaults to the conversation's; the location to
 * the config's `preserveDir`, then `.catwalk/preserved`. Saving again overwrites
 * the same folder, so git, not new folders, keeps the versions. Reply files of
 * nodes that have gone since the last save are removed.
 */
export async function preserve(d: Deps, root: string, c: Conv, args: string[]): Promise<G.Outcome> {
  if (args.length > 2) return { ok: false, msg: "usage: :preserve [name] [location]" };
  const [given, where] = args;
  const to = await copyDest(d, root, given ?? c.g.name, where, "preserveDir", "preserved");
  if (!to.dest) return to;
  const old = await d.fs.read(join(to.dest, "graph.json"));
  if (old !== undefined) {
    let ids: string[] = [];
    try {
      ids = Object.keys((JSON.parse(old) as G.Graph).nodes ?? {});
    } catch {
      /* not a graph we can read: overwrite what we write, leave the rest */
    }
    for (const id of ids) if (!c.g.nodes[id]) await d.fs.remove(join(to.dest, "nodes", `${id}.md`));
  }
  await copyConv(d, c, to.dest);
  return { ok: true, msg: `"${c.g.name}" preserved in ${relative(root, to.dest)}${old === undefined ? "" : " (updated)"}` };
}
