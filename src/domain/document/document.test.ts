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
import { locate, parseDoc, walk, writeDoc } from "./document.ts";

const MD = `Intro line.

## One

Body one.

### One A

Deep.

## Two

\`\`\`md
## not a heading
\`\`\`
`;

test("## headings become sections and ### sub-sections", () => {
  const d = parseDoc(MD);
  expect(d.preamble).toBe("Intro line.");
  expect(d.sections.map((s) => s.heading)).toEqual(["One", "Two"]);
  expect(d.sections[0]!.sections[0]!.heading).toBe("One A");
  expect(d.sections[1]!.body).toContain("## not a heading");
  expect(walk(d).map((w) => w.path.join("."))).toEqual(["1", "1.1", "2"]);
  expect(locate(d, [1, 1])!.section.body).toBe("Deep.");
});

test("writing a doc and parsing it again gives the same tree", () => {
  const d = parseDoc(MD);
  expect(parseDoc(writeDoc(d))).toEqual(d);
});

test("a heading that skips levels nests one level down", () => {
  const d = parseDoc("## A\n\n#### deep\n\nx");
  expect(d.sections[0]!.sections[0]!.heading).toBe("deep");
});
