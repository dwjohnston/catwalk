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

// The conversation graph as static HTML with inline styles, on 12-column CSS
// grids: the layout from the "Conversation graph layout prototype" artifact.
// No script and no <style> block, so it draws the same in the VS Code markdown
// preview, which runs no JavaScript and may drop <style>.
//
// Layout decisions (from the prototype):
// - Every node is a 12-column grid: its card on row 1, a stub on row 2, its
//   children on row 3. Each child spans columns in proportion to the visible
//   leaves under it, and is itself a 12-column grid.
// - Siblings align to the top, so a tall sibling never pushes its neighbours down.
// - A parent on the active branch sits over the columns of its active child, so
//   the active branch is one straight teal line.
// - Child order never changes, so the layout doesn't jump when the focus moves.
// - Dead and collapsed nodes are one-line stubs that hide what is below them and
//   take less width.
// - The drawing sits on its own white panel, so it reads the same in a light or
//   dark preview, and scrolls sideways instead of squashing.
//
// The output has no blank lines: in markdown a blank line ends an HTML block.
import type { ViewModel, ViewNode, ViewSection } from "./model.ts";

export const K = {
  ink: "#14161a", mut: "#5b6168", line: "#9aa3a8", teal: "#0b5d63", tint: "#dcecec", stay: "#9ccfd1",
  amb: "#a15c00", ambbg: "#f8ecd9", dead: "#eceeef", red: "#b3261e", redbg: "#fdecea", bar: "#d6dadd", white: "#ffffff",
};
const FONT = "font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Inter,system-ui,sans-serif;";

export const esc = (t: string) =>
  String(t).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]!);

const pill = (t: string, bg: string, fg: string, extra = "") =>
  `<span style="display:inline-block;padding:0 6px;border-radius:9px;background:${bg};color:${fg};font-size:11px;font-weight:600;line-height:18px;white-space:nowrap;${extra}">${t}</span>`;
const WID = [92, 78, 86, 64, 88, 72, 81, 69];
const bars = (n: number, off = 0) =>
  Array.from({ length: n }, (_, i) => `<div style="height:6px;border-radius:3px;background:${K.bar};margin-top:6px;width:${WID[(i + off) % WID.length]}%"></div>`).join("");
const trunc = (s: string, max: number) => (s.length > max ? s.slice(0, max - 1) + "…" : s);

/** A prefix the user copies into the chat. index.html makes these click-to-copy. */
export const chip = (text: string, label = text) =>
  `<code data-copy="${esc(text)}" title="Copy ${esc(text.trim())}" style="font-size:10px;border:1px solid ${K.line};border-radius:4px;padding:0 4px;margin:4px 4px 0 0;display:inline-block;cursor:pointer;color:${K.mut};background:${K.white}">${esc(label)}</code>`;

// ---------------------------------------------------------------------------
// The tree, as the layout sees it
// ---------------------------------------------------------------------------

type Item = { id: string; up: string | null; status: string; section: boolean };

class Tree {
  readonly items = new Map<string, Item>();
  readonly nodes = new Map<string, ViewNode>();
  readonly order: string[] = [];
  readonly path: Set<string>;
  readonly staged: string[];

  constructor(readonly m: ViewModel) {
    for (const n of m.nodes) {
      this.nodes.set(n.id, n);
      this.order.push(n.id);
      this.items.set(n.id, { id: n.id, up: n.parent, status: n.status ?? "open", section: false });
      const walk = (parent: string, secs: ViewSection[] = []) => {
        for (const s of secs) {
          this.items.set(s.id, { id: s.id, up: parent, status: s.status ?? "open", section: true });
          walk(s.id, s.sections);
        }
      };
      walk(n.id, n.sections);
    }
    this.path = new Set();
    const end = m.activeEnd === undefined ? m.focus : m.activeEnd;
    for (let x = end ?? null; x; x = this.up(x)) this.path.add(x);
    this.staged = (m.staged ?? []).filter((id) => this.items.has(id) && this.items.get(id)!.status !== "deleted");
  }

