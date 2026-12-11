/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLiJUc2spc56txWuXQs
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Jobs (experimental, `/catwalk set jobs on`): every prompt for the agent is written
// by a detached background worker instead of the main session.
//
//   main session  the prompt hook routes the prompt, creates the job and its own
//                 draft, spawns the worker and blocks the prompt: no model turn.
//   worker        `claude -p "catwalk job j3"` with CATWALK_JOB=j3. Its own hooks
//                 give it the brief, let it write only its draft, and file the draft
//                 when it stops.
//
// Jobs race. There is no queue: a revision files only if the node is still at the
// rev it started from (its `base`). Otherwise it is sent back with the new text.
import { join, relative } from "node:path";
import * as G from "../domain/graph/graph.ts";
import { type Conv, type StopResult, header, openConv, paths, saveConv, stripHeader, withConv } from "./conversation.ts";
import { type Deps, hash } from "./deps.ts";
import type { Host } from "./hooks.ts";
import { COMMIT, JOB_WRITER } from "./instructions.ts";
import { withLock } from "./lock.ts";
import type { State } from "./state.ts";

/** A long chat reply is kept on the node, as in a main-session turn. */
const CHAT_KEEP_CHARS = 400;

type P = ReturnType<typeof paths>;

export const draftOf = (p: P, j: G.Job) => join(p.drafts, `${j.target}-${j.id}.md`);
export const logOf = (p: P, j: G.Job) => join(p.jobs, `${j.id}.log`);
const nodeLock = (p: P, node: string) => join(p.locks, `${node}.lock`);

const find = (c: Conv, id: string) => c.g.jobs?.find((j) => j.id === id);

async function drop(d: Deps, c: Conv, j: G.Job): Promise<void> {
  c.g.jobs = (c.g.jobs ?? []).filter((x) => x !== j);
  if (!c.g.jobs.length) delete c.g.jobs;
  await d.fs.remove(draftOf(c.p, j));
}

/** Drop a new node that never got a reply, as an interrupted main-session turn does. */
function dropEmpty(c: Conv, j: G.Job): void {
  const n = c.g.nodes[j.target];
  if (j.op !== "new" || !n || n.doc.preamble || n.doc.sections.length || n.chat) return;
  delete c.g.nodes[n.id];
  c.g.staged = c.g.staged.filter((x) => x !== n.id);
  if (c.g.stay && G.nodeOf(c.g.stay) === n.id) c.g.stay = null;
  if (c.g.focus && G.nodeOf(c.g.focus) === n.id) c.g.focus = n.parent;
}

// ---------------------------------------------------------------------------
// Starting a worker
// ---------------------------------------------------------------------------

/** Why this host can't run jobs, or nothing. */
export function unsupported(host: Host): string | undefined {
  // TODO: GitHub Copilot CLI. It needs a non-interactive run with a session id fixed up front
  // (so the worker can be resumed), and its hooks to see CATWALK_JOB. Untested, so refused for now.
  if (host === "copilot") return "background jobs work only in Claude Code for now. Turn them off with /catwalk set jobs off.";
  return undefined;
}

export function workerArgv(d: Deps, j: G.Job): string[] {
  const mode = d.config.workerPermissionMode;
  return ["claude", "-p", "--session-id", j.sessionId, ...(mode ? ["--permission-mode", mode] : []), `catwalk job ${j.id}`];
}

/** Create the job for `target` (already routed), write its draft and spawn its worker. Returns the status line. */
export async function start(d: Deps, root: string, c: Conv, op: "new" | "revise", target: string, prompt: string): Promise<string> {
  const g = c.g;
  g.jobSeq = (g.jobSeq ?? 0) + 1;
  const node = g.nodes[G.nodeOf(target)]!;
  const parent = node.parent ? g.nodes[node.parent] : undefined;
  const j: G.Job = {
    id: `j${g.jobSeq}`, op, target, prompt, draftHash: "",
    ...(op === "revise" ? { base: node.rev } : {}),
    ...(op === "new" && parent ? { parentRev: parent.rev } : {}),
    sessionId: d.random.uuid(), started: d.clock.nowIso(), status: "running",
  };
  const text = header(g, root, c.p, j).replace("It replaces what's here when your turn ends.", "It replaces what's here when you stop.")
    + (op === "revise" ? G.revisionSource(g, target) : "");
  j.draftHash = hash(text);
  await d.fs.write(draftOf(c.p, j), text);
  (g.jobs ??= []).push(j);
  // Saved before the spawn, so the worker's first hook finds its job.
  await saveConv(d, root, c, { op: "job", id: j.id, kind: op, target });
  try {
    const { pid } = await d.spawner.spawn({
      argv: workerArgv(d, j),
      cwd: root,
      env: { CATWALK_JOB: j.id, CATWALK_CONVERSATION: g.name, CATWALK_ROOT: root },
      log: logOf(c.p, j),
    });
    j.pid = pid;
  } catch (e) {
    j.status = "failed";
    await d.fs.append(logOf(c.p, j), `catwalk: couldn't start the worker: ${String(e)}\n`);
  }
  await saveConv(d, root, c);
  if (j.status === "failed") return `${target}: the worker didn't start (${relative(root, logOf(c.p, j))}). :retry ${G.nodeOf(target)}`;
  return `${target}: ${op === "new" ? "writing" : "revising"} in the background (${j.id}). :jobs lists jobs, :kill ${G.nodeOf(target)} stops it.`;
}

