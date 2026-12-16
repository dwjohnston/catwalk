/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Model: Claude Opus 5.5
 * Session Id: session_01LCLeLmBgf5SUUj8Wem9yKS
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Proposed tests for issue #28: catwalk mode is per session. Each session starts
// off, and `/catwalk on [name]` binds that session to a conversation.
import { expect, test } from "bun:test";
import type { Clock } from "../services/Clock/Clock.ts";
import { FakeFileSystem } from "../services/FileSystem/FakeFileSystem.ts";
import { FakeGit } from "../services/Git/FakeGit.ts";
import { runCatwalk } from "./commands.ts";
import type { Deps } from "./deps.ts";
import { type Host, type Input, type Output, handle } from "./hooks.ts";

const ROOT = "/work/proj";
const draftOf = (name: string) => `${ROOT}/.catwalk/conversations/${name}/draft.md`;

/** A clock the test moves by hand. */
class SetClock implements Clock {
  t = Date.parse("2026-12-17T00:00:00Z");
  nowIso() {
    return new Date(this.t).toISOString();
  }
}

function setup(shellSession?: string) {
  const fs = new FakeFileSystem();
  const clock = new SetClock();
  const d: Deps = { fs, clock, git: new FakeGit(ROOT), config: { cwd: ROOT, cliCommand: "catwalk", ...(shellSession ? { sessionId: shellSession } : {}) } };
  const hook = (sid: string, event: string, input: Input = {}, host: Host = "claude"): Promise<Output> => handle(d, event, { session_id: sid, cwd: ROOT, ...input }, host);
  const prompt = (sid: string, text: string) => hook(sid, "UserPromptSubmit", { prompt: text });
  const shell = (...argv: string[]) => runCatwalk(d, argv, ROOT);
  return { d, fs, clock, hook, prompt, shell };
}

const reason = (o: Output) => String((o as { reason?: string })?.reason ?? "").replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "");
const context = (o: Output) => String((o as { hookSpecificOutput?: { additionalContext?: string } })?.hookSpecificOutput?.additionalContext ?? "");

test("a new session starts off, even while another session is on", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on");
  expect(context(await t.prompt("a", "hello"))).toContain(draftOf("main"));
  expect(await t.hook("b", "SessionStart")).toBeUndefined();
  expect(await t.prompt("b", "hello")).toBeUndefined();
  expect(reason(await t.prompt("b", "/catwalk"))).toContain("catwalk mode  off in this session");
});

test("a session that began before catwalk was turned on elsewhere isn't told it was turned off", async () => {
  const t = setup();
  await t.hook("b", "SessionStart"); // no .catwalk/ yet: nothing recorded
  await t.prompt("a", "/catwalk on");
  expect(await t.prompt("b", "hello")).toBeUndefined();
});

test("/catwalk on <name> binds the session to that conversation, so two sessions run side by side", async () => {
  const t = setup();
  expect(reason(await t.prompt("a", "/catwalk on"))).toContain('conversation "main"');
  expect(reason(await t.prompt("b", "/catwalk on design-review"))).toContain('conversation "design-review"');
  expect(context(await t.prompt("a", "q1"))).toContain(draftOf("main"));
  expect(context(await t.prompt("b", "q2"))).toContain(draftOf("design-review"));
  // A write to the other session's draft is refused.
  expect(await t.hook("a", "PreToolUse", { tool_name: "Write", tool_input: { file_path: draftOf("design-review") } })).toMatchObject({ hookSpecificOutput: { permissionDecision: "deny" } });
});

test("off turns only this session off, and on again returns to its conversation", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on design-review");
  await t.prompt("b", "/catwalk on");
  expect(context(await t.prompt("a", "q"))).toContain(draftOf("design-review"));
  expect(reason(await t.prompt("a", "/catwalk off"))).toContain("off in this session");
  expect(context(await t.prompt("a", "q"))).toContain("turned catwalk off");
  expect(context(await t.prompt("b", "q"))).toContain(draftOf("main"));
  await t.prompt("a", "/catwalk on");
  expect(context(await t.prompt("a", "q"))).toContain(draftOf("design-review"));
});

test("a resumed session (same id) is still on, in its conversation", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on design-review");
  expect(context(await t.hook("a", "SessionStart"))).toContain('catwalk conversation "design-review"');
});

test("the commit rule is the project's, for every session", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk set commit never");
  expect(await t.hook("b", "PreToolUse", { tool_name: "Bash", tool_input: { command: "git commit -m x" } })).toMatchObject({ hookSpecificOutput: { permissionDecision: "deny" } });
});

test("a shell with no session must name the conversation to navigate", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on");
  const bare = await t.shell(":map");
  expect(bare.ok).toBe(false);
  expect(bare.out).toContain("--conversation");
  expect((await t.shell("--conversation", "main", ":map")).out).toContain("empty");
  expect((await t.shell("--conversation", "nope", ":map")).ok).toBe(false);
  expect((await t.shell("--conversation", "../x", ":map")).ok).toBe(false);
});

test("a shell with no session can't turn catwalk mode on, unless given --session", async () => {
  const t = setup();
  const r = await t.shell("on");
  expect(r.ok).toBe(false);
  expect(r.out).toContain("per session");
  expect((await t.shell("--session", "a", "on")).ok).toBe(true);
  expect(context(await t.prompt("a", "q"))).toContain(draftOf("main"));
});

test("a shell inside a session (the host's session id in its environment) acts on that session", async () => {
  const t = setup("a");
  await t.shell("on", "notes");
  expect(context(await t.prompt("a", "q"))).toContain(draftOf("notes"));
  expect((await t.shell(":map")).out).toContain("conversations/notes/");
});

test("a second recent session on the same conversation gets a warning; a stale one doesn't count", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on");
  await t.prompt("a", "q");
  expect(reason(await t.prompt("b", "/catwalk on"))).toContain('another session is also on conversation "main" (a)');
  expect(reason(await t.prompt("c", "/catwalk on other"))).not.toContain("⚠️");
  t.clock.t += 25 * 60 * 60 * 1000;
  expect(reason(await t.prompt("d", "/catwalk on"))).not.toContain("⚠️");
});

test("/catwalk lists the sessions that are on, and which conversation each is in", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on");
  await t.prompt("b", "/catwalk on design-review");
  const out = reason(await t.prompt("b", "/catwalk"));
  expect(out).toContain("a → main");
  expect(out).toContain("b (this one) → design-review");
});

test("on: true left in state.json from before is ignored: sessions start off", async () => {
  const t = setup();
  await t.fs.write(`${ROOT}/.catwalk/state.json`, JSON.stringify({ on: true, conversation: "main", commit: "never" }));
  expect(await t.prompt("a", "hello")).toMatchObject({ hookSpecificOutput: { additionalContext: expect.stringContaining("commit = never") } });
  expect(context(await t.prompt("a", "hello again"))).toBe("");
  await t.prompt("a", "/catwalk set commit always");
  expect(JSON.parse((await t.fs.read(`${ROOT}/.catwalk/state.json`))!)).toEqual({ commit: "always" });
});
