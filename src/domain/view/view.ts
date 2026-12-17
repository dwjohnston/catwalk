/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The conversation as a markdown document (conversation.md): the prompt
// prefixes and commands, folded away at the top, then the graph drawn as one
// HTML block. Every card holds its whole reply: nothing is repeated below the
// graph. Open it in any markdown preview (VS Code: Open Preview).
import { formatAddress } from "../address/address.ts";
import { type Section, walk, writeDoc } from "../document/document.ts";
import { type Graph, type Node, root, title } from "../graph/graph.ts";
import { type LayoutState, type SecSpec, esc, renderLayout } from "../layout/layout.ts";
import { graphColours } from "../layout/palette.ts";

const num = (id: string) => Number(id.slice(1));

/**
 * Markdown to HTML on one line, so it can sit inside the graph's HTML block. A ```mermaid block
 * becomes `<pre class="mermaid">`: VS Code's preview (built in since 1.121, or the Markdown Preview
 * Mermaid Support extension before it) draws every `.mermaid` element, even inside raw HTML.
 */
export function inlineHtml(markdown: string): string {
  const html = Bun.markdown.html(markdown).replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, '<pre class="mermaid">$1</pre>');
  return html
    .split(/(<pre[\s\S]*?<\/pre>)/)
    .map((part, i) => (i % 2 ? part.replace(/\n/g, "&#10;") : part.replace(/\s*\n\s*/g, " ")))
    .join("")
    .trim();
}

/** A reply's sections, by their place in it. What a delete removed is left out: it is gone. */
function secSpecs(list: Section[]): SecSpec[] {
  return list.flatMap((s, i) => {
    if (s.ghost !== undefined) return [];
    const kids = secSpecs(s.sections);
    return [kids.length ? { id: String(i + 1), s: kids } : { id: String(i + 1) }];
  });
}

/** Titles longer than this are cut, and the whole prompt goes in a "Full prompt" fold in the card. */
const TITLE_MAX = 120;

/**
 * A prompt's title: its first line, cut to TITLE_MAX. A slash command a host expanded (a skill's
 * whole text, wrapped in `<command-name>` and `<command-args>`) is titled as it was typed.
 */
export function promptTitle(prompt: string): string {
  const p = prompt.trim();
  const cmd = /<command-name>\s*([^<]*?)\s*<\/command-name>/.exec(p)?.[1];
  const args = /<command-args>([\s\S]*?)<\/command-args>/.exec(p)?.[1]?.trim();
  const line = cmd ? [cmd.startsWith("/") ? cmd : `/${cmd}`, args].filter(Boolean).join(" ") : p.split("\n")[0]!.trim();
  const flat = line.replace(/\s+/g, " ");
  return flat.length > TITLE_MAX ? `${flat.slice(0, TITLE_MAX - 1)}…` : flat;
}

/** A card's title is the prompt it answers; its reply is the body. */
function nodeTitle(n: Node): string {
  const prompt = n.prompt.trim();
  const t = esc(prompt ? promptTitle(prompt) : title(n));
  return n.rev ? `${t} <span style="font-family:inherit;font-size:11px;color:${graphColours.muted}">· rev ${n.rev}</span>` : t;
}

/** The whole prompt, folded, when the title doesn't show all of it. */
function fullPrompt(n: Node): string {
  const prompt = n.prompt.trim();
  if (!prompt || prompt === promptTitle(prompt)) return "";
  return `<details><summary>Full prompt</summary><pre>${esc(prompt).replace(/\n/g, "&#10;")}</pre></details>`;
}

/** What the user set the node for with :instruct, at the top of its card. */
function instructionNote(n: Node): string {
  if (!n.instruction) return "";
  return `<p style="font-size:11px;color:${graphColours.muted};border-left:2px solid ${graphColours.line};padding-left:6px"><b>:instruct</b> ${esc(n.instruction)}</p>`;
}

/** On the focus's card: what bare :stay and :instruct set up for the next new reply. */
function nextNote(g: Graph, n: Node): string {
  if (!g.next || !g.focus || g.focus.split(".")[0] !== n.id) return "";
  const what = [g.next.stay ? "stayed on" : "", g.next.instruction ? `:instruct ${esc(g.next.instruction)}` : ""].filter(Boolean).join(" · ");
  return `<p style="font-size:11px;color:${graphColours.muted};border-left:2px dashed ${graphColours.line};padding-left:6px"><b>next reply</b> ${what}</p>`;
}

