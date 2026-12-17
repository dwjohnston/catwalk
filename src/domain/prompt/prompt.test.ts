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

import { expect, test } from "bun:test";
import { parsePrompt, typedPrompt } from "./prompt.ts";

test("prefixes", () => {
  expect(parsePrompt("carry on")).toEqual({ kind: "prompt", op: "new", text: "carry on" });
  expect(parsePrompt("= shorter")).toEqual({ kind: "prompt", op: "revise", text: "shorter" });
  expect(parsePrompt("@n4 more")).toEqual({ kind: "prompt", op: "new", ref: "n4", text: "more" });
  expect(parsePrompt("@N4.2= fix")).toEqual({ kind: "prompt", op: "revise", ref: "n4.2", text: "fix" });
  expect(parsePrompt("@n3")).toEqual({ kind: "prompt", op: "new", ref: "n3", text: "" });
});

test("commands", () => {
  expect(parsePrompt(":dead n1 n3")).toEqual({ kind: "command", name: "dead", args: ["n1", "n3"] });
  expect(parsePrompt(":delete --force n2..n4")).toEqual({ kind: "command", name: "delete", args: ["--force", "n2..n4"] });
  expect(parsePrompt(":stage")).toEqual({ kind: "command", name: "stage", args: [] });
});

test("text that only looks like a prefix is a prompt", () => {
  expect(parsePrompt(":smile")).toMatchObject({ kind: "prompt", text: ":smile" });
  expect(parsePrompt("@alice what now")).toMatchObject({ kind: "prompt", text: "@alice what now" });
  expect(parsePrompt("=x")).toMatchObject({ kind: "prompt", op: "new", text: "=x" });
});

// As Copilot CLI 1.0.128 hands it to the prompt hook when `/write-for-the-human`
// is typed after the start of the prompt.
const skillFirst = (typed: string) =>
  `The user explicitly invoked the "/write-for-the-human" skill. Follow its instructions now.\n\n<skill-context name="write-for-the-human">\nBase directory for this skill: /home/u/.copilot/skills/write-for-the-human\n\n# write for the human\nWrite plainly.\n\n</skill-context>\n\n${typed}`;

test("a skill's text that Copilot puts in front of the prompt doesn't hide the prefix", () => {
  expect(parsePrompt(skillFirst("= /write-for-the-human revise this"))).toEqual({ kind: "prompt", op: "revise", text: "/write-for-the-human revise this" });
  expect(parsePrompt(skillFirst("@n4= /write-for-the-human shorter"))).toEqual({ kind: "prompt", op: "revise", ref: "n4", text: "/write-for-the-human shorter" });
  expect(parsePrompt(skillFirst("tidy this with /write-for-the-human"))).toEqual({ kind: "prompt", op: "new", text: "tidy this with /write-for-the-human" });
});

test("only a skill's text at the very start is taken off", () => {
  expect(typedPrompt(`look:\n${skillFirst("= x")}`)).toBe(`look:\n${skillFirst("= x")}`);
  // a skill typed first: what follows it is inside the block, so nothing is taken off
  const argsForm = `The user explicitly invoked the "/write-for-the-human" skill. Follow its instructions now.\n\n<skill-context name="write-for-the-human">\nWrite plainly.\n\n\nARGUMENTS: = revise this\n</skill-context>`;
  expect(typedPrompt(argsForm)).toBe(argsForm);
});
