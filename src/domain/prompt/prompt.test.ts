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
import { parsePrompt } from "./prompt.ts";

test("prefixes", () => {
  expect(parsePrompt("carry on")).toEqual({ kind: "prompt", op: "new", up: 0, text: "carry on" });
  expect(parsePrompt("= shorter")).toEqual({ kind: "prompt", op: "revise", up: 0, text: "shorter" });
  expect(parsePrompt("@n4 more")).toEqual({ kind: "prompt", op: "new", ref: "n4", up: 0, text: "more" });
  expect(parsePrompt("@N4.2= fix")).toEqual({ kind: "prompt", op: "revise", ref: "n4.2", up: 0, text: "fix" });
  expect(parsePrompt("^^ back")).toEqual({ kind: "prompt", op: "new", up: 2, text: "back" });
  expect(parsePrompt("@21 foo")).toEqual({ kind: "prompt", op: "new", ref: "n21", up: 0, text: "foo" });
  expect(parsePrompt("@4.2= fix")).toMatchObject({ op: "revise", ref: "n4.2" });
  expect(parsePrompt("@n3")).toEqual({ kind: "prompt", op: "new", ref: "n3", up: 0, text: "" });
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
