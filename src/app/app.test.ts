/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLmBgf5SUUj8Wem9yKS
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
import { FakeModules } from "../services/Modules/FakeModules.ts";
import { runCatwalk } from "./commands.ts";
import type { Deps } from "./deps.ts";
import { type Host, type Input, type Output, handle } from "./hooks.ts";

const ROOT = "/work/proj";
const CONV = `${ROOT}/.catwalk/conversations/main`;
const DRAFT = `${CONV}/draft.md`;

// runCatwalk from a "shell" runs in session s1, as Claude Code's CLAUDE_CODE_SESSION_ID would say.
function setup() {
  const fs = new FakeFileSystem();
  const modules = new FakeModules();
  const d: Deps = { fs, clock: new FakeClock(), modules, config: { cwd: ROOT, cliCommand: "catwalk", sessionId: "s1" } };
  const hook = (event: string, input: Input = {}, host: Host = "claude"): Promise<Output> =>
    handle(d, event, { session_id: "s1", cwd: ROOT, ...input }, host);
  const prompt = (text: string, host: Host = "claude") => hook("UserPromptSubmit", { prompt: text }, host);
  const writeDraft = async (body: string) => fs.write(DRAFT, `${(await fs.read(DRAFT)) ?? ""}${body}`);
  const reviseDraft = async (body: string) => fs.write(DRAFT, `${((await fs.read(DRAFT)) ?? "").replace(/-->\n[\s\S]*$/, "-->\n")}${body}`);
  const stop = (input: Input = {}) => hook("Stop", input);
  const graph = async () => JSON.parse((await fs.read(`${CONV}/graph.json`))!) as { focus: string | null; nodes: Record<string, { parent: string | null; rev: number; chat?: string }>; pending?: { op: string; target: string; prompt: string } };
  const view = async () => (await fs.read(`${CONV}/conversation.md`))!;
  return { d, fs, modules, hook, prompt, writeDraft, reviseDraft, stop, graph, view };
}

// Claude Code reasons are coloured; compare the plain text.
const reason = (o: Output) => String((o as { reason?: string })?.reason ?? "").replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "");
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
  expect(await t.fs.read(`${ROOT}/.catwalk/.gitignore`)).toContain("\nsessions/\n");
  expect(await t.fs.read(`${ROOT}/.catwalk/.gitignore`)).toContain("\nstate.json\n");
  expect(await t.fs.read(`${ROOT}/.catwalk/.gitignore`)).toEndWith("\nconversations/\n");
  expect(reason(await t.prompt("/catwalk"))).toContain("catwalk mode  on");
  expect(reason(await t.prompt("/catwalk set commit sometimes"))).toContain('no mode "commit"');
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
  expect(v).toContain(">n1.2</span>");
  expect(v).toContain(">Risks</span>");
  expect(v).toContain("<p>Memory.</p>");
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
  expect(reason(await t.prompt(":stage n2 n3 n1 n1.1"))).toContain("⚠️⚠️⚠️ refused: ");
  // a prefixed prompt while staying is refused, with the warning
  await t.prompt(":stay n3");
  expect(reason(await t.prompt("@n1 q4"))).toContain("catwalk: ⚠️⚠️⚠️ refused: ");
  expect(reason(await t.prompt(":unstay"))).not.toContain("⚠️");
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

test("a .gitignore left by an earlier version is replaced, one the user wrote is kept", async () => {
  const t = setup();
  await t.fs.write(`${ROOT}/.catwalk/.gitignore`, "# catwalk's state: per person, never committed.\n*\n");
  await t.prompt("/catwalk on");
  expect(await t.fs.read(`${ROOT}/.catwalk/.gitignore`)).toEndWith("\nconversations/\n");
  await t.fs.write(`${ROOT}/.catwalk/.gitignore`, "mine\n");
  await t.prompt("/catwalk off");
  expect(await t.fs.read(`${ROOT}/.catwalk/.gitignore`)).toBe("mine\n");
});

test("Copilot: its own output shape, and the Claude registration stands aside", async () => {
  const t = setup();
  await runCatwalk(t.d, ["off"], ROOT);
  const rm = "rm .catwalk/state.json";
  // the payload as Copilot CLI sends it to a hook registered as PreToolUse
  const deny = await t.hook("PreToolUse", { timestamp: "2026-12-08T22:42:32.424Z", tool_name: "Bash", tool_input: { command: rm } }, "copilot");
  expect(deny).toMatchObject({ permissionDecision: "deny" });
  expect(await t.hook("PreToolUse", { tool_name: "bash", toolArgs: JSON.stringify({ command: rm }) }, "copilot")).toMatchObject({ permissionDecision: "deny" });
  expect(await t.hook("PreToolUse", { timestamp: 1, tool_name: "Bash", tool_input: { command: rm } }, "claude")).toBeUndefined();
  // a settings change made mid-turn arrives with the next tool call
  await runCatwalk(t.d, ["on"], ROOT);
  expect(await t.hook("PostToolUse", { tool_name: "Bash" }, "copilot")).toMatchObject({ additionalContext: expect.stringContaining("catwalk mode is on") });
});

