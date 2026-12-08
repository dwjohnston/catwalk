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

// The mode catalog: catalog/<axis>/<value>.md in the plugin.
//
// An axis is one independent setting (commit, reed, ...). Each axis has one
// value at a time, or none ("off"). A value's markdown body is the text
// injected into the agent's context.
//
//   catalog/commit/_axis.md     frontmatter: description
//   catalog/commit/always.md    frontmatter: summary; body: instructions
import { join } from "node:path";
import type { Fs } from "./services.ts";

export type ModeValue = { axis: string; value: string; summary: string; body: string };
export type Axis = { name: string; description: string; values: Record<string, ModeValue> };
export type Catalog = Record<string, Axis>;

/** Frontmatter and body. HTML comments at the start of the body (file headers) are dropped. */
export function parseFrontmatter(text: string): { meta: Record<string, string>; body: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  let body = text;
  if (m) {
    for (const line of (m[1] ?? "").split("\n")) {
      const kv = line.match(/^(\w[\w-]*):\s*(.*)$/);
      if (kv) meta[kv[1]!] = (kv[2] ?? "").replace(/^["']|["']$/g, "");
    }
    body = m[2] ?? "";
  }
  return { meta, body: body.replace(/^\s*(<!--[\s\S]*?-->\s*)+/, "").trim() };
}

export async function loadCatalog(fs: Fs, dir: string): Promise<Catalog> {
  const axes: Catalog = {};
  for (const name of await fs.list(dir)) {
    const axisDir = join(dir, name);
    const axisText = await fs.read(join(axisDir, "_axis.md"));
    if (axisText === undefined) continue;
    const axis: Axis = { name, description: parseFrontmatter(axisText).meta.description ?? "", values: {} };
    for (const f of await fs.list(axisDir)) {
      if (!f.endsWith(".md") || f.startsWith("_")) continue;
      const value = f.slice(0, -3);
      const { meta, body } = parseFrontmatter((await fs.read(join(axisDir, f))) ?? "");
      axis.values[value] = { axis: name, value, summary: meta.summary ?? "", body };
    }
    axes[name] = axis;
  }
  return axes;
}
