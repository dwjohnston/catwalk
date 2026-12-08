/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The hooks and the /catwalk command, driven the way the hosts drive them, on fake services.
import { expect, test } from "bun:test";
import { FakeClock } from "../services/Clock/FakeClock.ts";
import { FakeFileSystem } from "../services/FileSystem/FakeFileSystem.ts";
import { FakeGit } from "../services/Git/FakeGit.ts";
import { runCatwalk } from "./commands.ts";
import type { Deps } from "./deps.ts";
import { type Host, type Input, type Output, handle } from "./hooks.ts";

const ROOT = "/work/proj";
const CONV = `${ROOT}/.catwalk/conversations/main`;
const DRAFT = `${CONV}/draft.md`;

function setup() {
  const fs = new FakeFileSystem();
  const git = new FakeGit(ROOT);
  const d: Deps = { fs, clock: new FakeClock(), git, config: { cwd: ROOT, cliCommand: "catwalk" } };
  const hook = (event: string, input: Input = {}, host: Host = "claude"): Promise<Output> =>
    handle(d, event, { session_id: "s1", cwd: ROOT, ...input }, host);
  const prompt = (text: string, host: Host = "claude") => hook("UserPromptSubmit", { prompt: text }, host);
  const writeDraft = async (body: string) => fs.write(DRAFT, `${(await fs.read(DRAFT)) ?? ""}${body}`);
  const reviseDraft = async (body: string) => fs.write(DRAFT, `${((await fs.read(DRAFT)) ?? "").replace(/-->\n[\s\S]*$/, "-->\n")}${body}`);
  const stop = (input: Input = {}) => hook("Stop", input);
  const graph = async () => JSON.parse((await fs.read(`${CONV}/graph.json`))!) as { focus: string | null; nodes: Record<string, { parent: string | null; rev: number; chat?: string }> };
  const view = async () => (await fs.read(`${CONV}/conversation.md`))!;
  return { d, fs, git, hook, prompt, writeDraft, reviseDraft, stop, graph, view };
}

const reason = (o: Output) => String((o as { reason?: string })?.reason ?? "");
const context = (o: Output) => String(((o as { hookSpecificOutput?: { additionalContext?: string } })?.hookSpecificOutput?.additionalContext) ?? "");

test("hooks do nothing in a project where catwalk was never turned on", async () => {
  const t = setup();
  expect(await t.hook("SessionStart")).toBeUndefined();
  expect(await t.prompt("hello")).toBeUndefined();
  expect(t.fs.files.size).toBe(0);
});

test("/catwalk typed in Claude Code runs in the hook, with no model turn", async () => {
  const t = setup();
  const out = await t.prompt("/catwalk on");
  expect(out).toMatchObject({ decision: "block", suppressOriginalPrompt: true });
  expect(reason(out)).toContain("catwalk mode on");
  expect(await t.fs.read(`${ROOT}/.catwalk/.gitignore`)).toContain("*");
  expect(reason(await t.prompt("/catwalk"))).toContain("catwalk mode  on");
  expect(reason(await t.prompt("/catwalk set commit sometimes"))).toContain('no value "sometimes"');
  expect(reason(await t.prompt("/catwalk frobnicate"))).toContain("unknown command");
});

test("a turn: the prompt prepares the draft, Stop takes it into the graph", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  const out = await t.prompt("Which cache should we use?");
  expect(context(out)).toContain(`Write your reply into: ${DRAFT}`);
  expect(context(out)).toContain("catwalk mode is on"); // the settings changed since the session began
  await t.writeDraft("Use Redis.\n\n## Why\n\nIt's there.\n\n## Risks\n\nMemory.");
  expect(await t.stop({ last_assistant_message: "n1: Redis" })).toBeUndefined();
  const g = await t.graph();
  expect(g.focus).toBe("n1");
  const v = await t.view();
  expect(v).toContain("n1.2 · Risks");
  expect(v).toContain("<style>");
  expect(await t.fs.read(`${CONV}/nodes/n1.md`)).toContain("## Risks");
});

