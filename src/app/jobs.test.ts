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

// Jobs (`/catwalk set jobs on`): the main session's prompt hook spawns a worker, and the
// worker's own hooks (CATWALK_JOB set) brief it and file its draft. All on fake services.
import { expect, test } from "bun:test";
import type { Clock } from "../services/Clock/Clock.ts";
import { FakeClock } from "../services/Clock/FakeClock.ts";
import { FakeFileSystem } from "../services/FileSystem/FakeFileSystem.ts";
import { FakeGit } from "../services/Git/FakeGit.ts";
import { FakeRandom } from "../services/Random/FakeRandom.ts";
import { FakeSpawner } from "../services/Spawner/FakeSpawner.ts";
import type { Job, Node } from "../domain/graph/graph.ts";
import type { Config, Deps } from "./deps.ts";
import { type Host, type Input, type Output, handle } from "./hooks.ts";
import { STALE_MS, acquire, release, withLock } from "./lock.ts";

const ROOT = "/work/proj";
const CONV = `${ROOT}/.catwalk/conversations/main`;
const UUID1 = "00000000-0000-4000-8000-000000000001";

type G = { focus: string | null; nodes: Record<string, Node>; jobs?: Job[] };

function setup(config: Partial<Config> = {}) {
  const fs = new FakeFileSystem();
  const spawner = new FakeSpawner();
  const d: Deps = { fs, clock: new FakeClock(), git: new FakeGit(ROOT), spawner, random: new FakeRandom(), config: { cwd: ROOT, cliCommand: "catwalk", ...config } };
  const prompt = (text: string, host: Host = "claude") => handle(d, "UserPromptSubmit", { session_id: "main", cwd: ROOT, prompt: text }, host);
  const graph = async () => JSON.parse((await fs.read(`${CONV}/graph.json`))!) as G;
  const job = async (id: string) => (await graph()).jobs?.find((j) => j.id === id);
  const draftOf = (j: Job) => `${CONV}/drafts/${j.target}-${j.id}.md`;
  /** The hooks of the worker running job `id`. */
  const worker = (id: string) => {
    const wd: Deps = { ...d, config: { ...d.config, job: { id, conversation: "main" } } };
    const hook = async (event: string, input: Input = {}) => handle(wd, event, { session_id: (await job(id))?.sessionId ?? "gone", cwd: ROOT, ...input }, "claude");
    const write = async (body: string) => {
      const j = (await job(id))!;
      const text = (await fs.read(draftOf(j)))!;
      await fs.write(draftOf(j), `${text.replace(/-->\n[\s\S]*$/, "-->\n")}${body}`);
    };
    return { hook, write, stop: (input: Input = {}) => hook("Stop", input) };
  };
  const view = async () => (await fs.read(`${CONV}/conversation.md`))!;
  return { d, fs, spawner, prompt, graph, job, draftOf, worker, view };
}

const reason = (o: Output) => String((o as { reason?: string })?.reason ?? "").replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "");
const context = (o: Output) => String(((o as { hookSpecificOutput?: { additionalContext?: string } })?.hookSpecificOutput?.additionalContext) ?? "");

async function jobsOn(t: ReturnType<typeof setup>) {
  await t.prompt("/catwalk on");
  expect(reason(await t.prompt("/catwalk set jobs on"))).toContain("jobs → on");
}

/** A first reply n1, written and filed by its worker. */
async function withFirstReply(t: ReturnType<typeof setup>) {
  await jobsOn(t);
  await t.prompt("Which cache?");
  const w = t.worker("j1");
  await w.write("Use Redis.");
  expect(await w.stop()).toBeUndefined();
}

test("jobs off: a prompt is the main session's turn, as before", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  expect(context(await t.prompt("hello"))).toContain("draft.md");
  expect(t.spawner.spawned).toEqual([]);
  expect((await t.graph()).jobs).toBeUndefined();
});

test("jobs on: a prompt creates a job and its draft, spawns a worker, and is blocked", async () => {
  const t = setup();
  await jobsOn(t);
  const out = await t.prompt("Which cache should we use?");
  expect(out).toMatchObject({ decision: "block" });
  expect(reason(out)).toContain("n1: writing in the background (j1)");
  const j = (await t.job("j1"))!;
  expect(j).toMatchObject({ op: "new", target: "n1", status: "running", sessionId: UUID1, pid: 1001, prompt: "Which cache should we use?" });
  expect(await t.fs.read(t.draftOf(j))).toContain("Write reply n1");
  expect(t.spawner.spawned).toEqual([{
    argv: ["claude", "-p", "--session-id", UUID1, "catwalk job j1"],
    cwd: ROOT,
    env: { CATWALK_JOB: "j1", CATWALK_CONVERSATION: "main", CATWALK_ROOT: ROOT },
    log: `${CONV}/jobs/j1.log`,
    pid: 1001,
  }]);
  expect(await t.view()).toContain("writing in the background");
  expect(await t.fs.exists(`${CONV}/nodes/n1.md`)).toBe(false);
  expect(await t.fs.exists(`${CONV}/graph.lock`)).toBe(false);
});

