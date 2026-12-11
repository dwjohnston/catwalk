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
import { formatAddress, parseAddress, parseTargets } from "./address.ts";

test("nodes, sections and sub-sections parse", () => {
  expect(parseAddress("n4")).toEqual({ node: "n4", path: [] });
  expect(parseAddress("N4.1.2")).toEqual({ node: "n4", path: [1, 2] });
  expect(parseAddress("n4.0")).toBeUndefined();
  expect(parseAddress("q3")).toBeUndefined();
  expect(formatAddress({ node: "n4", path: [2, 1] })).toBe("n4.2.1");
});

test("ranges and sets", () => {
  expect(parseTargets(["n1..n5"])).toEqual({ kind: "range", from: { node: "n1", path: [] }, to: { node: "n5", path: [] } });
  expect(parseTargets(["n4.1..n4.3"])).toMatchObject({ kind: "range" });
  expect(parseTargets(["n1", "n3", "n4.2", "n1"])).toEqual({
    kind: "set",
    items: [{ node: "n1", path: [] }, { node: "n3", path: [] }, { node: "n4", path: [2] }],
  });
});

test("ranges across nodes or levels are refused", () => {
  expect(parseTargets(["n1.2..n4"])).toBeString();
  expect(parseTargets(["n1.1..n2.1"])).toBeString();
  expect(parseTargets(["n1.1.1..n1.2"])).toBeString();
  expect(parseTargets(["n1.1.1..n1.2.1"])).toBeString();
  expect(parseTargets(["n1", "n2..n3"])).toBeString();
  expect(parseTargets([])).toBeString();
});