test("branching, revising a section, and navigation with no model turn", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("q1");
  await t.writeDraft("A1.\n\n## One\n\nx\n\n## Two\n\ny");
  await t.stop();
  await t.prompt("q2");
  await t.writeDraft("A2.");
  await t.stop();
  await t.prompt("@n1 q3");
  await t.writeDraft("A3.");
  await t.stop();
  expect((await t.graph()).nodes.n3!.parent).toBe("n1");

  await t.prompt("@n1.2= make it shorter");
  expect(await t.fs.read(DRAFT)).toContain("## Two\n\ny");
  await t.reviseDraft("## Two\n\nshort");
  await t.stop();
  const g = await t.graph();
  expect(g.nodes.n1!.rev).toBe(1);
  expect(await t.fs.read(`${CONV}/nodes/n1.md`)).toContain("## One\n\nx\n\n## Two\n\nshort");

  const dead = await t.prompt(":dead n2");
  expect(reason(dead)).toContain("n2 marked dead");
  expect(reason(await t.prompt(":map"))).toContain("· n2 A2.  [✕ dead]");
  expect(reason(await t.prompt(":stage n2 n3 n1 n1.1"))).toContain("refused");
});

test("a reply given only in the chat is sent back once, then kept", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("hi");
  expect(reason(await t.stop({ last_assistant_message: "Hello there." }))).toContain("write your reply into");
  expect(await t.stop({ last_assistant_message: "Hello there.", stop_hook_active: true })).toBeUndefined();
  expect(await t.fs.read(`${CONV}/nodes/n1.md`)).toContain("Hello there.");
});

test("catwalk's own files are write-protected, except the draft", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  const deny = await t.hook("PreToolUse", { tool_name: "Write", tool_input: { file_path: `${CONV}/graph.json` } });
  expect(deny).toMatchObject({ hookSpecificOutput: { permissionDecision: "deny" } });
  expect(await t.hook("PreToolUse", { tool_name: "Write", tool_input: { file_path: DRAFT } })).toBeUndefined();
  expect(await t.hook("PreToolUse", { tool_name: "Bash", tool_input: { command: "rm -rf .catwalk/x" } })).toMatchObject({ hookSpecificOutput: { permissionDecision: "deny" } });
});

test("commit never denies history-writing git commands", async () => {
  const t = setup();
  await t.prompt("/catwalk set commit never");
  const bash = (command: string) => t.hook("PreToolUse", { tool_name: "Bash", tool_input: { command } });
  expect(await bash("git -C x commit -m hi")).toMatchObject({ hookSpecificOutput: { permissionDecision: "deny" } });
  expect(await bash("git push origin main")).toBeDefined();
  expect(await bash("git status && git diff")).toBeUndefined();
});

test("commit always refuses one stop while a file edited this turn is uncommitted", async () => {
  const t = setup();
  await t.prompt("/catwalk set commit always");
  await t.prompt("change a file");
  await t.hook("PostToolUse", { tool_name: "Edit", tool_input: { file_path: `${ROOT}/src/a.ts` } });
  t.git.dirty.add("src/a.ts");
  expect(reason(await t.stop())).toContain("src/a.ts");
  expect(await t.stop({ stop_hook_active: true })).toBeUndefined();
  await t.prompt("again");
  await t.hook("PostToolUse", { tool_name: "Edit", tool_input: { file_path: `${ROOT}/src/a.ts` } });
  t.git.dirty.clear();
  expect(await t.stop()).toBeUndefined();
});

test("Copilot: its own output shape, and the Claude registration stands aside", async () => {
  const t = setup();
  await runCatwalk(t.d, ["set", "commit", "never"], ROOT);
  const deny = await t.hook("PreToolUse", { tool_name: "bash", toolArgs: JSON.stringify({ command: "git commit -m x" }) }, "copilot");
  expect(deny).toMatchObject({ permissionDecision: "deny" });
  expect(await t.hook("PreToolUse", { timestamp: 1, tool_name: "Bash", tool_input: { command: "git commit" } }, "claude")).toBeUndefined();
  // Copilot hears of a settings change on its next tool call
  expect(await t.hook("PostToolUse", { tool_name: "bash" }, "copilot")).toMatchObject({ additionalContext: expect.stringContaining("commit = never") });
});

test("Copilot: /catwalk isn't run by the prompt hook (the skill runs it)", async () => {
  const t = setup();
  expect(await t.prompt("/catwalk on", "copilot")).toBeUndefined();
  expect(await t.fs.exists(`${ROOT}/.catwalk`)).toBe(false);
});

test("new and switch conversations", async () => {
  const t = setup();
  const run = (...argv: string[]) => runCatwalk(t.d, argv, ROOT);
  await run("on");
  expect((await run("switch", "other")).ok).toBe(false);
  expect((await run("new", "other")).out).toContain('started conversation "other"');
  expect((await run("new", "other")).ok).toBe(false);
  expect((await run("new", "../x")).ok).toBe(false);
  expect((await run("switch", "main")).ok).toBe(true);
  expect((await run(":map")).out).toContain("empty");
});