function nodeText(g: Graph, n: Node): string {
  if (g.pending?.target === n.id && g.pending.op === "new") return `${instructionNote(n)}${fullPrompt(n)}<p><i>writing…</i></p>`;
  const chat = n.chat ? `<details><summary>Also said in the chat</summary>${inlineHtml(n.chat)}</details>` : "";
  return instructionNote(n) + fullPrompt(n) + inlineHtml(n.doc.preamble) + chat + nextNote(g, n);
}

export function layoutState(g: Graph): LayoutState | undefined {
  const r = root(g);
  if (!r) return undefined;
  const s: LayoutState = {
    root: r.id, par: {}, order: [], ghost: new Set(), secs: {}, st: {}, stg: [...g.staged],
    stay: g.stay, focus: g.focus, prev: g.prev, title: {}, text: {}, size: {},
  };
  for (const n of Object.values(g.nodes)) {
    if (n.parent) s.par[n.id] = n.parent;
    if (n.dead) s.st[n.id] = "d";
    else if (n.folded) s.st[n.id] = "c";
    s.title[n.id] = nodeTitle(n);
    s.text[n.id] = nodeText(g, n);
    s.size[n.id] = writeDoc(n.doc).length;
    const specs = secSpecs(n.doc.sections);
    if (specs.length) s.secs[n.id] = specs;
    for (const w of walk(n.doc)) {
      if (w.section.ghost !== undefined) continue;
      const id = formatAddress({ node: n.id, path: w.path });
      if (w.section.folded) s.st[id] = "c";
      s.title[id] = esc(w.section.heading);
      s.text[id] = inlineHtml(w.section.body);
    }
  }
  s.order = Object.keys(g.nodes).sort((a, b) => num(a) - num(b));
  return s;
}

/** Every prefix and command, as a table. docs/reference/ explains each in full. */
export const HELP = [
  "| Type | Does |",
  "| --- | --- |",
  "| _(no prefix)_ | Reply under the focus. |",
  "| `= …` | Revise the focus in place. |",
  "| `@n4 …` | Reply under `n4`. |",
  "| `@n4= …` | Revise `n4` in place. |",
  "| `@n4.2= …` | Revise section `n4.2` in place. |",
  "| `@n4` | Move the focus to `n4`, with no reply. |",
  "| `:dead <set>` | Mark nodes as dead ends. |",
  "| `:alive <set>` | Bring dead nodes back. |",
  "| `:delete <range\\|set>` | Delete nodes with no replies below them, or sections. |",
  "| `:delete --force <range\\|set>` | Delete nodes and every node below them. |",
  "| `:splice <range\\|set>` | Remove nodes and join their replies to their parents. |",
  "| `:squash <range>` | Squash a chain of nodes into one. |",
  "| `:extract <sections> @<node>` | Move sections of one node into a new node under `<node>`. |",
  "| `:fold <range\\|set>` | Fold nodes or sections away. They stay alive. |",
  "| `:unfold <range\\|set>` | Unfold them. |",
  "| `:stage [up to 3 nodes]` | Put nodes on stage, below the graph. With none, clear the stage. |",
  "| `:stay [node\\|section]` | Revise it with every prompt, until `:unstay`. Bare `:stay` stays on the next new reply; `=:stay` on the focus. |",
  "| `:unstay` | End the stay, or cancel a bare `:stay`. |",
  "| `:instruct [node] [text]` | Say what a node is for (a todo list, a diagram, Q&A). The agent follows it whenever it writes or revises that node. Without text it shows the instruction. Bare: the next new reply (or the stayed node); `=:instruct`: the focus. |",
  "| `:uninstruct [node]` | Clear a node's instruction. Bare: the next new reply's; `=:uninstruct`: the focus's. |",
  "| `:end` | End the active branch. |",
  "| `:active <node>` | Make the branch through `<node>` the active one. |",
  "| `:map` | Print the graph as text. |",
  "| `:snapshot [name] [location]` | Copy the whole conversation, as it is now, into `<location>/<name>/`, for debugging. Never overwrites. |",
  "| `:preserve [name] [location]` | Keep the conversation in `<location>/<name>/`. Saving again updates the same copy. |",
  "",
  "Addresses: a node `n4`, a section `n4.2`, a range `n1..n5`, a set `n1 n3`. Commands run with no model turn.",
].join("\n");

const helpBlock = `<details><summary>Prompt prefixes and commands</summary>\n\n${HELP}\n\n</details>`;

export function document(g: Graph): string {
  const s = layoutState(g);
  const out = [`<!-- catwalk conversation "${g.name}". Written by catwalk: edits are overwritten. -->`, `# ${g.name}`, helpBlock];
  out.push(s ? renderLayout(s) : "No replies yet. Type a prompt to start.");
  return `${out.join("\n\n")}\n`;
}
