/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Model: Claude Opus 5.5
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Proposed tests for `/catwalk set inject-history on`: a session that joins a
// conversation (after /clear, say) is given the branch's earlier replies on its
// first prompt there, instead of having to read them from nodes/<id>.md.
import { expect, test } from "bun:test";
import { FakeClock } from "../services/Clock/FakeClock.ts";
import { FakeFileSystem } from "../services/FileSystem/FakeFileSystem.ts";
import { FakeModules } from "../services/Modules/FakeModules.ts";
import type { Deps } from "./deps.ts";
import { type Input, type Output, handle } from "./hooks.ts";

const ROOT = "/work/proj";
const DIR = `${ROOT}/.catwalk/conversations/main`;

function setup() {
  const fs = new FakeFileSystem();
  const d: Deps = { fs, clock: new FakeClock(), modules: new FakeModules(), config: { cwd: ROOT, cliCommand: "catwalk" } };
  const hook = (sid: string, event: string, input: Input = {}): Promise<Output> => handle(d, event, { session_id: sid, cwd: ROOT, ...input }, "claude");
  const prompt = (sid: string, text: string) => hook(sid, "UserPromptSubmit", { prompt: text });
  const turn = async (sid: string, text: string, reply: string) => {
    const out = await prompt(sid, text);
    await fs.write(`${DIR}/draft.md`, `${(await fs.read(`${DIR}/draft.md`)) ?? ""}\n${reply}`);
    await hook(sid, "Stop", { last_assistant_message: "ok" });
    return context(out);
  };
  return { fs, hook, prompt, turn };
}

const context = (o: Output) => String((o as { hookSpecificOutput?: { additionalContext?: string } })?.hookSpecificOutput?.additionalContext ?? "");

/** Two replies in session a, then /clear: a new session b turns catwalk mode on. */
async function cleared(t: ReturnType<typeof setup>, injectHistory: boolean) {
  await t.prompt("a", "/catwalk on");
  if (injectHistory) await t.prompt("a", "/catwalk set inject-history on");
  await t.turn("a", "Which cache?", "Use Redis.");
  await t.turn("a", "And queues?", "Use SQS.");
  await t.hook("b", "SessionStart");
  await t.prompt("b", "/catwalk on");
}

test("with inject-history on, a new session's first prompt carries the branch up to the parent", async () => {
  const t = setup();
  await cleared(t, true);
  const ctx = await t.turn("b", "Why SQS?", "Managed.");
  expect(ctx).toContain("inject-history is on");
  expect(ctx).toContain("Which cache?");
  expect(ctx).toContain("Use Redis.");
  expect(ctx).toContain("Use SQS.");
  expect(ctx).not.toContain("Managed.");
});

test("the branch is sent once per session, not on every prompt", async () => {
  const t = setup();
  await cleared(t, true);
  await t.turn("b", "Why SQS?", "Managed.");
  expect(await t.turn("b", "Cost?", "Cheap.")).not.toContain("Use Redis.");
});

test("a revision gets the branch up to and including the node revised", async () => {
  const t = setup();
  await cleared(t, true);
  const ctx = await t.turn("b", "@n1= Which cache, briefly?", "Redis.");
  expect(ctx).toContain("Which cache?");
  expect(ctx).not.toContain("Use SQS.");
});

test("with inject-history off, nothing is sent", async () => {
  const t = setup();
  await cleared(t, false);
  expect(await t.turn("b", "Why SQS?", "Managed.")).not.toContain("Use Redis.");
});

test("setting inject-history keeps the modes set", async () => {
  const t = setup();
  await t.fs.write(`${ROOT}/.catwalk/state.json`, JSON.stringify({ modes: { m: "v" } }));
  await t.prompt("a", "/catwalk set inject-history on");
  expect(JSON.parse((await t.fs.read(`${ROOT}/.catwalk/state.json`))!)).toEqual({ modes: { m: "v" }, injectHistory: true });
  await t.prompt("a", "/catwalk set inject-history off");
  expect(JSON.parse((await t.fs.read(`${ROOT}/.catwalk/state.json`))!)).toEqual({ modes: { m: "v" } });
});

test("moving to another branch sends the replies on it the session hasn't seen, and only those", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on");
  await t.prompt("a", "/catwalk set inject-history on");
  await t.turn("a", "Which cache?", "Use Redis.");
  await t.turn("a", "And queues?", "Use SQS.");
  await t.turn("a", "@n1 What about Memcached?", "Simpler, no persistence.");
  await t.hook("b", "SessionStart");
  await t.prompt("b", "/catwalk on");
  // Session b is on n1 › n3 first.
  await t.turn("b", "@n3 Why no persistence?", "It's memory only.");
  // Then it moves to n1 › n2, which it has never been sent.
  const ctx = await t.turn("b", "@n2 Why SQS?", "Managed.");
  expect(ctx).toContain("Use SQS.");
  expect(ctx).not.toContain("Use Redis.");
  expect(ctx).not.toContain("Simpler, no persistence.");
});

test("a session isn't sent replies it wrote itself", async () => {
  const t = setup();
  await t.prompt("a", "/catwalk on");
  await t.prompt("a", "/catwalk set inject-history on");
  await t.turn("a", "Which cache?", "Use Redis.");
  await t.turn("a", "And queues?", "Use SQS.");
  expect(await t.turn("a", "@n1 Memcached?", "Simpler.")).not.toContain("Use Redis.");
});
