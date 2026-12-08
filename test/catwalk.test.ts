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

// The 40 tests of the original agent modes (meta-repo-template, modes/test),
// ported. The parts about open questions and decisions are dropped, because
// those aren't built yet. Everything runs on an in-memory filesystem and a fake
// clock, except the commit = always test, which needs a real git repository.
import { beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { nodeFs, realGit } from "../src/cli.ts";
import { runCatwalk } from "../src/commands.ts";
import { commitNeverDeny } from "../src/commit.ts";
import { handle as handleHook, type Host, type Input } from "../src/hooks.ts";
import { loadGraph, parseDraft, paths, type Exchange, type Graph } from "../src/reed/graph.ts";
import { parsePrefix } from "../src/reed/prefix.ts";
import type { Services } from "../src/services.ts";
import { readState } from "../src/state.ts";
import { captureIO, fakeServices, type MemFs } from "./fakes.ts";

const root = "/proj";
let svc: Services & { fs: MemFs };
const S = { session_id: "s1" };

beforeEach(async () => {
  svc = await fakeServices(root);
});

type Out = Record<string, any> | undefined;
const handle = (event: string, input: Input, host?: Host) => handleHook(svc, event, input, host) as Promise<Out>;
const cli = (argv: string[]) => runCatwalk(svc, argv, captureIO(), root);
const ctx = (out: Out) => out?.hookSpecificOutput?.additionalContext as string | undefined;
const prompt = (text: string) => handle("UserPromptSubmit", { ...S, prompt: text });
const stop = (msg = "", active = false) => handle("Stop", { ...S, last_assistant_message: msg, stop_hook_active: active });
const draft = () => paths(root, "main").draft;
const graph = () => loadGraph(svc, root, "main");
const read = async (p: string) => (await svc.fs.read(p)) ?? "";
const write = (p: string, text: string) => svc.fs.write(p, text);
const view = () => read(paths(root, "main").view);
const ex = (g: Graph, id: string) => g.nodes[id] as Exchange;

describe("no modes", () => {
  test("hooks do nothing and create nothing without .agent-modes/", async () => {
    expect(await handle("SessionStart", S)).toBeUndefined();
    expect(await prompt("hi")).toBeUndefined();
    expect(await svc.fs.exists(join(root, ".agent-modes"))).toBe(false);
  });
});

describe("catwalk CLI and injection", () => {
  test("set, inject at session start, gitignore itself", async () => {
    expect(await cli(["commit", "never"])).toBe(0);
    expect(await read(join(root, ".agent-modes/.gitignore"))).toContain("*");
    expect(ctx(await handle("SessionStart", S))).toContain("commit = never");
    // Same modes: nothing re-injected on the next prompt.
    expect(await prompt("hello")).toBeUndefined();
  });

  test("a mode change reaches a running session on its next prompt", async () => {
    await cli(["commit", "never"]);
    await handle("SessionStart", S);
    await cli(["commit", "always"]);
    expect(ctx(await prompt("go"))).toContain("commit = always");
    await cli(["off"]);
    expect(ctx(await prompt("go"))).toContain("turned all agent modes off");
  });

  test("unknown axis or value is rejected", async () => {
    expect(await cli(["nope", "x"])).toBe(2);
    expect(await cli(["commit", "sometimes"])).toBe(2);
  });
});

describe("commit modes", () => {
  test("never: blocks history-writing git commands", async () => {
    expect(commitNeverDeny("git commit -m x")).toBeDefined();
    expect(commitNeverDeny("cd a && git -C b push origin main")).toBeDefined();
    expect(commitNeverDeny("git status && git diff")).toBeUndefined();
    expect(commitNeverDeny("echo 'git log'")).toBeUndefined();
    await cli(["commit", "never"]);
    const out = await handle("PreToolUse", { ...S, tool_name: "Bash", tool_input: { command: "git commit -am wip" } });
    expect(out?.hookSpecificOutput.permissionDecision).toBe("deny");
  });

  test("always: Stop blocks once while edited files are uncommitted", async () => {
    // A real repository: this is what the hook asks git about.
    const dir = await mkdtemp(join(tmpdir(), "catwalk-"));
    try {
      const real: Services = {
        ...svc, fs: nodeFs, git: realGit, catalogDir: join(import.meta.dir, "..", "catalog"), config: { projectDir: dir, cwd: dir },
      };
      const h = (event: string, input: Input) => handleHook(real, event, { ...S, ...input }) as Promise<Out>;
      const git = (...a: string[]) => realGit.run(dir, ["-c", "user.name=t", "-c", "user.email=t@t", ...a]);
      await git("init", "-q");
      await git("commit", "-q", "--allow-empty", "-m", "init");
      expect(await runCatwalk(real, ["commit", "always"], captureIO(), dir)).toBe(0);
      await h("UserPromptSubmit", { prompt: "edit it" });
      const file = join(dir, "a.txt");
      await writeFile(file, "x");
      await h("PostToolUse", { tool_name: "Write", tool_input: { file_path: file } });
      const out = await h("Stop", {});
      expect(out?.decision).toBe("block");
      expect(out?.reason).toContain("a.txt");
      expect(await h("Stop", { stop_hook_active: true })).toBeUndefined(); // once per turn
      await git("add", "a.txt");
      await git("commit", "-q", "-m", "a");
      await h("UserPromptSubmit", { prompt: "again" });
      await h("PostToolUse", { tool_name: "Write", tool_input: { file_path: file } });
      expect(await h("Stop", {})).toBeUndefined();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("prefix parser", () => {
  test("forms", () => {
    expect(parsePrefix("hello there")).toEqual({ kind: "prompt", op: "new", up: 0, text: "hello there" });
    expect(parsePrefix("@n4b tell me more")).toMatchObject({ op: "new", ref: "n4b", text: "tell me more" });
    expect(parsePrefix("@B more")).toMatchObject({ op: "new", ref: "B" });
    expect(parsePrefix("@n4= shorter")).toMatchObject({ op: "revise", ref: "n4" });
    expect(parsePrefix("= shorter please")).toMatchObject({ op: "revise", text: "shorter please" });
    expect(parsePrefix("^^ other idea")).toMatchObject({ up: 2, text: "other idea" });
    expect(parsePrefix(":stage n4 n7")).toMatchObject({ kind: "command", name: "stage", args: ["n4", "n7"] });
    expect(parsePrefix("@claude hi")).toMatchObject({ kind: "prompt", op: "new", text: "@claude hi" });
    expect(parsePrefix(":) nice")).toMatchObject({ kind: "prompt" });
    // Not built yet: these are ordinary prompts.
    expect(parsePrefix(":decide n4b ok")).toMatchObject({ kind: "prompt" });
    expect(parsePrefix(":close q3")).toMatchObject({ kind: "prompt" });
  });
});

describe("draft parser", () => {
  test("options; fences are ignored", () => {
    const p = parseDraft(`<!-- reed: reply for n1. x -->
Intro

## option: Postgres
Solid.

## option: SQLite
Small.

## Notes
\`\`\`
## option: not an option
\`\`\`
`);
    expect(p.options.map((o) => o.title)).toEqual(["Postgres", "SQLite"]);
    expect(p.body).toContain("## Notes");
    expect(p.body).not.toContain("Postgres");
    expect(p.body).not.toContain("reed:");
  });
});

describe("reed conversation", () => {
  beforeEach(async () => {
    await cli(["reed", "conversation"]);
    await handle("SessionStart", S);
  });

  test("a full branching session", async () => {
    // n1: a reply with options.
    const c1 = ctx(await prompt("Which database?"))!;
    expect(c1).toContain(draft());
    expect(c1).toContain("Write reply n1");
    await write(draft(), (await read(draft())) + "It depends.\n\n## option: Postgres\nBig.\n\n## option: SQLite\nSmall.\n");
    expect(await stop("n1: two options")).toBeUndefined();
    let g = await graph();
    expect(g.nodes.n1a!.kind).toBe("option");
    expect(g.nodes.n1b!.title).toBe("SQLite");
    expect(await view()).toContain("SQLite");

    // "tell me more about A": branch under option A.
    const c2 = ctx(await prompt("@A tell me more"))!;
    expect(c2).toContain("under n1a");
    await write(draft(), "Postgres is great.\n");
    expect(await stop()).toBeUndefined();
    g = await graph();
    expect(g.nodes.n2!.parent).toBe("n1a");

    // Dead end, no model turn: the focus goes back to the parent, the option.
    const dead = await prompt(":dead");
    expect(dead?.decision).toBe("block");
    g = await graph();
    expect(g.nodes.n2!.status).toBe("dead");
    expect(g.focus).toBe("n1a");

    // Back to B.
    await prompt("@n1b what about this");
    await write(draft(), "SQLite is fine.\n");
    await stop();
    g = await graph();
    expect(g.nodes.n3!.parent).toBe("n1b");

    // Revise in place: the draft starts from the current version.
    const c4 = ctx(await prompt("= add a table"))!;
    expect(c4).toContain("Revise n3");
    expect(await read(draft())).toContain("SQLite is fine.");
    await write(draft(), "SQLite is fine.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n");
    await stop();
    g = await graph();
    expect(ex(g, "n3").rev).toBe(1);
    expect(ex(g, "n3").history.length).toBe(1);
    expect(g.seq).toBe(3);
  });

  test("option letters stay stable across a revision", async () => {
    await prompt("options?");
    await write(draft(), "x\n## option: Alpha\na\n## option: Beta\nb\n");
    await stop();
    await prompt("= drop alpha, add gamma");
    await write(draft(), "x\n## option: Beta\nb\n## option: Gamma\nc\n");
    await stop();
    const g = await graph();
    expect(g.nodes.n1b!.title).toBe("Beta");
    expect(g.nodes.n1c!.title).toBe("Gamma"); // letters are never reused
    expect(g.nodes.n1a).toBeUndefined(); // alpha had no follow-ups, so it is gone
    await prompt("= add delta");
    await write(draft(), "x\n## option: Beta\nb\n## option: Gamma\nc\n## option: Delta\nd\n");
    await stop();
    expect((await graph()).nodes.n1d!.title).toBe("Delta");
  });

  test("a reply only in chat is sent back once, then kept", async () => {
    await prompt("hello");
    const first = await stop("Here is my long answer in chat");
    expect(first?.decision).toBe("block");
    expect(first?.reason).toContain(draft());
    expect(await stop("Here is my long answer in chat", true)).toBeUndefined();
    expect(ex(await graph(), "n1").body).toContain("long answer in chat");
  });

  test("a chat-only answer is kept even when the agent's second message only explains itself", async () => {
    await prompt("hello");
    expect((await stop("The answer is 42."))?.decision).toBe("block");
    expect(await stop("I left the draft alone, as you asked.", true)).toBeUndefined();
    const body = ex(await graph(), "n1").body;
    expect(body).toContain("The answer is 42.");
    expect(body).toContain("I left the draft alone");
  });

  test("a long chat reply next to a written draft is kept on the node", async () => {
    await prompt("hello");
    await write(draft(), "short\n");
    const long = "x".repeat(500);
    await stop(long);
    expect(ex(await graph(), "n1").chat).toBe(long);
  });

  test("an empty draft is reported once", async () => {
    await prompt("hello");
    await write(draft(), "<!-- reed: reply for n1. -->\n   \n");
    const out = await stop();
    expect(out?.decision).toBe("block");
    expect(out?.reason).toContain("empty");
  });

  test("writes inside .agent-modes other than the draft are denied", async () => {
    await prompt("hello");
    const deny = async (fp: string) =>
      (await handle("PreToolUse", { ...S, cwd: root, tool_name: "Write", tool_input: { file_path: fp } }))?.hookSpecificOutput?.permissionDecision;
    expect(await deny(join(root, ".agent-modes/reed/main/graph.json"))).toBe("deny");
    expect(await deny(join(root, ".agent-modes/state.json"))).toBe("deny");
    expect(await deny(draft())).toBeUndefined();
    expect(await deny(join(root, "src/x.ts"))).toBeUndefined();
    const bash = async (command: string) =>
      (await handle("PreToolUse", { ...S, tool_name: "Bash", tool_input: { command } }))?.hookSpecificOutput?.permissionDecision;
    expect(await bash("echo x > .agent-modes/state.json")).toBe("deny");
    expect(await bash("cat .agent-modes/reed/main/nodes/n1.md")).toBeUndefined();
  });

  test("an interrupted turn is settled on the next prompt", async () => {
    await prompt("first");
    // no draft written, no Stop (interrupted)
    await prompt("second");
    const g = await graph();
    expect(g.nodes.n1).toBeUndefined();
    expect(g.nodes.n2!.parent).toBeNull();
  });

  test("bare navigation moves focus without a model turn", async () => {
    await prompt("a");
    await write(draft(), "A\n");
    await stop();
    await prompt("b");
    await write(draft(), "B\n");
    await stop();
    const out = await prompt("^");
    expect(out?.decision).toBe("block");
    expect((await graph()).focus).toBe("n1");
    expect((await prompt("@n9"))?.reason).toContain("no node n9");
  });

  test("CLI navigation and separate conversations", async () => {
    await prompt("a");
    await write(draft(), "A\n");
    await stop();
    expect(await cli(["reed", ":new", "other"])).toBe(0);
    expect(ctx(await prompt("fresh"))).toContain(paths(root, "other").draft);
    expect(await cli(["reed", "hello", "there"])).toBe(2);
  });
});

describe("copilot host", () => {
  const C = { ...S, timestamp: "2026-12-07T00:00:00Z" };
  const cp = (event: string, extra: Record<string, unknown> = {}) => handle(event, { ...C, cwd: root, ...extra });

  test("output shapes: top-level additionalContext and permissionDecision", async () => {
    await cli(["commit", "never"]);
    expect((await cp("SessionStart"))?.additionalContext).toContain("commit = never");
    const deny = await cp("PreToolUse", { tool_name: "Bash", tool_input: { command: "git commit -m x" } });
    expect(deny).toEqual({ permissionDecision: "deny", permissionDecisionReason: expect.stringContaining("git commit") });
  });

  test("one hooks.json for both hosts: a payload with a timestamp is answered as Copilot", async () => {
    await cli(["commit", "never"]);
    const out = await handle("PreToolUse", { ...C, tool_name: "Bash", tool_input: { command: "git commit" } });
    expect(out?.permissionDecision).toBe("deny");
    expect(out?.hookSpecificOutput).toBeUndefined();
    const claude = await handle("PreToolUse", { ...S, tool_name: "Bash", tool_input: { command: "git commit" } });
    expect(claude?.hookSpecificOutput.permissionDecision).toBe("deny");
  });

  test("native tool names, path key, and tool_input as a JSON string", async () => {
    await cli(["commit", "never"]);
    const fp = join(root, ".agent-modes/state.json");
    expect((await cp("PreToolUse", { tool_name: "edit", tool_input: JSON.stringify({ path: fp, old_str: "a", new_str: "b" }) }))?.permissionDecision).toBe("deny");
    expect(await cp("PreToolUse", { tool_name: "create", tool_input: { path: join(root, "x.ts"), file_text: "" } })).toBeUndefined();
    expect((await cp("PreToolUse", { toolName: "bash", toolArgs: { command: "git push" } }))?.permissionDecision).toBe("deny");
  });

  test("a mode change reaches Copilot on its next tool call", async () => {
    await cli(["commit", "never"]);
    await cp("SessionStart");
    await cli(["commit", "always"]);
    await cp("UserPromptSubmit", { prompt: "go" }); // Copilot drops this output, so it must not count as delivered
    expect((await cp("PostToolUse", { tool_name: "Read", tool_input: {} }))?.additionalContext).toContain("commit = always");
    expect(await cp("PostToolUse", { tool_name: "Read", tool_input: {} })).toBeUndefined();
  });

  test("reed: the draft header carries the turn's context", async () => {
    await cli(["reed", "conversation"]);
    await cp("SessionStart");
    await cp("UserPromptSubmit", { prompt: "Which DB?" });
    await write(draft(), (await read(draft())) + "Pick one.\n## option: Postgres\nx\n## option: SQLite\ny\n");
    expect(await cp("Stop", { stop_hook_active: false })).toBeUndefined();
    await cp("UserPromptSubmit", { prompt: "@B more" });
    const header = await read(draft());
    expect(header).toContain("Write reply n2, under n1b");
    await write(draft(), header + "SQLite detail\n");
    await cp("Stop");
    const g = await graph();
    expect(g.nodes.n2!.parent).toBe("n1b");
    expect(g.nodes.n2!.body).toBe("SQLite detail");
    expect(ex(g, "n2").source).not.toContain("reed:");
  });

  test("reed: a chat-only reply is recovered from the transcript", async () => {
    await cli(["reed", "conversation"]);
    await cp("UserPromptSubmit", { prompt: "hello" });
    const t = join(root, "t.jsonl");
    await write(t, [
      { type: "user", message: { role: "user", content: "hello" } },
      { type: "assistant", message: { role: "assistant", content: [{ type: "text", text: "Answer only in chat." }] } },
      { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", name: "x" }] } },
    ].map((r) => JSON.stringify(r)).join("\n"));
    expect((await cp("Stop", { transcript_path: t }))?.decision).toBe("block");
    expect(await cp("Stop", { transcript_path: t, stop_hook_active: true })).toBeUndefined();
    expect((await graph()).nodes.n1!.body).toBe("Answer only in chat.");
  });
});

test("debug log records payloads when debug.jsonl exists", async () => {
  await cli(["commit", "never"]);
  await write(join(root, ".agent-modes/debug.jsonl"), "");
  await handle("PreToolUse", { ...S, tool_name: "Bash", tool_input: { command: "git push" } }, "copilot");
  const line = JSON.parse((await read(join(root, ".agent-modes/debug.jsonl"))).trim());
  expect(line).toMatchObject({ event: "PreToolUse", host: "copilot", out: { permissionDecision: "deny" } });
});

describe("/catwalk typed as a prompt", () => {
  const blocked = (out: Out) => (out?.decision === "block" ? (out.reason as string) : undefined);

  test("runs the command and blocks the prompt, even with no modes dir yet", async () => {
    const out = await prompt("/catwalk commit never");
    expect(blocked(out)).toBe("commit → never");
    expect(out?.hookSpecificOutput?.suppressOriginalPrompt).toBe(true);
    expect((await readState(svc.fs, root)).modes.commit).toBe("never");
  });

  test("errors come back as the message too", async () => {
    expect(blocked(await prompt("/catwalk nope"))).toContain('unknown axis "nope"');
  });

  test("bare /catwalk shows the status", async () => {
    expect(blocked(await prompt("/catwalk"))).toContain("no modes set");
  });

  test("a value alone resolves to its axis", async () => {
    expect(blocked(await prompt("/catwalk conversation"))).toContain("reed → conversation");
  });

  test("other prompts pass through", async () => {
    expect(await prompt("/catwalker")).toBeUndefined();
    expect(await prompt("please run /catwalk")).toBeUndefined();
  });

  test("Copilot is not blocked (it would ignore the block)", async () => {
    expect(await handle("UserPromptSubmit", { ...S, prompt: "/catwalk commit never" }, "copilot")).toBeUndefined();
  });
});

describe("reed: active branch, :end, :delete", () => {
  const reply = async (p: string, text: string) => {
    await prompt(p);
    await write(draft(), (await read(draft())) + text);
    expect(await stop("ok")).toBeUndefined();
  };
  beforeEach(async () => {
    await cli(["reed", "conversation"]);
    await handle("SessionStart", S);
  });

  test("the newest reply is the active end; revising back doesn't move it; :end returns", async () => {
    await reply("one", "A1\n");
    await reply("two", "A2\n");
    await reply("three", "A3\n");
    await reply("@n1= shorter", "A1 short\n");
    expect((await graph()).focus).toBe("n1");
    expect((await graph()).active).toBe("n3");
    expect(await view()).toContain("active branch ends at");
    await prompt(":end");
    expect((await graph()).focus).toBe("n3");
  });

  test(":delete removes the newest reply; ids are never reused", async () => {
    await reply("one", "A1\n");
    await reply("two", "A2\n");
    await prompt(":delete");
    const g = await graph();
    expect(g.nodes.n2).toBeUndefined();
    expect(g.focus).toBe("n1");
    await reply("again", "A3\n");
    expect((await graph()).nodes.n3!.parent).toBe("n1");
  });

  test(":delete refuses a reply with replies under it", async () => {
    await reply("one", "A1\n");
    await reply("two", "A2\n");
    await prompt(":delete n1");
    expect((await graph()).nodes.n1).toBeDefined();
  });

  test(":splice removes a mid-chain reply and moves its child up", async () => {
    await reply("one", "A1\n");
    await reply("two", "A2\n");
    await reply("three", "A3\n");
    await prompt(":splice n2");
    const g = await graph();
    expect(g.nodes.n2).toBeUndefined();
    expect(g.nodes.n3!.parent).toBe("n1");
    expect(g.focus).toBe("n3");
  });

  test(":splice refuses a branch point", async () => {
    await reply("one", "A1\n");
    await reply("two", "A2\n");
    await reply("@n1 other", "B\n");
    await prompt(":splice n1");
    expect((await graph()).nodes.n1).toBeDefined();
    expect((await graph()).nodes.n2!.parent).toBe("n1");
  });

  test(":splice refuses a reply built under one of its options", async () => {
    await reply("one", "A1\n## option: X\nx\n");
    await reply("@A go", "B\n");
    await prompt(":splice n1");
    expect((await graph()).nodes.n1).toBeDefined();
  });

  test(":active sets the active end", async () => {
    await reply("one", "A1\n");
    await reply("two", "A2\n");
    await reply("@n1 other", "B\n");
    expect((await graph()).active).toBe("n3");
    await prompt(":active n2");
    await prompt(":end");
    expect((await graph()).focus).toBe("n2");
  });
});

describe("reed: dead ends and the stage", () => {
  beforeEach(async () => {
    await cli(["reed", "conversation"]);
    await handle("SessionStart", S);
  });

  test(":dead turns the node into a one-line stub and hides every reply under it", async () => {
    for (const [p, t] of [["one", "A1"], ["two", "A2"], ["three", "A3"]] as const) {
      await prompt(p);
      await write(draft(), (await read(draft())) + t + "\n");
      await stop("ok");
    }
    await prompt(":dead n2");
    const v = await view();
    expect(v).toContain("✕ n2");
    expect(v).toContain("1 hidden");
    expect(v).not.toContain('id="n3"');
  });

  test(":stage puts 1-3 nodes on stage side by side; replies stay in the tree", async () => {
    for (const [p, t] of [["one", "A1"], ["two", "A2"], ["@n1 three", "A3"]] as const) {
      await prompt(p);
      await write(draft(), (await read(draft())) + t + "\n");
      await stop("ok");
    }
    await prompt(":stage n1 n3");
    expect((await graph()).staged).toEqual(["n1", "n3"]);
    const v = await view();
    const stage = v.indexOf("On stage");
    expect(stage).toBeGreaterThan(v.indexOf('id="n2"'));
    expect(v.indexOf('id="stage-n1"')).toBeGreaterThan(stage);
    expect(v.indexOf('id="stage-n3"')).toBeGreaterThan(v.indexOf('id="stage-n1"'));
    expect(v).toContain("grid-column:span 6");
    expect(v).toContain("on stage, below");
    expect((await prompt(":stage n1 n2 n3 n1"))?.reason ?? "").toBeTruthy();
    await prompt(":stage");
    expect((await graph()).staged).toBeUndefined();
    expect(await view()).not.toContain("On stage");
  });
});

describe("catwalk status view", () => {
  const blocked = (out: Out) => (out?.decision === "block" ? (out.reason as string) : undefined);
  test("shows emoji labels and the focus title", async () => {
    await cli(["reed", "conversation"]);
    await handle("SessionStart", S);
    await prompt("first question");
    await write(draft(), (await read(draft())) + "A1\n");
    await stop("ok");
    const out = blocked(await prompt("/catwalk"));
    expect(out).toContain("🧭 catwalk");
    expect(out).toContain("🌿 reed");
    expect(out).toContain("📍 at       n1  A1");
    expect(out).not.toContain("Draft (the only file");
  });
});