test("CATWALK_WORKER_PERMISSION_MODE sets every worker's permission mode", async () => {
  const t = setup({ workerPermissionMode: "acceptEdits" });
  await jobsOn(t);
  await t.prompt("hi");
  expect(t.spawner.spawned[0]!.argv).toEqual(["claude", "-p", "--session-id", UUID1, "--permission-mode", "acceptEdits", "catwalk job j1"]);
});

test("the worker's hooks: briefed, kept to its draft, and its Stop files the draft", async () => {
  const t = setup();
  await withFirstReply(t);
  await t.prompt("And for queues?");
  const j = (await t.job("j2"))!;
  const w = t.worker("j2");
  const start = context(await w.hook("SessionStart"));
  expect(start).toContain("catwalk background writer");
  expect(start).toContain(t.draftOf(j));
  expect(start).toContain("Use Redis."); // the branch so far
  const brief = await w.hook("UserPromptSubmit", { prompt: "catwalk job j2" });
  expect(context(brief)).toContain("And for queues?");
  expect(brief).not.toHaveProperty("decision"); // not routed, not blocked
  expect(Object.keys((await t.graph()).nodes)).toEqual(["n1", "n2"]);

  const write = (file_path: string) => w.hook("PreToolUse", { tool_name: "Write", tool_input: { file_path } });
  expect(await write(t.draftOf(j))).toBeUndefined();
  expect(await write(`${CONV}/draft.md`)).toMatchObject({ hookSpecificOutput: { permissionDecision: "deny" } });
  expect(await write(`${CONV}/graph.json`)).toMatchObject({ hookSpecificOutput: { permissionDecision: "deny" } });

  expect(reason(await w.stop({ last_assistant_message: "Use SQS." }))).toContain("write your reply into");
  await w.write("Use SQS.");
  expect(await w.stop()).toBeUndefined();
  const g = await t.graph();
  expect(g.jobs).toBeUndefined();
  expect(g.nodes.n2!.parent).toBe("n1");
  expect(await t.fs.read(`${CONV}/nodes/n2.md`)).toContain("Use SQS.");
  expect(await t.fs.exists(t.draftOf(j))).toBe(false);
});

test("two revisions from the same base: the second is sent back with the new text, then files rev 2", async () => {
  const t = setup();
  await withFirstReply(t);
  await t.prompt("@n1= mention eviction");
  await t.prompt("@n1= mention cost");
  expect((await t.job("j2"))!.base).toBe(0);
  expect((await t.job("j3"))!.base).toBe(0);

  const a = t.worker("j2"), b = t.worker("j3");
  await a.write("Use Redis, with LRU eviction.");
  await b.write("Use Redis. It's cheap.");
  expect(await a.stop()).toBeUndefined();
  expect((await t.graph()).nodes.n1!.rev).toBe(1);

  const back = reason(await b.stop());
  expect(back).toContain("n1 changed while you worked");
  expect(back).toContain("Use Redis, with LRU eviction.");
  expect((await t.job("j3"))!.base).toBe(1);
  expect((await t.graph()).nodes.n1!.rev).toBe(1);

  await b.write("Use Redis, with LRU eviction. It's cheap.");
  expect(await b.stop({ stop_hook_active: true })).toBeUndefined();
  const g = await t.graph();
  expect(g.nodes.n1!.rev).toBe(2);
  expect(g.jobs).toBeUndefined();
  expect(await t.fs.read(`${CONV}/nodes/n1.md`)).toContain("LRU eviction. It's cheap.");
});

test("a reply under a node still being written is refused; a child of a revised parent is stamped", async () => {
  const t = setup();
  await withFirstReply(t);
  await t.prompt("q2"); // n2, under n1
  expect(reason(await t.prompt("q3"))).toContain("n2 is still being written in the background");
  expect(reason(await t.prompt("@n2= x"))).toContain("refused");

  await t.prompt("@n1= shorter");
  const rev = t.worker("j3");
  await rev.write("Redis.");
  await rev.stop();
  const child = t.worker("j2");
  await child.write("A2.");
  await child.stop();
  expect((await t.graph()).nodes.n2!.writtenAgainst).toBe("n1 rev 0");
  expect(await t.view()).toContain("written against n1 rev 0");
});

