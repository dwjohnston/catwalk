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

// The view of a reed conversation: conversation.md, for any markdown preview
// (no script runs there), and index.html, the same page for a browser, where
// the prefix buttons copy on click.
//
//   1. the graph: static HTML on 12-column grids (layout.ts)
//   2. the branch from the root to the focus, every reply in full, as markdown
//   3. the prompt prefixes
import { ancestry, activeTip, children, type Exchange, type Graph, type GraphNode } from "../reed/graph.ts";
import { esc, renderGraph } from "./layout.ts";
import type { ViewModel, ViewNode, ViewSection } from "./model.ts";

/** Markdown to HTML on one line, so it can sit inside an HTML block in markdown. */
export function mdToHtml(md: string): string {
  return Bun.markdown.html(md, { tagFilter: true }).trim().replace(/\n/g, "&#10;");
}

/** Lines outside code fences, with whether each is in a fence. */
function unfenced(text: string): { line: string; fence: boolean }[] {
  let fence = false;
  return text.split("\n").map((line) => {
    const opening = /^\s*(```|~~~)/.test(line);
    if (opening) fence = !fence;
    return { line, fence: fence || opening };
  });
}

/** `##` and `###` headings become sections n1.1 and n1.1.1. */
export function sectionsOf(id: string, body: string): ViewSection[] {
  const top: ViewSection[] = [];
  let cur2: ViewSection | undefined, cur3: ViewSection | undefined;
  for (const { line, fence } of unfenced(body)) {
    const h = fence ? null : line.match(/^(##|###)\s+(.+?)\s*#*\s*$/);
    if (h && h[1] === "##") {
      cur2 = { id: `${id}.${top.length + 1}`, title: h[2], height: 0 };
      cur3 = undefined;
      top.push(cur2);
    } else if (h && cur2) {
      cur2.sections ??= [];
      cur3 = { id: `${cur2.id}.${cur2.sections.length + 1}`, title: h[2], height: 0 };
      cur2.sections.push(cur3);
    } else if (line.trim()) {
      const s = cur3 ?? cur2;
      if (s) s.height = Math.min(8, (s.height ?? 0) + 1);
    }
  }
  const fix = (s: ViewSection) => {
    s.height = Math.max(1, s.height ?? 1);
    s.sections?.forEach(fix);
  };
  top.forEach(fix);
  return top;
}

/** The first lines of text, before the first heading. */
function excerpt(body: string): string[] {
  const out: string[] = [];
  for (const { line, fence } of unfenced(body)) {
    if (!fence && /^#{1,6}\s/.test(line)) break;
    const l = line.replace(/^[-*>]\s+|\*\*|`/g, "").trim();
    if (l && !fence && !l.startsWith("<!--") && !/^\|?[-:| ]+\|?$/.test(l)) out.push(l);
    if (out.length >= 3) break;
  }
  return out;
}

/** The graph as the view sees it. */
export function viewModel(g: Graph): ViewModel {
  const nodes: ViewNode[] = [];
  const visit = (n: GraphNode) => {
    if (n.kind === "exchange") {
      const writing = g.pending?.target === n.id && g.pending.op === "new" && !n.source;
      nodes.push({
        id: n.id, parent: n.parent, kind: "exchange", status: n.status, prompt: n.prompt,
        excerpt: excerpt(n.body), sections: sectionsOf(n.id, n.body), rev: n.rev || undefined, writing,
        height: Math.min(8, n.body.split("\n").filter((l) => l.trim()).length || 2),
        fullHtml: n.source ? mdToHtml(n.source) : undefined,
      });
    } else {
      nodes.push({
        id: n.id, parent: n.parent, kind: "option", status: n.status, prompt: n.title,
        excerpt: excerpt(n.body), fullHtml: n.body ? mdToHtml(`**Option: ${n.title}**\n\n${n.body}`) : undefined,
      });
    }
    for (const c of children(g, n.id)) visit(c);
  };
  for (const r of children(g, null)) visit(r);
  return { nodes, focus: g.focus, activeEnd: activeTip(g), staged: g.staged ?? [], buttons: true };
}

/** Headings two levels down, so a reply's `#` and `##` sit under its own `###`. */
const demote = (md: string) =>
  unfenced(md).map(({ line, fence }) => (!fence && /^#{1,4}\s/.test(line) ? `##${line}` : line)).join("\n");

function replyText(g: Graph, ex: Exchange): string {
  const prompt = ex.prompt.split("\n").map((l) => `> ${l}`).join("\n");
  const parts = [
    `<a id="text-${ex.id}"></a>`,
    `### ${ex.id}${ex.rev ? ` · rev ${ex.rev}` : ""}${ex.status !== "open" ? ` · ${ex.status === "dead" ? "dead end" : ex.status}` : ""}`,
    prompt,
    ex.source ? demote(ex.source) : "_…writing_",
  ];
  if (ex.chat) parts.push(`<details><summary>Also said in chat</summary>\n\n${ex.chat.trim()}\n\n</details>`);
  if (ex.history.length) {
    const old = ex.history.map((v, i) => `**rev ${i}**\n\n${demote(v.source.trim())}`).join("\n\n---\n\n");
    parts.push(`<details><summary>${ex.history.length} earlier version${ex.history.length === 1 ? "" : "s"}</summary>\n\n${old}\n\n</details>`);
  }
  return parts.join("\n\n");
}

const CHEATSHEET = [
  "<details><summary>Prompt prefixes</summary>",
  "",
  "| Prefix | Effect |",
  "|---|---|",
  "| *(none)* | reply under the focus |",
  "| `@n4 …` | reply under n4 |",
  "| `@B …` | reply under option B of the focus |",
  "| `= …` / `@n4= …` | revise the focus / n4 in place |",
  "| `^ …` / `^^ …` | reply under the parent / grandparent |",
  "| `@n4` or `^` alone | only move the focus |",
  "| `:dead [id]` / `:reopen <id>` | mark a dead end / undo it |",
  "| `:delete [id]` | delete a reply nothing is built on (default: the newest) |",
  "| `:splice <id>` | remove a reply from a chain; its child moves up |",
  "| `:end` | move the focus to the end of the active branch |",
  "| `:active [id]` | make id the end of the active branch |",
  "| `:stage n4 n7` | put 1-3 nodes on stage, side by side; `:stage` alone clears it |",
  "| `:map` | show the focus and the active branch |",
  "| `:new <name>` / `:conv <name>` | start / switch conversation |",
  "",
  "</details>",
].join("\n");

/** conversation.md */
export function renderMarkdown(g: Graph): string {
  const branch = ancestry(g, g.focus);
  const replies: Exchange[] = [];
  for (const n of branch) {
    const ex = n.kind === "exchange" ? n : (g.nodes[n.parent] as Exchange | undefined);
    if (ex && !replies.includes(ex)) replies.push(ex);
  }
  return [
    "<!-- Written by catwalk on every change. Don't edit: your changes would be lost. -->",
    `# reed · ${esc(g.name)}`,
    renderGraph(viewModel(g)),
    replies.length ? `## Branch to the focus\n\n${replies.map((r) => replyText(g, r)).join("\n\n---\n\n")}` : "",
    CHEATSHEET,
  ].filter(Boolean).join("\n\n") + "\n";
}

const SCRIPT = `document.addEventListener("click",e=>{const b=e.target.closest("[data-copy]");if(!b)return;e.preventDefault();navigator.clipboard.writeText(b.dataset.copy).then(()=>{const t=b.textContent;b.textContent="copied";setTimeout(()=>b.textContent=t,900)})});
const f=document.querySelector("[data-focus]");if(f&&!location.hash)f.scrollIntoView({block:"center"});`;

/** index.html: the same page for a browser. Script only makes the prefix buttons copy. */
export function renderHtml(g: Graph, markdown: string): string {
  const html = Bun.markdown.html(markdown, { tagFilter: true });
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>reed · ${esc(g.name)}</title>
</head><body style="margin:0;padding:16px 24px;max-width:1400px;font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif">
${html.replace(`id="${g.focus}"`, `id="${g.focus}" data-focus`)}
<script>${SCRIPT}</script></body></html>
`;
}