  up(id: string): string | null {
    return this.items.get(id)?.up ?? null;
  }
  status(id: string): string {
    return this.items.get(id)?.status ?? "open";
  }
  kids(id: string | null): string[] {
    return this.order.filter((n) => this.nodes.get(n)!.parent === id);
  }
  folded(id: string): boolean {
    const s = this.status(id);
    return s === "collapsed" || s === "dead" || s === "superseded";
  }
  hidden(id: string): boolean {
    for (let x = this.up(id); x; x = this.up(x)) if (this.folded(x)) return true;
    return false;
  }
  /** Every node and section below id. */
  desc(id: string): string[] {
    return [...this.items.values()].filter((it) => {
      for (let x = it.up; x; x = this.up(x)) if (x === id) return true;
      return false;
    }).map((it) => it.id);
  }
  vkids(id: string): string[] {
    return this.folded(id) || this.status(id) === "deleted" ? [] : this.kids(id);
  }
  weight(id: string): number {
    const s = this.status(id);
    if (s === "deleted" || s === "dead" || s === "superseded") return 0.6;
    const k = this.vkids(id);
    // A live node is at least one leaf wide, even when everything under it is dead.
    return k.length ? Math.max(1, k.reduce((a, c) => a + this.weight(c), 0)) : 1;
  }
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function badges(t: Tree, id: string): string {
  const m = t.m;
  let b = "";
  if (m.focus === id) b += pill("* focus", K.teal, K.white);
  if (m.stayed === id) b += pill("= stayed", K.teal, K.white);
  if (t.staged.includes(id)) b += pill("◆ staged", K.amb, K.white);
  if (m.prev === id && m.focus !== id) b += pill("was *", K.white, K.teal, `border:1px dashed ${K.teal};`);
  const end = m.activeEnd === undefined ? m.focus : m.activeEnd;
  if (end === id && m.focus !== id) b += pill("▶ active end", K.white, K.teal, `border:1px solid ${K.teal};`);
  const n = t.nodes.get(id);
  if (n?.rev) b += pill(`rev ${n.rev}`, K.dead, K.mut);
  return b;
}

function hiddenNote(t: Tree, id: string): string {
  const d = t.desc(id).filter((x) => t.status(x) !== "deleted");
  const nodes = d.filter((x) => t.nodes.has(x));
  // Replies hidden below it; its own sections are not counted.
  let s = nodes.length ? `${nodes.length} hidden` : "";
  const onStage = d.filter((x) => t.staged.includes(x));
  if (onStage.length) s += (s ? " · " : "") + onStage.join(", ") + " on stage";
  if (t.m.focus && d.includes(t.m.focus)) s += " · focus on stage";
  if (!t.m.focus && t.m.prev && d.includes(t.m.prev)) s += ` · focus was on ${t.m.prev}`;
  return s;
}

function buttons(t: Tree, id: string): string {
  if (!t.m.buttons) return "";
  const n = t.nodes.get(id);
  const out = [chip(`@${id} `, `@${id}`)];
  if (n?.kind === "exchange") out.push(chip(`@${id}= `, `@${id}=`));
  out.push(t.status(id) === "dead" ? chip(`:reopen ${id}`) : chip(`:dead ${id}`));
  out.push(chip(`:stage ${id}`));
  return `<div style="line-height:1">${out.join("")}</div>`;
}

const HEAD = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600">`;

function secBox(t: Tree, s: ViewSection): string {
  const m = t.m, k = s.status ?? "open", f = m.focus === s.id, on = t.path.has(s.id), stg = t.staged.includes(s.id), stay = m.stayed === s.id;
  const head = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600;font-size:12px">`;
  const label = `${esc(s.id)}${s.title ? ` <span style="font-weight:400">${esc(trunc(s.title, 40))}</span>` : ""}`;
  if (k === "deleted") return `<div style="margin-top:6px;border:1px dashed ${K.red};border-radius:4px;padding:3px 8px;color:${K.red};background:${K.redbg};font-size:12px">− ${esc(s.id)} · deleted</div>`;
  if (k === "dead") return `<div style="margin-top:6px;border:1px dashed ${K.line};border-radius:4px;padding:3px 8px;color:${K.mut};background:${K.dead};font-size:12px">✕ ${esc(s.id)} · dead end</div>`;
  const border = f || stay ? `3px solid ${K.teal}` : stg ? `2px solid ${K.amb}` : on ? `1.5px solid ${K.teal}` : `1px solid ${K.line}`;
  const bg = stay ? K.stay : f ? K.tint : stg ? K.ambbg : K.white;
  if (k === "collapsed") {
    const n = t.desc(s.id).length;
    return `<div style="margin-top:6px;border:${border};border-style:${f ? "solid" : "dashed"};border-radius:4px;padding:3px 8px;background:${bg};font-size:12px">${head}<span>▸ ${label}</span>${badges(t, s.id)}<span style="font-weight:400;color:${K.mut}">${n ? `${n} hidden` : "collapsed"}</span></div></div>`;
  }
  const inner = (s.sections ?? []).map((c) => secBox(t, c)).join("");
  return `<div style="margin-top:6px;border:${border};border-radius:4px;padding:4px 8px 6px;background:${bg}">${head}<span>${label}</span>${badges(t, s.id)}</div>${inner || bars(s.height ?? 1, s.id.length)}</div>`;
}

function body(t: Tree, n: ViewNode): string {
  const parts: string[] = [];
  if (n.prompt && n.kind === "exchange") parts.push(`<div style="font-style:italic;color:${K.mut};margin-top:2px">${esc(trunc(n.prompt.split("\n")[0] ?? "", 90))}</div>`);
  if (n.writing) parts.push(`<div style="color:${K.mut};margin-top:4px">…writing</div>`);
  else if (n.sections?.length) {
    if (n.excerpt?.length) parts.push(`<div style="margin-top:4px">${esc(trunc(n.excerpt[0]!, 120))}</div>`);
    parts.push(n.sections.map((c) => secBox(t, c)).join(""));
  } else if (n.excerpt?.length) parts.push(n.excerpt.slice(0, 3).map((l) => `<div style="margin-top:4px">${esc(trunc(l, 120))}</div>`).join(""));
  else parts.push(bars(n.height ?? 2, n.id.charCodeAt(0) + n.id.length));
  return parts.join("") + buttons(t, n.id);
}

function card(t: Tree, id: string): string {
  const m = t.m, n = t.nodes.get(id)!, k = t.status(id), f = m.focus === id, on = t.path.has(id);
  const stg = t.staged.includes(id), stay = m.stayed === id, prev = m.prev === id && !f;
  const base = `box-sizing:border-box;width:100%;margin:0 auto;border-radius:6px;overflow-wrap:anywhere;color:${K.ink};${FONT}font-size:13px;line-height:1.35;`;
  const opt = n.kind === "option";
  const title = opt ? `${esc(id)} <span style="font-weight:400;font-size:11px;text-transform:uppercase;color:${K.amb}">option</span> ${esc(trunc(n.prompt ?? "", 50))}` : esc(id);
  if (k === "deleted") return `<div id="${esc(id)}" style="${base}max-width:170px;border:1.5px dashed ${K.red};background:${K.redbg};color:${K.red};padding:3px 8px">− ${esc(id)} · deleted</div>`;
  if (stg && !t.hidden(id)) {
    return `<div style="${base}max-width:200px;border:2px dashed ${K.amb};background:${K.ambbg};padding:3px 8px">${HEAD}<span>⤓ <a href="#stage-${esc(id)}" style="color:inherit">${esc(id)}</a></span>${f ? pill("* focus", K.teal, K.white) : ""}<span style="font-weight:400;color:${K.mut}">on stage, below</span></div></div>`;
  }
  if (k === "dead" || k === "superseded") {
    const note = hiddenNote(t, id);
    const word = k === "dead" ? "dead end" : "superseded";
    return `<div id="${esc(id)}" style="${base}max-width:200px;border:1.5px dashed ${K.line};background:${K.dead};color:${K.mut};padding:3px 8px">${HEAD}<span>✕ ${title}</span><span style="font-size:11px;font-weight:400">${word}</span>${badges(t, id)}</div>${note ? `<div style="font-size:11px">${note}</div>` : ""}${buttons(t, id)}</div>`;
  }
  if (k === "collapsed") {
    const note = hiddenNote(t, id);
    const border = f || stay ? `3px solid ${K.teal}` : prev ? `2px dashed ${K.teal}` : on ? `1.5px dashed ${K.teal}` : `1.5px dashed ${K.ink}`;
    return `<div id="${esc(id)}" style="${base}max-width:220px;border:${border};background:${stay ? K.stay : on ? K.tint : K.white};padding:4px 8px">${HEAD}<span>▸ ${title}</span>${badges(t, id)}</div>${note ? `<div style="font-size:11px;color:${K.mut}">${note}</div>` : ""}${buttons(t, id)}</div>`;
  }
  const border = f || stay ? `3px solid ${K.teal}` : prev ? `2px dashed ${K.teal}` : on ? `1.5px solid ${K.teal}` : `1.5px solid ${opt ? K.amb : K.ink}`;
  const bg = stay ? K.stay : on ? K.tint : K.white;
  const left = opt ? `border-left:4px solid ${K.amb};` : "";
  return `<div id="${esc(id)}" style="${base}max-width:${n.sections?.length ? 300 : 240}px;border:${border};${left}background:${bg};padding:6px 8px 8px">${HEAD}<span>${title}</span>${badges(t, id)}</div>${body(t, n)}</div>`;
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

/** Columns for each weight, summing to `cols`, each at least 1. */
export function spans(ws: number[], cols = 12): number[] {
  const W = ws.reduce((a, b) => a + b, 0);
  const raw = ws.map((w) => (cols * w) / W);
  const sp = raw.map((r) => Math.max(1, Math.floor(r)));
  let left = cols - sp.reduce((a, b) => a + b, 0);
  const ord = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (let j = 0; left > 0; j++, left--) sp[ord[j % ord.length]![1]]! += 1;
  while (left < 0) {
    const i = sp.indexOf(Math.max(...sp));
    sp[i]! -= 1;
    left++;
  }
  return sp;
}

const grid = (cols: number) => `display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));`;
const pct = (x: number) => `${Math.round(x * 10000) / 100}%`;
const split = (f: number) => {
  f = Math.min(0.999, Math.max(0.001, f));
  return `grid-template-columns:${Math.round(f * 1000) / 1000}fr ${Math.round((1 - f) * 1000) / 1000}fr`;
};

type Laid = { html: string; c: number };

/** Children in one row of a grid. More than 12 children get one column each. */
function row(t: Tree, ks: string[], connect: boolean): { cells: string; c: number; cols: number } {
  const cols = Math.max(12, ks.length);
  const sp = spans(ks.map((k) => (t.path.has(k) ? Math.max(2, t.weight(k) * 1.5) : t.weight(k))), cols);
  const st: number[] = [];
  let x = 1;
  for (const n of sp) {
    st.push(x);
    x += n;
  }
  const sub = ks.map((k) => lay(t, k));
  const cc = sub.map((r, i) => (st[i]! - 1 + sp[i]! * r.c) / cols);
  const ai = ks.findIndex((k) => t.path.has(k));
  const c = ai >= 0 ? cc[ai]! : (cc[0]! + cc[cc.length - 1]!) / 2;
  const line = `1.5px solid ${K.line}`;
  const cells = ks.map((k, i) => {
    const on = t.path.has(k), gh = t.status(k) === "deleted", f = sub[i]!.c;
    const drop = on ? `3px solid ${K.teal}` : gh ? `1.5px dashed ${K.red}` : line;
    const conn = connect
      ? `<div style="display:grid;${split(f)};height:14px"><div style="border-top:${i > 0 ? line : "0"};border-right:${drop}"></div><div style="border-top:${i < ks.length - 1 ? line : "0"}"></div></div>`
      : "";
    return `<div style="grid-column:${st[i]}/${st[i]! + sp[i]!};grid-row:3;align-self:start">${conn}${sub[i]!.html}</div>`;
  }).join("");
  return { cells, c, cols };
}

/** Lay out one node: its html, and the x of its card's centre as a fraction of its block. */
function lay(t: Tree, id: string): Laid {
  const ks = t.vkids(id);
  if (!ks.length) return { html: `<div style="padding:0 4px">${card(t, id)}</div>`, c: 0.5 };
  const r = row(t, ks, true);
  const cols = r.cols;
  const c = r.c;
  const W0 = 2 * Math.min(c, 1 - c), roomy = W0 >= 1 / 3;
  const W = roomy ? W0 : 1 / 3, L = roomy ? c - W / 2 : Math.min(Math.max(c - W / 2, 0), 1 - W);
  const act = t.path.has(id) && ks.some((k) => t.path.has(k));
  const cardHtml = roomy ? card(t, id) : card(t, id).replace(/max-width:\d+px/, "max-width:none");
  const top = `<div style="grid-column:1/${cols + 1};grid-row:1"><div style="margin-left:${pct(L)};width:${pct(W)};padding:0 4px;box-sizing:border-box">${cardHtml}</div></div>`;
  const stub = `<div style="grid-column:1/${cols + 1};grid-row:2;display:grid;${split(c)};height:14px"><div style="border-right:${act ? `3px solid ${K.teal}` : `1.5px solid ${K.line}`}"></div><div></div></div>`;
  return { html: `<div style="${grid(cols)}">${top}${stub}${r.cells}</div>`, c };
}

function stageCard(t: Tree, id: string): string {
  const f = t.m.focus === id;
  const ring = f ? `box-shadow:0 0 0 3px ${K.teal};` : "";
  const n = t.nodes.get(id);
  let inner: string;
  if (!n) {
    const it = t.items.get(id)!;
    let owner = it.up;
    while (owner && !t.nodes.has(owner)) owner = t.up(owner);
    inner = `<div style="font-size:11px;color:${K.mut}">section of ${esc(owner ?? "")}</div>${bars(4)}`;
  } else if (n.fullHtml) inner = `<div style="font-weight:400;overflow-x:auto">${n.fullHtml}</div>`;
  else if (n.sections?.length) inner = n.sections.map((c) => secBox(t, c)).join("");
  else inner = bars(Math.max(4, n.height ?? 4), 2);
  return `<div id="stage-${esc(id)}" style="box-sizing:border-box;border:3px solid ${K.amb};border-radius:6px;background:${K.white};padding:8px 10px;color:${K.ink};${FONT}font-size:13px;${ring}">${HEAD}<span>${esc(id)}</span>${badges(t, id)}</div>${inner}${n ? buttons(t, id) : ""}</div>`;
}

/** The whole drawing: a status line, the tree, and the stage. One line of HTML. */
export function renderGraph(m: ViewModel): string {
  const t = new Tree(m);
  const crumbs = (end: string | null | undefined) => {
    const p: string[] = [];
    for (let x = end ?? null; x; x = t.up(x)) p.unshift(x);
    return p.map(esc).join(" → ");
  };
  const head = m.focus
    ? `<div style="font-size:12px;color:${K.mut};margin:0 0 12px">Focus <b style="color:${K.teal}">${esc(m.focus)}</b> · branch ${crumbs(m.focus)}${m.activeEnd && m.activeEnd !== m.focus ? ` · active branch ends at <b style="color:${K.teal}">${esc(m.activeEnd)}</b>` : ""}</div>`
    : `<div style="font-size:12px;color:${K.red};background:${K.redbg};border-radius:4px;padding:6px 10px;margin:0 0 12px">No focus${m.prev ? ` (it was on ${esc(m.prev)})` : ""}. A prompt will be refused until the focus is moved.</div>`;
  const roots = t.kids(null);
  let tree: string;
  if (!roots.length) tree = `<div style="color:${K.mut};font-size:13px">No replies yet. Send a prompt in the agent chat.</div>`;
  else {
    const leaves = roots.reduce((a, r) => a + t.weight(r), 0);
    const minW = Math.max(520, Math.ceil(leaves) * 90);
    const inner = roots.length === 1 ? lay(t, roots[0]!).html : `<div style="${grid(Math.max(12, roots.length))}">${row(t, roots, false).cells}</div>`;
    tree = `<div style="overflow-x:auto;padding-bottom:6px"><div style="min-width:${minW}px">${inner}</div></div>`;
  }
  const n = t.staged.length;
  const stage = n
    ? `<div style="margin-top:22px;border-top:2px solid ${K.amb};padding-top:10px"><div style="font-size:12px;font-weight:600;color:${K.amb};margin-bottom:8px">On stage</div><div style="${grid(12)}gap:12px;align-items:start">${t.staged.map((id) => `<div style="grid-column:span ${12 / n};min-width:0">${stageCard(t, id)}</div>`).join("")}</div></div>`
    : "";
  return `<div style="background:${K.white};color:${K.ink};border-radius:8px;padding:14px;${FONT}">${head}${tree}${stage}</div>`;
}