/** Mark running jobs whose worker died without filing a reply as failed. */
export async function reap(d: Deps, c: Conv): Promise<void> {
  for (const j of c.g.jobs ?? []) {
    if (j.status === "running" && j.pid !== undefined && !(await d.spawner.alive(j.pid))) j.status = "failed";
  }
}

/** Kill and drop the jobs of nodes that no longer exist (`:delete`, `:squash`, …). */
export async function dropOrphans(d: Deps, c: Conv): Promise<void> {
  for (const j of c.g.jobs ?? []) {
    if (c.g.nodes[G.nodeOf(j.target)]) continue;
    if (j.status === "running" && j.pid !== undefined) await d.spawner.kill(j.pid);
    await drop(d, c, j);
  }
}

// ---------------------------------------------------------------------------
// :jobs, :kill, :retry
// ---------------------------------------------------------------------------

export const COMMANDS = new Set(["jobs", "kill", "retry"]);

function elapsed(from: string, to: string): string {
  const s = Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export async function command(d: Deps, root: string, c: Conv, name: string, args: string[], host: Host): Promise<G.Outcome> {
  const g = c.g;
  if (name === "jobs") {
    if (!g.jobs?.length) return { ok: true, msg: "no jobs." };
    const now = d.clock.nowIso();
    const rows = g.jobs.map((j) => [
      j.target, j.op, j.status === "failed" ? `failed · :retry ${G.nodeOf(j.target)}` : "running", elapsed(j.started, now),
      j.op === "revise" ? `base rev ${j.base}` : "", j.pid !== undefined ? `pid ${j.pid}` : "", j.id,
    ].filter(Boolean).join("  "));
    return { ok: true, msg: `\n${rows.join("\n")}` };
  }
  const id = args.length === 1 ? args[0]!.toLowerCase() : undefined;
  if (!id || id.includes(".")) return { ok: false, msg: `usage: :${name} <node>, e.g. :${name} n7` };
  const mine = G.jobsOn(g, id);
  if (!mine.length) return { ok: false, msg: `${id} has no job.` };

  if (name === "kill") {
    for (const j of mine) {
      if (j.status === "running" && j.pid !== undefined) await d.spawner.kill(j.pid);
      await drop(d, c, j);
      dropEmpty(c, j);
    }
    const gone = !g.nodes[id];
    return { ok: true, msg: `${id}: job stopped.${gone ? ` ${id} was never written, so it's gone.` : " It stays as it was."}` };
  }

  // :retry
  const refused = unsupported(host);
  if (refused) return { ok: false, msg: refused };
  const failed = mine.filter((j) => j.status === "failed");
  if (!failed.length) return { ok: false, msg: `${id}'s job is still running. :kill ${id} first to start it again.` };
  const msgs: string[] = [];
  for (const j of failed) {
    await drop(d, c, j);
    msgs.push(await start(d, root, c, j.op, j.target, j.prompt));
  }
  return { ok: true, msg: msgs.join(" ") };
}

// ---------------------------------------------------------------------------
// The worker's hooks (CATWALK_JOB is set)
// ---------------------------------------------------------------------------

type Ref = { id: string; conversation: string };

async function load(d: Deps, root: string, ref: Ref): Promise<{ c: Conv; j: G.Job } | undefined> {
  const c = await openConv(d, root, ref.conversation);
  const j = find(c, ref.id);
  return j ? { c, j } : undefined;
}

/** The job's draft: the only file under .catwalk/ its worker may write. */
export async function draftPath(d: Deps, root: string, ref: Ref): Promise<string | undefined> {
  const x = await load(d, root, ref);
  return x && draftOf(x.c.p, x.j);
}

function task(g: G.Graph, j: G.Job): string {
  const n = g.nodes[G.nodeOf(j.target)];
  return j.op === "new"
    ? `a new reply, ${j.target}, under ${n?.parent ?? "nothing (the first reply)"}`
    : `a revision of ${j.target} (rev ${j.base}): the draft holds its current text`;
}

/** SessionStart: how to work, the branch so far, the task and the draft. */
export async function sessionContext(d: Deps, root: string, ref: Ref, s: State): Promise<string> {
  const x = await load(d, root, ref);
  if (!x) return "";
  const { c, j } = x;
  const upTo = j.op === "new" ? c.g.nodes[j.target]?.parent ?? null : G.nodeOf(j.target);
  const branch = G.branchTranscript(c.g, upTo);
  return [
    "# catwalk",
    JOB_WRITER,
    s.commit ? COMMIT[s.commit] : "",
    `## Your job: ${j.id}`,
    `Write ${task(c.g, j)}.\nDraft (the only file under .catwalk/ you may write): ${draftOf(c.p, j)}`,
    branch ? `The conversation so far on this branch, from the first reply${upTo ? ` to ${upTo}` : ""}:\n\n${branch}` : "",
  ].filter(Boolean).join("\n\n");
}

/** UserPromptSubmit: the prompt is the brief. It is not routed. */
export async function brief(d: Deps, root: string, ref: Ref): Promise<string> {
  const x = await load(d, root, ref);
  if (!x) return "";
  return [
    `<catwalk-job id="${x.j.id}">`,
    `The user's prompt, for ${task(x.c.g, x.j)}:`,
    x.j.prompt,
    `Write your whole reply into: ${draftOf(x.c.p, x.j)}`,
    "</catwalk-job>",
  ].join("\n");
}

/** Stop: file the job's draft into the graph, or send the worker back. */
export function onStop(d: Deps, root: string, ref: Ref, lastMessage: string, stopHookActive: boolean): Promise<StopResult> {
  return withConv(d, root, async (c) => {
    const j = find(c, ref.id);
    if (!j) return {};
    const g = c.g;
    const file = draftOf(c.p, j);
    const msg = lastMessage.trim();
    const draft = (await d.fs.read(file)) ?? "";
    const changed = hash(draft) !== j.draftHash;
    const node = G.nodeOf(j.target);

    if (!g.nodes[node]) {
      await drop(d, c, j);
      await saveConv(d, root, c);
      return {};
    }
    if (!changed && !stopHookActive) {
      return { block: `catwalk job ${j.id}: write your reply into ${file}, not in the chat. The chat isn't kept. Put the whole answer in that file now, then end with a one-line chat message.` };
    }

    const finish = async (): Promise<StopResult> => {
      const n = g.nodes[node];
      if (n && msg.length > CHAT_KEEP_CHARS && !n.chat && msg !== stripHeader(draft).trim()) n.chat = msg;
      if (n && j.op === "new" && n.parent && j.parentRev !== undefined) {
        const now = g.nodes[n.parent]?.rev;
        if (now !== undefined && now !== j.parentRev) n.writtenAgainst = `${n.parent} rev ${j.parentRev}`;
      }
      await drop(d, c, j);
      dropEmpty(c, j);
      await saveConv(d, root, c, { op: j.op === "new" ? "reply" : "revised", id: j.target, job: j.id });
      return {};
    };

    const file_ = async (): Promise<StopResult> => {
      if (!changed) {
        // Sent back once already and still untouched: keep what was said rather than lose it.
        if (msg && j.op === "new") G.applyReply(g, msg, d.clock.nowIso(), j);
        else if (msg) g.nodes[node]!.chat = msg;
        return finish();
      }
      const errors = G.applyReply(g, stripHeader(draft), d.clock.nowIso(), j);
      if (errors.length && !stopHookActive) {
        return { block: `The catwalk draft ${file} has problems:\n- ${errors.join("\n- ")}\nFix the draft, and keep your chat reply to one line.` };
      }
      return finish();
    };

    // New replies never conflict.
    if (j.op === "new") return file_();

    // A revision files only if the node is still at the rev it started from.
    return withLock(d, nodeLock(c.p, node), async () => {
      const n = g.nodes[node]!;
      if (n.rev === j.base) return file_();
      const was = j.base;
      j.base = n.rev;
      await saveConv(d, root, c);
      const now = G.exists(g, j.target) ? G.revisionSource(g, j.target) : "";
      return {
        block: `catwalk job ${j.id}: ${node} changed while you worked (rev ${was} → ${n.rev}). Here is the new text: apply your change to it, and write the result into ${file}.\n\n${now}`,
      };
    });
  }, ref.conversation);
}