test(":jobs lists jobs; :kill drops a new node, and keeps a revised one as it was", async () => {
  const t = setup();
  await withFirstReply(t);
  await t.prompt("q2");
  await t.prompt("@n1= shorter");
  const list = reason(await t.prompt(":jobs"));
  expect(list).toContain("n2  new  running");
  expect(list).toContain("n1  revise  running");
  expect(list).toContain("base rev 0");
  expect(list).toContain("pid 1002");

  expect(reason(await t.prompt(":kill n2"))).toContain("gone");
  expect(t.spawner.killed).toEqual([1002]);
  expect(reason(await t.prompt(":kill n1"))).toContain("stays as it was");
  const g = await t.graph();
  expect(Object.keys(g.nodes)).toEqual(["n1"]);
  expect(g.nodes.n1!.rev).toBe(0);
  expect(g.jobs).toBeUndefined();
  expect(reason(await t.prompt(":kill n1"))).toContain("no job");
});

test("a worker that dies without filing fails; :retry runs it again", async () => {
  const t = setup();
  await jobsOn(t);
  await t.prompt("q1");
  t.spawner.exit(1001);
  expect(reason(await t.prompt(":jobs"))).toContain("failed · :retry n1");
  expect(await t.view()).toContain("failed · :retry n1");
  const again = reason(await t.prompt(":retry n1"));
  expect(again).toContain("n1: writing in the background (j2)");
  const j = (await t.job("j2"))!;
  expect(j).toMatchObject({ status: "running", target: "n1", prompt: "q1", pid: 1002 });
  expect(j.sessionId).not.toBe(UUID1);
  expect(reason(await t.prompt(":retry n1"))).toContain("still running");
});

test(":delete of a node with a running job kills the job first", async () => {
  const t = setup();
  await withFirstReply(t);
  await t.prompt("q2");
  await t.prompt("@n1");
  expect(reason(await t.prompt(":delete n2"))).toContain("deleted");
  expect(t.spawner.killed).toEqual([1002]);
  expect((await t.graph()).jobs).toBeUndefined();
});

test("Copilot: jobs are refused for now", async () => {
  const t = setup();
  await jobsOn(t);
  expect(reason(await t.prompt("hi", "copilot"))).toContain("only in Claude Code");
  expect(t.spawner.spawned).toEqual([]);
});

// ---------------------------------------------------------------------------
// The graph lock
// ---------------------------------------------------------------------------

/** A clock that moves only when slept on. */
function stillClock(): Clock & { t: number } {
  return { t: Date.parse("2026-12-08T00:00:00Z"), nowIso() { return new Date(this.t).toISOString(); }, async sleep(ms) { this.t += ms; } };
}

test("the graph lock: a second taker waits for the first to release", async () => {
  const t = setup();
  const d = { ...t.d, clock: stillClock() };
  const path = `${CONV}/graph.lock`;
  await acquire(d, path);
  let ran = false;
  const second = withLock(d, path, async () => {
    ran = true;
  });
  for (let i = 0; i < 20; i++) await Promise.resolve();
  expect(ran).toBe(false);
  await release(d, path);
  await second;
  expect(ran).toBe(true);
  expect(await t.fs.exists(path)).toBe(false);
});

test("the graph lock: concurrent read-modify-writes don't lose updates", async () => {
  const t = setup();
  const d = { ...t.d, clock: stillClock() };
  const path = `${CONV}/graph.lock`;
  const bump = () => withLock(d, path, async () => {
    const n = Number((await t.fs.read("/count")) ?? "0");
    await d.clock.sleep(0);
    await t.fs.write("/count", String(n + 1));
  });
  await Promise.all([bump(), bump(), bump()]);
  expect(await t.fs.read("/count")).toBe("3");
});

test("the graph lock: one left by a dead hook is broken once stale", async () => {
  const t = setup();
  const clock = stillClock();
  const d = { ...t.d, clock };
  const path = `${CONV}/graph.lock`;
  await t.fs.write(path, clock.nowIso());
  const before = clock.t;
  await withLock(d, path, async () => {});
  expect(clock.t - before).toBeGreaterThan(STALE_MS);
});
