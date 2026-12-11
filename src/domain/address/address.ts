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

// Addresses: a node is `n4`; a section is `n4.1`, a sub-section `n4.1.2`.
// Commands that take more than one address take a range (`n1..n5`, `n4.1..n4.3`)
// or a set (`n1 n3 n5`, which may mix nodes and sections).

export type Address = { node: string; path: number[] };

export type Targets =
  | { kind: "range"; from: Address; to: Address }
  | { kind: "set"; items: Address[] };

const ADDRESS = /^[nN](\d+)((?:\.\d+)*)$/;

/** `n4.1.2` → { node: "n4", path: [1, 2] }, or undefined when it isn't an address. */
export function parseAddress(text: string): Address | undefined {
  const m = ADDRESS.exec(text.trim());
  if (!m) return undefined;
  const path = (m[2] ?? "").split(".").filter(Boolean).map(Number);
  if (path.some((n) => n < 1)) return undefined;
  return { node: `n${Number(m[1])}`, path };
}

export function formatAddress(a: Address): string {
  return [a.node, ...a.path].join(".");
}

export const isSection = (a: Address) => a.path.length > 0;

/** Parse a range or a set. Returns an error message for anything else. */
export function parseTargets(args: string[]): Targets | string {
  if (!args.length) return "give a node or section, e.g. n4 or n4.2";
  if (args.length === 1 && args[0]!.includes("..")) {
    const [a, b, ...more] = args[0]!.split("..");
    const from = parseAddress(a ?? ""), to = parseAddress(b ?? "");
    if (more.length || !from || !to) return `"${args[0]}" isn't a range: write n1..n5 or n4.1..n4.3`;
    if (isSection(from) !== isSection(to)) return `"${args[0]}": a range can't mix nodes and sections`;
    if (isSection(from)) {
      if (from.node !== to.node) return `"${args[0]}": a range of sections must stay inside one node`;
      if (from.path.length !== to.path.length || from.path.slice(0, -1).join(".") !== to.path.slice(0, -1).join("."))
        return `"${args[0]}": a range of sections must stay at one level, under one parent`;
    }
    return { kind: "range", from, to };
  }
  const items: Address[] = [];
  for (const arg of args) {
    if (arg.includes("..")) return "a range can't be part of a set: give either one range or a set of addresses";
    const a = parseAddress(arg);
    if (!a) return `"${arg}" isn't an address: nodes are n4, sections n4.2`;
    if (!items.some((x) => formatAddress(x) === formatAddress(a))) items.push(a);
  }
  return { kind: "set", items };
}
