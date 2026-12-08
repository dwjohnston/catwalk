/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The conversation as a markdown document (conversation.md): the graph drawn as
// one HTML block, then every reply on the branch to the focus in full, as
// markdown. Open it in any markdown preview (VS Code: Open Preview).
import { formatAddress } from "../address/address.ts";
import { type Section, oneLine, walk, writeSections } from "../document/document.ts";
import { type Graph, type Node, children, lineage, nodeOf, root, title } from "../graph/graph.ts";
import { type LayoutState, type SecSpec, esc, renderLayout } from "../layout/layout.ts";
import { graphColours } from "../layout/palette.ts";

const num = (id: string) => Number(id.slice(1));

/** Markdown to HTML on one line, so it can sit inside the graph's HTML block. */
export function inlineHtml(markdown: string): string {
  const html = Bun.markdown.html(markdown);
  return html
    .split(/(<pre[\s\S]*?<\/pre>)/)
    .map((part, i) => (i % 2 ? part.replace(/\n/g, "&#10;") : part.replace(/\s*\n\s*/g, " ")))
    .join("")
    .trim();
}

function secSpecs(list: Section[]): SecSpec[] {
  return list.map((s, i) => (s.sections.length ? { id: String(i + 1), s: secSpecs(s.sections) } : { id: String(i + 1) }));
}

function cardText(g: Graph, n: Node): string {
  const writing = g.pending?.target === n.id && g.pending.op === "new";
  const prompt = `<div style="color:${graphColours.muted}">› ${esc(oneLine(n.prompt, 90))}</div>`;
  const reply = writing ? "<i>writing…</i>" : esc(oneLine(n.doc.preamble, 140));
  return prompt + (reply ? `<div>${reply}</div>` : "");
}

export function layoutState(g: Graph): LayoutState | undefined {
  const r = root(g);
  if (!r) return undefined;
  const s: LayoutState = {
    root: r.id, par: {}, order: [], ghost: new Set(), secs: {}, st: {}, stg: [...g.staged],
    stay: g.stay, focus: g.focus, prev: g.prev, text: {}, full: {},
  };
  for (const x of g.ghosts) {
    if (!x.parent || !g.nodes[x.parent]) continue;
    s.ghost.add(x.id);
    s.par[x.id] = x.parent;
  }
  for (const n of Object.values(g.nodes)) {
    if (n.parent) s.par[n.id] = n.parent;
    if (n.dead) s.st[n.id] = "d";
    else if (n.folded) s.st[n.id] = "c";
    s.text[n.id] = cardText(g, n);
    if (n.doc.sections.length) s.secs[n.id] = secSpecs(n.doc.sections);
    for (const w of walk(n.doc)) {
      const id = formatAddress({ node: n.id, path: w.path });
      if (w.section.ghost !== undefined) s.st[id] = "x";
      else if (w.section.folded) s.st[id] = "c";
      const line = oneLine(w.section.body, 100);
      s.text[id] = `${esc(w.section.heading)}${line ? `<div style="font-weight:400;color:${graphColours.muted}">${esc(line)}</div>` : ""}`;
    }
  }
  s.order = [...Object.keys(g.nodes), ...s.ghost].sort((a, b) => num(a) - num(b));
  // headings inside a card start at ####, so they stay smaller than the page's own
  for (const id of g.staged) if (g.nodes[id]) s.full[id] = inlineHtml([g.nodes[id].doc.preamble, writeSections(g.nodes[id].doc.sections, 3)].filter(Boolean).join("\n\n"));
  return s;
}

/** A reply's sections with their ids in the headings, starting at `####`. */
function sectionsMd(nodeId: string, list: Section[], base: number[] = [], depth = 4): string {
  return list
    .map((s, i) => ({ s, path: [...base, i + 1] }))
    .filter(({ s }) => s.ghost === undefined)
    .map(({ s, path }) => {
      const id = formatAddress({ node: nodeId, path });
      if (s.folded) return `${"#".repeat(Math.min(6, depth))} ${id} · ${s.heading} <a id="${id}"></a>\n\n_folded_`;
      return [`${"#".repeat(Math.min(6, depth))} ${id} · ${s.heading} <a id="${id}"></a>`, s.body, sectionsMd(nodeId, s.sections, path, depth + 1)].filter(Boolean).join("\n\n");
    })
    .join("\n\n");
}

function replyMd(g: Graph, n: Node): string {
  const quote = n.prompt.split("\n").map((l) => `> ${l}`).join("\n");
  const marks = [n.rev ? `rev ${n.rev}` : "", n.dead ? "dead" : "", g.staged.includes(n.id) ? "on stage" : ""].filter(Boolean).join(" · ");
  const writing = g.pending?.target === n.id && g.pending.op === "new";
  const body = writing ? "_Writing…_" : [n.doc.preamble, sectionsMd(n.id, n.doc.sections)].filter(Boolean).join("\n\n");
  const chat = n.chat ? `\n\n<details><summary>Also said in the chat</summary>\n\n${n.chat}\n\n</details>` : "";
  return `### ${n.id} · ${oneLine(title(n), 70)} <a id="${n.id}"></a>\n\n${marks ? `_${marks}_\n\n` : ""}${quote}\n\n${body || "_(empty)_"}${chat}`;
}

const HELP = [
  "| Type | Reply goes |",
  "| --- | --- |",
  "| _(no prefix)_ | under the focus |",
  "| `= …` | in place of the focus, as a revision |",
  "| `@n4 …` | under n4 |",
  "| `@n4= …`, `@n4.2= …` | in place of n4, or of section n4.2 |",
  "| `^ …`, `^^ …` | under the focus's parent, grandparent |",
  "",
  "Commands, with no model turn: `:dead` `:alive` `:delete [--force]` `:splice` `:squash` `:extract … @n2` `:fold` `:unfold` `:stage` `:stay` `:unstay` `:end` `:active` `:map`. Addresses: `n4`, `n4.2`, ranges `n1..n5`, sets `n1 n3`.",
].join("\n");

export function document(g: Graph): string {
  const s = layoutState(g);
  const out = [`<!-- catwalk conversation "${g.name}". Written by catwalk: edits are overwritten. -->`, `# ${g.name}`];
  if (!s) {
    out.push("No replies yet. Type a prompt to start.", "## Prefixes", HELP);
    return `${out.join("\n\n")}\n`;
  }
  out.push(renderLayout(s));
  const branch = lineage(g, g.focus ? nodeOf(g.focus) : null).reverse();
  if (branch.length) {
    out.push("## The branch to the focus");
    for (const id of branch) out.push(replyMd(g, g.nodes[id]!));
    const below = children(g, branch[branch.length - 1]!).filter((c) => !c.dead);
    if (below.length) out.push(`_Below the focus: ${below.map((c) => `[${c.id}](#${c.id})`).join(", ")}._`);
  } else {
    out.push(`## No focus\n\nThe focus was lost${g.prev ? ` (it was on ${g.prev})` : ""}. Move it with \`@n4\` before the next prompt.`);
  }
  const staged = g.staged.filter((id) => g.nodes[id] && !branch.includes(id));
  if (staged.length) {
    out.push("## On stage");
    for (const id of staged) out.push(replyMd(g, g.nodes[id]!));
  }
  out.push("## Prefixes", HELP);
  return `${out.join("\n\n")}\n`;
}