test("Copilot: /catwalk runs in the prompt hook, with no model turn and no node", async () => {
  const t = setup();
  const on = await t.prompt("/catwalk on", "copilot");
  expect(on).toMatchObject({ decision: "block" });
  expect(on).not.toHaveProperty("suppressOriginalPrompt");
  expect(reason(on)).toContain("catwalk mode on");
  expect(reason(await t.prompt("/catwalk set commit never", "copilot"))).toContain('no mode "commit"');
  expect(Object.keys((await t.graph()).nodes)).toEqual([]);
});

// Copilot CLI 1.0.123 hands the prompt hook the skill's expanded text, not what was typed.
const copilotSkill = (args: string) =>
  `The user explicitly invoked the "/catwalk" skill. Follow its instructions now.\n\n<skill-context name="catwalk">\nBase directory for this skill: /plugin/skills/catwalk\n\n# catwalk\n\nRun \`/catwalk on\`.\n\n\nARGUMENTS: ${args}\n</skill-context>`;

test("Copilot: /catwalk expanded into the skill still runs in the prompt hook, with no node", async () => {
  const t = setup();
  expect(reason(await t.prompt(copilotSkill("on"), "copilot"))).toContain("catwalk mode on");
  expect(reason(await t.prompt(copilotSkill(""), "copilot"))).toContain("catwalk mode  on");
  expect(reason(await t.prompt(copilotSkill("new design-review"), "copilot"))).toContain(`conversation "design-review"`);
  expect(Object.keys((await t.graph()).nodes)).toEqual([]);
  // Quoting the skill inside a longer prompt doesn't run it.
  expect(await t.prompt(`look at this:\n${copilotSkill("off")}\nwhy?`, "copilot")).not.toMatchObject({ decision: "block" });
});

test("Copilot: a skill typed after a prefix still revises, with the typed text as the prompt", async () => {
  const t = setup();
  await runCatwalk(t.d, ["on"], ROOT);
  await t.prompt("hello", "copilot");
  await t.writeDraft("Hello.\n");
  await t.hook("Stop", { stop_hook_active: false }, "copilot");
  // Copilot CLI 1.0.128 puts the skill's text in front of `= /write-for-the-human shorter`
  const typed = "= /write-for-the-human shorter";
  await t.prompt(`The user explicitly invoked the "/write-for-the-human" skill. Follow its instructions now.\n\n<skill-context name="write-for-the-human">\nBase directory for this skill: /home/u/.copilot/skills/write-for-the-human\n\nWrite plainly.\n\n</skill-context>\n\n${typed}`, "copilot");
  const g = await t.graph();
  expect(Object.keys(g.nodes)).toEqual(["n1"]);
  expect(g.pending).toMatchObject({ op: "revise", target: "n1", prompt: "/write-for-the-human shorter" });
});

test("Copilot: a settings change arrives with the next prompt, and a prompt gets its draft", async () => {
  const t = setup();
  await t.hook("SessionStart", {}, "copilot");
  await runCatwalk(t.d, ["on"], ROOT);
  const out = String((await t.prompt("hello", "copilot") as { additionalContext?: string })?.additionalContext ?? "");
  expect(out).toContain("catwalk mode is on");
  expect(out).toContain(DRAFT);
  // Edit as Copilot sends it: `path`, not `file_path`
  const edit = await t.hook("PreToolUse", { tool_name: "Edit", tool_input: { path: `${ROOT}/.catwalk/state.json`, old_str: "a", new_str: "b" } }, "copilot");
  expect(edit).toMatchObject({ permissionDecision: "deny" });
  expect(await t.hook("PreToolUse", { tool_name: "Edit", tool_input: { path: DRAFT, old_str: "a", new_str: "b" } }, "copilot")).toBeUndefined();
});

test("Copilot: the last reply is read from its events.jsonl transcript", async () => {
  const t = setup();
  await runCatwalk(t.d, ["on"], ROOT);
  await t.prompt("hello", "copilot");
  const transcript = `${ROOT}/events.jsonl`;
  await t.fs.write(transcript, [
    { type: "assistant.message", data: { content: "", toolRequests: [{ toolCallId: "t1" }] } },
    { type: "tool.execution_complete", data: { toolCallId: "t1" } },
    { type: "assistant.message", data: { content: "Hi there, answered only in the chat." } },
    { type: "assistant.turn_end", data: { turnId: "1" } },
  ].map((e) => JSON.stringify(e)).join("\n"));
  // sent back once to write the draft, then the chat reply is kept as the node
  expect(reason(await t.hook("Stop", { transcript_path: transcript, stop_hook_active: false }, "copilot"))).toContain(DRAFT);
  await t.hook("Stop", { transcript_path: transcript, stop_hook_active: true }, "copilot");
  expect((await t.graph()).nodes.n1?.chat ?? "").toBe("");
  expect(await t.fs.read(`${CONV}/nodes/n1.md`)).toContain("answered only in the chat");
});

