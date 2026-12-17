/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Model: Claude Opus 5.5
 * Session Id: session_01LCLeLhZP2CjuM5zRiDbMax
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Proposed tests for issue #31: a node instruction says what a node is for
// (a todo list, a diagram, Q&A), and the agent gets it whenever it writes that node.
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
  const hook = (event: string, input: Input = {}): Promise<Output> => handle(d, event, { session_id: "s", cwd: ROOT, ...input }, "claude");
  const prompt = (text: string) => hook("UserPromptSubmit", { prompt: text });
  /** A full turn: the prompt, then the agent writes the draft and stops. */
  const turn = async (text: string, reply: string) => {
    const out = await prompt(text);
    const draft = (await fs.read(`${DIR}/draft.md`)) ?? "";
    await fs.write(`${DIR}/draft.md`, `${draft}\n${reply}`);
    await hook("Stop", { last_assistant_message: "ok" });
    return { out, draft };
  };
  return { fs, prompt, turn };
}

const reason = (o: Output) => String((o as { reason?: string })?.reason ?? "").replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "");
type Ctx = { additionalContext?: string; hookSpecificOutput?: { additionalContext?: string } };
const context = (o: Output) => String((o as Ctx)?.hookSpecificOutput?.additionalContext ?? (o as Ctx)?.additionalContext ?? "");

test("an instruction on a node goes to the agent every time it revises that node", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("shopping", "- [ ] sugar");
  expect(reason(await t.prompt("=:instruct a todo list: one checkbox per item"))).toContain("n1's instruction is now: a todo list");

  const { out, draft } = await t.turn("= add eggs", "- [ ] sugar\n- [ ] eggs");
  expect(draft).toContain("a todo list: one checkbox per item");
  expect(context(out)).toContain("a todo list: one checkbox per item");
});

test("a new reply under an instructed node doesn't get its instruction", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("shopping", "- [ ] sugar");
  await t.prompt(":instruct n1 a todo list");
  const { out, draft } = await t.turn("why sugar?", "For the cake.");
  expect(draft).not.toContain("a todo list");
  expect(context(out)).not.toContain("a todo list");
});

test(":instruct with no text shows it, :uninstruct clears it, and :map marks it", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("draw the flow", "```mermaid\nflowchart TD\n```");
  await t.prompt(":instruct n1 a mermaid diagram, nothing else");
  expect(reason(await t.prompt(":instruct n1"))).toContain("n1's instruction: a mermaid diagram");
  expect(reason(await t.prompt(":map"))).toContain("✎ a mermaid diagram");
  expect(await t.fs.read(`${DIR}/nodes/n1.md`)).toContain("instruction: a mermaid diagram");
  await t.prompt("=:uninstruct");
  expect(reason(await t.prompt("=:instruct"))).toContain("n1 has no instruction");
});

test(":instruct refuses a section, and a node that doesn't exist", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("plan", "## One\na\n## Two\nb");
  expect(reason(await t.prompt(":instruct n1.2 a table"))).toContain("refused");
  expect(reason(await t.prompt(":instruct n9 a table"))).toContain("there is no n9");
});

test("bare :instruct makes an empty node with the instruction; = fills it, a plain prompt goes under it", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("shopping", "- [ ] sugar");
  expect(reason(await t.prompt(":instruct todo list"))).toContain("made n2, empty, with the instruction: todo list");
  const filled = await t.turn("= fish, chicken, chips", "- [ ] fish");
  expect(filled.draft).toContain("Revise n2");
  expect(filled.draft).toContain("todo list");
  const under = await t.turn("why fish?", "Fridays.");
  expect(under.draft).toContain("Write reply n3, under n2");
  expect(under.draft).not.toContain("todo list");
});

test("bare :stay then :instruct: an empty stayed node that plain prompts fill", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("hi", "hello");
  expect(reason(await t.prompt(":stay"))).toContain("made n2, empty, and staying on it");
  // while staying, bare :instruct goes on the stayed node rather than making another
  expect(reason(await t.prompt(":instruct a todo list"))).toContain("n2's instruction is now: a todo list");
  const { draft } = await t.turn("fish, chicken, chips", "- [ ] fish");
  expect(draft).toContain("Revise n2");
  expect(draft).toContain("a todo list");
});

test("=:stay and =:instruct act on the focus", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("shopping", "- [ ] sugar");
  expect(reason(await t.prompt("=:instruct a todo list"))).toContain("n1's instruction is now: a todo list");
  expect(reason(await t.prompt("=:stay"))).toContain("staying on n1");
  const { draft } = await t.turn("add eggs", "- [ ] sugar\n- [ ] eggs");
  expect(draft).toContain("Revise n1");
});

test("=: only goes with the commands that read like prompts", async () => {
  const t = setup();
  await t.prompt("/catwalk on");
  await t.turn("hi", "hello");
  // not a command: it goes to the agent as a prompt
  const { draft } = await t.turn("=:dead n1", "ok");
  expect(draft).toContain("Write reply n2");
});
