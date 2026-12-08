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
import { parseDoc } from "../document/document.ts";
import { parsePrompt } from "../prompt/prompt.ts";
import { type Graph, dead, newGraph, newNode, stay } from "./graph.ts";
import { route } from "./route.ts";

const AT = "2026-12-08T00:00:00.000Z";
const P = (text: string) => parsePrompt(text) as Extract<ReturnType<typeof parsePrompt>, { kind: "prompt" }>;

/** n1 ─ n2 ─ n3, with n2 having sections; focus on n3. */
function chain(): Graph {
  const g = newGraph("t");
  newNode(g, null, "p1", AT);
  newNode(g, "n1", "p2", AT).doc = parseDoc("## A\n\na\n\n## B\n\nb");
  newNode(g, "n2", "p3", AT);
  return g;
}

test("the first prompt starts the conversation", () => {
  expect(route(newGraph("t"), P("hello"))).toEqual({ kind: "new", parent: null, text: "hello" });
});

test("no prefix replies under the focus; ^ under its parent; @n replies under n", () => {
  const g = chain();
  expect(route(g, P("go on"))).toMatchObject({ kind: "new", parent: "n3" });
  expect(route(g, P("^ back"))).toMatchObject({ kind: "new", parent: "n2" });
  expect(route(g, P("^^ back"))).toMatchObject({ kind: "new", parent: "n1" });
  expect(route(g, P("^^^ back"))).toMatchObject({ kind: "refused" });
  expect(route(g, P("@n1 more"))).toMatchObject({ kind: "new", parent: "n1" });
});

test("revisions take the focus, a node or a section", () => {
  const g = chain();
  expect(route(g, P("= shorter"))).toEqual({ kind: "revise", target: "n3", text: "shorter" });
  expect(route(g, P("@n2.2= shorter"))).toEqual({ kind: "revise", target: "n2.2", text: "shorter" });
  expect(route(g, P("@n2.2 more"))).toMatchObject({ kind: "refused" });
});

test("with a section in focus, replies and ^ count from its node", () => {
  const g = chain();
  route(g, P("@n2.1"));
  expect(g.focus).toBe("n2.1");
  expect(route(g, P("more"))).toMatchObject({ kind: "new", parent: "n2" });
  expect(route(g, P("^ back"))).toMatchObject({ kind: "new", parent: "n1" });
  expect(route(g, P("= fix"))).toMatchObject({ kind: "revise", target: "n2.1" });
});

test("with no focus, only an addressed prompt goes through", () => {
  const g = chain();
  dead(g, ["n3"], false);
  expect(g.focus).toBeNull();
  expect(route(g, P("go on"))).toMatchObject({ kind: "refused" });
  expect(route(g, P("@n3 go on"))).toMatchObject({ kind: "refused" }); // dead
  expect(route(g, P("@n2 go on"))).toMatchObject({ kind: "new", parent: "n2" });
});

test("while stayed, every prompt revises the stayed target", () => {
  const g = chain();
  stay(g, ["n2.1"]);
  expect(route(g, P("tighter"))).toEqual({ kind: "revise", target: "n2.1", text: "tighter" });
  expect(route(g, P("@n1 other"))).toMatchObject({ kind: "refused" });
  expect(route(g, P("@n1"))).toMatchObject({ kind: "moved" });
  expect(g.stay).toBeNull();
});