test("Copilot: the Stop hook's reason, passed back in as a prompt, continues the turn", async () => {
  const t = setup();
  await runCatwalk(t.d, ["on"], ROOT);
  await t.prompt("hello", "copilot");
  // answered only in the chat: sent back to write the draft
  const sentBack = reason(await t.hook("Stop", { last_assistant_message: "4" }, "copilot"));
  expect(sentBack).toContain(DRAFT);
  // Copilot runs the prompt hook on the reason: no new node, the draft is kept
  expect(await t.prompt(sentBack, "copilot")).toBeUndefined();
  await t.writeDraft("2 + 2 = 4.\n");
  expect(await t.hook("Stop", { stop_hook_active: true }, "copilot")).toBeUndefined();
  const g = await t.graph();
  expect(Object.keys(g.nodes)).toEqual(["n1"]);
  expect(await t.fs.read(`${CONV}/nodes/n1.md`)).toContain("2 + 2 = 4.");
  // the user's next prompt is a new node as usual
  await t.prompt("and 3+3?", "copilot");
  expect(await t.fs.read(DRAFT)).toContain("n2");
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

test("the view: commands folded away at the top, each reply in full in its card", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("q1");
  await t.writeDraft("First answer.\n\n## Part\n\nThe whole part, not one line of it.\n\nA second paragraph.");
  await t.stop();
  await t.prompt("q2");
  await t.writeDraft("Second answer.");
  await t.stop();
  const v = await t.view();
  expect(v.indexOf("<details><summary>Prompt prefixes and commands")).toBeLessThan(v.indexOf("<style>"));
  for (const cmd of [":dead", ":alive", ":delete", ":splice", ":squash", ":extract", ":fold", ":unfold", ":stage", ":stay", ":unstay", ":end", ":active", ":map", ":snapshot", ":preserve"]) expect(v).toContain(`\`${cmd}`);
  // every section's whole text is in the card, and nothing is repeated below the graph:
  expect(v).toContain("<p>A second paragraph.</p>");
  expect(v.split("Second answer.").length).toBe(3);
  // the full-screen popover holds the card a second time, untruncated
  expect(v.split("A second paragraph.").length).toBe(3);
  expect(v).toContain('popovertarget="cw-fs-n1"');
  expect(v).toContain('<div id="cw-fs-n1" class="cw-pop" popover>');
  // section titles are bold
  expect(v).toMatch(/font-weight:700;font-size:12.5px;line-height:1.25">Part</);
});

test("what a delete removes is gone from the view at once", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("q1");
  await t.writeDraft("A1.\n\n## Keep\n\nk\n\n## Drop\n\nd");
  await t.stop();
  await t.prompt("q2");
  await t.writeDraft("A2.");
  await t.stop();
  await t.prompt("@n1");
  expect(reason(await t.prompt(":delete n2 n1.2"))).toContain("deleted");
  const v = await t.view();
  expect(v).not.toContain("deleted");
  expect(v).not.toContain(">n2<");
  expect(v).not.toContain("n1.2");
  expect(v).toContain(">n1.1</span>");
});

test(".catwalk/prompt.md: written with the built-in instructions, and the user's edits replace them", async () => {
  const t = setup();
  const run = (...argv: string[]) => runCatwalk(t.d, argv, ROOT);
  await run("on");
  const file = `${ROOT}/.catwalk/prompt.md`;
  expect(await t.fs.read(file)).toContain("catwalk mode is on");
  expect((await run()).out).toContain(".catwalk/prompt.md");
  await t.fs.write(file, "## my catwalk\n\nWrite haiku into the draft.");
  const ctx = context(await t.prompt("q1"));
  expect(ctx).toContain("Write haiku into the draft.");
  expect(ctx).not.toContain("## catwalk mode is on");
  expect(JSON.parse((await t.fs.read(`${ROOT}/.catwalk/state.json`)) ?? "{}")).not.toHaveProperty("prompt");
});

test("a conversation's prompt.md adds to the root one, for that conversation only", async () => {
  const t = setup();
  const run = (...argv: string[]) => runCatwalk(t.d, argv, ROOT);
  await run("on");
  await t.prompt("q1");
  const file = `${ROOT}/.catwalk/conversations/main/prompt.md`;
  expect(await t.fs.read(file)).toBe("");
  await t.fs.write(file, "Keep this node as a todo list.");
  const ctx = context(await t.prompt("q2"));
  expect(ctx).toContain("## catwalk mode is on");
  expect(ctx).toContain('## This conversation: "main"');
  expect(ctx).toContain("Keep this node as a todo list.");
  await run("new", "other");
  expect(context(await t.prompt("q3"))).not.toContain("Keep this node as a todo list.");
  expect(JSON.parse((await t.fs.read(`${ROOT}/.catwalk/state.json`)) ?? "{}")).not.toHaveProperty("conversationPrompt");
});

test("SessionStart gives the agent the conversation from the first reply to the focus", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("Which cache should we use?");
  await t.writeDraft("Use Redis.");
  await t.stop({ last_assistant_message: "n1: Redis" });
  await t.prompt("And for queues?");
  await t.writeDraft("Use SQS.");
  await t.stop({ last_assistant_message: "n2: SQS" });
  const out = context(await t.hook("SessionStart"));
  expect(out).toContain("Which cache should we use?");
  expect(out).toContain("Use Redis.");
  expect(out).toContain("And for queues?");
  expect(out).toContain("Use SQS.");
});

