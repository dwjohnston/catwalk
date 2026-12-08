/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Model: Claude Opus 5.5
 * Session Id: session_01LCLeLiA8ZP25sKrTAnXJFN
 * Supervising engineer: dwjohnston
 *
 *
 * Humans: add your notes here
 *
 *
 */
import { expect, test } from "bun:test";
import { name } from "../src/cli.ts";

test("the CLI module loads", () => {
  expect(name).toBe("catwalk");
});
