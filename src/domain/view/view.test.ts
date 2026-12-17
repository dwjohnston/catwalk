/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import { expect, test } from "bun:test";
import { applyReply, newGraph, newNode } from "../graph/graph.ts";
import { document, promptTitle } from "./view.ts";

const SKILL = `<command-message>greet is running…</command-message>
<command-name>/greet</command-name>
<command-args>Dave</command-args>

# Greeting skill

When invoked, say hello to the user in a friendly way.`;

test("a slash command a host expanded is titled as it was typed", () => {
  expect(promptTitle(SKILL)).toBe("/greet Dave");
  expect(promptTitle("<command-name>greet</command-name>\n\nbody")).toBe("/greet");
});

test("a long or many-line prompt is titled by its first line, cut short", () => {
  expect(promptTitle("Compare the caches\n\nHere is a lot more context.")).toBe("Compare the caches");
  const long = "word ".repeat(60);
  expect(promptTitle(long).length).toBe(120);
  expect(promptTitle(long).endsWith("…")).toBe(true);
  expect(promptTitle("short")).toBe("short");
});

test("the whole prompt stays in the card, folded, when the title cuts it", () => {
  const g = newGraph("t");
  const n = newNode(g, null, SKILL, "2026-01-01T00:00:00Z");
  g.pending = { op: "new", target: n.id, prompt: SKILL, draftHash: "" };
  applyReply(g, "Hello, Dave!", "2026-01-01T00:00:00Z");
  const v = document(g);
  expect(v).toContain(">/greet Dave</div>");
  expect(v).toContain("<details><summary>Full prompt</summary><pre>");
  expect(v).toContain("When invoked, say hello");
  // a short prompt has no fold
  const h = newGraph("t");
  const m = newNode(h, null, "hi", "2026-01-01T00:00:00Z");
  h.pending = { op: "new", target: m.id, prompt: "hi", draftHash: "" };
  applyReply(h, "Hello.", "2026-01-01T00:00:00Z");
  expect(document(h)).not.toContain("Full prompt");
});

test("a mermaid block becomes a .mermaid element, which the preview draws", () => {
  const html = document_of("Every request takes one of three paths.\n\n```mermaid\nflowchart TD\n  R[Request] --> K{API key?}\n```\n\nDone.");
  expect(html).toContain('<pre class="mermaid">flowchart TD&#10;  R[Request] --&gt; K{API key?}&#10;</pre>');
  expect(html).not.toContain("language-mermaid");
});

function document_of(reply: string): string {
  const g = newGraph("t");
  const n = newNode(g, null, "q", "2026-01-01T00:00:00Z");
  g.pending = { op: "new", target: n.id, prompt: "q", draftHash: "" };
  applyReply(g, reply, "2026-01-01T00:00:00Z");
  return document(g);
}

test("a node's :instruct instruction shows at the top of its card, escaped", () => {
  const g = newGraph("t");
  const n = newNode(g, null, "q", "2026-01-01T00:00:00Z");
  g.pending = { op: "new", target: n.id, prompt: "q", draftHash: "" };
  applyReply(g, "- [ ] Foo the biz", "2026-01-01T00:00:00Z");
  expect(document(g)).not.toContain("<b>:instruct</b>");
  g.nodes[n.id]!.instruction = "a todo list <one box each>";
  expect(document(g)).toContain("<b>:instruct</b> a todo list &lt;one box each&gt;</p>");
});