test(":snapshot copies the conversation as it is now, named by the time, into .catwalk/snapshots", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("first");
  await t.writeDraft("# One\n\nhello");
  await t.stop();
  const out = await t.prompt(":snapshot");
  const at = `${ROOT}/.catwalk/snapshots/main-2026-12-08-0000`;
  expect(reason(out)).toContain("saved to .catwalk/snapshots/main-2026-12-08-0000");
  expect(await t.fs.read(`${at}/graph.json`)).toBe((await t.fs.read(`${CONV}/graph.json`))!);
  expect(await t.fs.read(`${at}/conversation.md`)).toBe(await t.view());
  expect(await t.fs.read(`${at}/nodes/n1.md`)).toContain("hello");
  expect(await t.fs.read(`${at}/draft.md`)).toBeUndefined();
  expect(reason(await t.prompt(":snapshot"))).toContain("already exists");
});

test(":snapshot takes a name and a location, and the location defaults to catwalk.config.ts", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("first");
  await t.writeDraft("hello");
  await t.stop();
  expect(reason(await t.prompt(":snapshot caching docs/talks"))).toContain("saved to docs/talks/caching");
  expect(await t.fs.read(`${ROOT}/docs/talks/caching/nodes/n1.md`)).toContain("hello");
  t.modules.modules.set(`${ROOT}/.catwalk/catwalk.config.ts`, { default: { snapshotDir: "decisions" } });
  expect(reason(await t.prompt(":snapshot caching"))).toContain("saved to decisions/caching");
  expect(reason(await t.prompt(":snapshot ../escape"))).toContain("refused");
  expect(reason(await t.prompt(":snapshot a b c"))).toContain("usage");
});

test(":preserve keeps the conversation under its own name, and saving again updates the same copy", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("first");
  await t.writeDraft("# One\n\nhello");
  await t.stop();
  await t.prompt("second");
  await t.writeDraft("# Two\n\nthere");
  await t.stop();
  const at = `${ROOT}/.catwalk/preserved/main`;
  expect(reason(await t.prompt(":preserve"))).toContain("preserved in .catwalk/preserved/main");
  expect(await t.fs.read(`${at}/graph.json`)).toBe((await t.fs.read(`${CONV}/graph.json`))!);
  expect(await t.fs.read(`${at}/nodes/n2.md`)).toContain("there");
  expect(await t.fs.read(`${at}/draft.md`)).toBeUndefined();

  await t.prompt(":delete n2");
  const out = reason(await t.prompt(":preserve"));
  expect(out).toContain("(updated)");
  expect(out).not.toContain("refused");
  expect(await t.fs.read(`${at}/graph.json`)).toBe((await t.fs.read(`${CONV}/graph.json`))!);
  expect(await t.fs.read(`${at}/nodes/n1.md`)).toContain("hello");
  expect(await t.fs.read(`${at}/nodes/n2.md`)).toBeUndefined();
});

test(":preserve takes a name and a location, and the location defaults to preserveDir", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.prompt("first");
  await t.writeDraft("hello");
  await t.stop();
  expect(reason(await t.prompt(":preserve caching docs/talks"))).toContain("preserved in docs/talks/caching");
  t.modules.modules.set(`${ROOT}/.catwalk/catwalk.config.ts`, { default: { snapshotDir: "debug", preserveDir: "kept" } });
  expect(reason(await t.prompt(":preserve"))).toContain("preserved in kept/main");
  expect(reason(await t.prompt(":snapshot x"))).toContain("saved to debug/x");
  expect(reason(await t.prompt(":preserve ../escape"))).toContain("refused");
  expect(reason(await t.prompt(":preserve a b c"))).toContain("usage");
});
