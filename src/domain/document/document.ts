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

// A reply as a tree of sections. Each `##` heading starts a section, numbered in
// order inside its node (n4.1, n4.2); a `###` under it is a sub-section (n4.1.2),
// and so on to any depth. Text before the first `##` is the preamble.

export type Section = {
  heading: string;
  body: string;
  sections: Section[];
  folded?: boolean;
  /** Deleted by operation number `ghost`: drawn as a ghost until the next operation ends. */
  ghost?: number;
};

export type Doc = { preamble: string; sections: Section[] };

export const emptyDoc = (): Doc => ({ preamble: "", sections: [] });

/** Section depth 1 is `##`. */
const BASE = 2;

export function parseDoc(markdown: string): Doc {
  const doc = emptyDoc();
  const pre: string[] = [];
  // stack[d] is the open section at depth d+1
  const stack: { s: Section; lines: string[] }[] = [];
  let fence: string | null = null;
  const flushTo = (depth: number) => {
    while (stack.length > depth) {
      const top = stack.pop()!;
      top.s.body = top.lines.join("\n").trim();
    }
  };
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const f = /^\s*(```+|~~~+)/.exec(line);
    if (f) fence = fence === null ? f[1]!.slice(0, 3) : line.trim().startsWith(fence) ? null : fence;
    const h = fence === null && !f ? /^(#{2,6})\s+(.*?)\s*#*\s*$/.exec(line) : null;
    if (h) {
      // A heading may skip levels (#### under ##): it nests one level down.
      const depth = Math.min(h[1]!.length - BASE + 1, stack.length + 1);
      flushTo(depth - 1);
      const s: Section = { heading: h[2]!, body: "", sections: [] };
      (stack.length ? stack[stack.length - 1]!.s.sections : doc.sections).push(s);
      stack.push({ s, lines: [] });
      continue;
    }
    (stack.length ? stack[stack.length - 1]!.lines : pre).push(line);
  }
  flushTo(0);
  doc.preamble = pre.join("\n").trim();
  return doc;
}

/** Markdown for a list of sections, the first at `depth` (1 is `##`). Ghosts are left out. */
export function writeSections(sections: Section[], depth = 1): string {
  return sections
    .filter((s) => s.ghost === undefined)
    .map((s) => [`${"#".repeat(Math.min(6, depth + BASE - 1))} ${s.heading}`, s.body, writeSections(s.sections, depth + 1)].filter(Boolean).join("\n\n"))
    .join("\n\n");
}

export function writeDoc(doc: Doc): string {
  return [doc.preamble, writeSections(doc.sections)].filter(Boolean).join("\n\n");
}

/** The section at a 1-based path, with its parent list and index. */
export function locate(doc: Doc, path: number[]): { list: Section[]; index: number; section: Section } | undefined {
  let list = doc.sections;
  for (let i = 0; i < path.length; i++) {
    const index = path[i]! - 1;
    const section = list[index];
    if (!section) return undefined;
    if (i === path.length - 1) return { list, index, section };
    list = section.sections;
  }
  return undefined;
}

/** Every section with its path, depth first. */
export function walk(doc: Doc): { path: number[]; section: Section }[] {
  const out: { path: number[]; section: Section }[] = [];
  const go = (list: Section[], base: number[]) =>
    list.forEach((s, i) => {
      out.push({ path: [...base, i + 1], section: s });
      go(s.sections, [...base, i + 1]);
    });
  go(doc.sections, []);
  return out;
}

/** Carry fold flags over to a re-parsed doc, by position. */
export function carryFolds(from: Doc, to: Doc): void {
  for (const { path, section } of walk(from)) {
    if (!section.folded) continue;
    const hit = locate(to, path);
    if (hit) hit.section.folded = true;
  }
}

/** Remove ghosts made by operations before `op`. */
export function dropGhosts(doc: Doc, op: number): void {
  const go = (list: Section[]): Section[] => list.filter((s) => s.ghost === undefined || s.ghost >= op).map((s) => ((s.sections = go(s.sections)), s));
  doc.sections = go(doc.sections);
}

/** First line of text, without markdown decoration. */
export function oneLine(text: string, max = 80): string {
  const line =
    text
      .split("\n")
      .map((l) => l.replace(/^#+\s*|^[-*>]\s+|^\d+\.\s+|[*_`]/g, "").trim())
      .find((l) => l && !l.startsWith("<!--") && !l.startsWith("|") && !/^(```|~~~)/.test(l)) ?? "";
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}
