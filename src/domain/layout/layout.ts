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

import { graphColours } from "./palette.ts";

// The conversation graph as static HTML with inline styles. It started as a port
// of the layout prototype ("Conversation graph layout, iteration 4", kept whole
// in project-md/canonical/layout/index.html), and has moved on from it as new
// edge cases turned up. The
// cards inside it follow the approved node mockup ("Node from markdown":
// Electric Blue, capsule shape) in place of the prototype's, in palette.ts's
// colours.
//
// - One 12-column grid for the whole graph. Every block below the root is a
//   subgrid, so every node spans whole root columns, but each block keeps its own
//   rows and a tall card doesn't push its cousins down.
// - The active branch (root to focus) is a spine at the left edge: its connector
//   runs down the same columns at every depth, at least the active width for the
//   band. Each node on it takes the full width of its block (the spine plus every
//   lane below it), so it's only as narrow as the branches under it force.
// - Each level's siblings get a lane of whole columns to the spine's right, in
//   order. Folded, dead and deleted leaves are one-line tabs: they stack in rows
//   at the top of their lane or block instead of taking a column, so no column is
//   left empty under them, and a lane of tabs alone is only CFG.tab wide.
// - No full card is narrower than CFG.sib columns: siblings that can't each have
//   that sit down a rail instead, or the level gives up its lane.
// - If the lanes don't all fit, the shallowest levels give theirs up first and
//   list their siblings in an "Also here" strip.
// - Spare columns widen the most crowded lane, up to one spine width per living
//   leaf under it. Tabs never widen a lane. Anything left over widens the spine.
// - Off the active branch, children sit side by side when each can have a
//   full card's minimum, and otherwise stack down a rail. A node in a block under two
//   columns wide folds its children into a "· N below" note.
// - Every value that changes between the three bands (below 900px, 900–1199,
//   1200 and up) is an inline custom property switched by two media queries.
//
// The output has no script and no blank lines, so it stays one HTML block in a
// markdown preview.

/** What the layout needs to know about the graph. Section ids look like `n4.2.1`. */
export type LayoutState = {
  root: string;
  /** child → parent, for nodes and ghosts */
  par: Record<string, string>;
  /** node ids in their order */
  order: string[];
  /** nodes deleted by the last command */
  ghost: Set<string>;
  /** a node's sections: `{ id: "2", s: [...] }` is section n4.2 */
  secs: Record<string, SecSpec[]>;
  /** d: dead, c: folded, x: deleted (sections only) */
  st: Record<string, "d" | "c" | "x">;
  stg: string[];
  stay: string | null;
  focus: string | null;
  prev: string | null;
  /** A node's title, or a section's heading: already-escaped HTML. */
  title: Record<string, string>;
  /** The rendered markdown of each node's reply before its first section, and of each section: HTML. */
  text: Record<string, string>;
  /** How long each node's whole reply is, in characters of markdown: a long one fades under a toggle. */
  size: Record<string, number>;
};
export type SecSpec = { id: string; s?: SecSpec[] };

/**
 * Columns of 12 per band (below 900px, 900–1199, 1200 and up):
 * - act: the active branch.
 * - sib: the narrowest a full card may be. Below it, text breaks a few letters per line,
 *   so siblings that can't each have this many stack down a rail instead.
 * - tab: the narrowest a lane holding only folded, dead or deleted nodes may be. Those
 *   draw as one-line tabs, so they need less.
 */
export const CFG = { act: [8, 6, 5], sib: [5, 4, 3], tab: [4, 3, 2] };
const BPS = [900, 1200];

// ---------------- helpers ----------------
const isSec = (id: string) => id.includes(".");
const up = (s: LayoutState, id: string): string | undefined => (isSec(id) ? id.slice(0, id.lastIndexOf(".")) : s.par[id]);
const kids = (s: LayoutState, id: string) => s.order.filter((n) => s.par[n] === id);
const folded = (s: LayoutState, id: string) => s.st[id] === "c" || s.st[id] === "d";
function pathSet(s: LayoutState) {
  const p = new Set<string>();
  for (let x: string | undefined = s.focus ?? undefined; x; x = up(s, x)) p.add(x);
  return p;
}
function desc(s: LayoutState, id: string): string[] {
  const out: string[] = [];
  const go = (n: string) => kids(s, n).forEach((k) => (out.push(k), go(k)));
  go(id);
  return out;
}
function allSecIds(s: LayoutState): string[] {
  const out: string[] = [];
  for (const n in s.secs) {
    const w = (full: string, arr: SecSpec[]) => arr.forEach((c) => {
      const id = `${full}.${c.id}`;
      out.push(id);
      if (c.s) w(id, c.s);
    });
    w(n, s.secs[n]!);
  }
  return out;
}
export const esc = (t: string) => String(t).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]!);

// ---------------- palette: the drawing sits on its own Electric Blue panel (palette.ts) ----------------
// The keys keep the prototype's names, so the layout code still reads against it: `teal` is the focus colour, `amb` the stage colour, `white` a card.
const C = graphColours;
const K = { ink: C.ink, mut: C.muted, line: C.line, teal: C.focus, tint: C.focusTint, stay: C.stayTint, amb: C.stage, ambbg: C.stageTint, dead: C.dead, red: C.stage, redbg: C.stageTint, white: C.card, strip: C.strip, panel: C.panel };
const FONT = "font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Inter,system-ui,sans-serif;";
/** The rounded display face for titles and section headings, as in the node mockup. */
const DISPLAY = "font-family:Righteous,Inter,system-ui,sans-serif;font-weight:400;";

// ---------------- cards: Electric Blue capsules, from the approved node mockup ("Node from markdown", shape B) ----------------
/** How a node or section is lit: the first that applies wins. */
type Look = "stay" | "focus" | "staged" | "branch" | "plain";
function look(s: LayoutState, id: string, P: Set<string>): Look {
  if (s.stay === id) return "stay";
  if (s.focus === id) return "focus";
  if (s.stg.includes(id)) return "staged";
  return P.has(id) ? "branch" : "plain";
}
const LOOK: Record<Look, { border: string; bg: string; glow: string; tile: string; tileInk: string; tileGlow: string; tileBorder?: string }> = {
  stay: { border: `2px solid ${C.stay}`, bg: C.stayTint, glow: `0 0 22px ${C.stayGlow}`, tile: C.stay, tileInk: C.onAccent, tileGlow: `0 0 12px ${C.stayGlow}` },
  focus: { border: `2px solid ${C.focus}`, bg: C.focusTint, glow: `0 0 0 1px ${C.focusGlow},0 0 22px ${C.focusGlow}`, tile: C.focus, tileInk: C.onAccent, tileGlow: "none" },
  staged: { border: `2px solid ${C.stage}`, bg: C.card, glow: "none", tile: C.stage, tileInk: C.onAccent, tileGlow: "none" },
  branch: { border: `1.5px solid ${C.branchBorder}`, bg: C.focusTint, glow: "none", tile: "transparent", tileInk: C.focus, tileGlow: `0 0 4px ${C.branchGlow}`, tileBorder: `1px solid ${C.focus}` },
  plain: { border: `1px solid ${C.line}`, bg: C.card, glow: "none", tile: C.strip, tileInk: C.ink, tileGlow: "none" },
};

const pill = (t: string, bg: string, fg: string, extra = "") => `<span style="display:inline-block;padding:0 6px;border-radius:999px;background:${bg};color:${fg};font-size:11px;font-weight:600;line-height:18px;white-space:nowrap;${extra}">${t}</span>`;
function badges(s: LayoutState, id: string) {
  let b = "";
  if (s.focus === id) b += pill("* focus", C.focus, C.onAccent);
  if (s.stay === id) b += pill("= stayed", C.stay, C.onAccent);
  if (s.stg.includes(id)) b += pill("◆ staged", C.stage, C.onAccent);
  return b;
}
const tile = (id: string, l: Look, extra = "") => {
  const v = LOOK[l];
  return `<span style="flex:none;display:inline-grid;place-items:center;box-sizing:border-box;min-width:22px;height:${v.tileBorder ? 20 : 22}px;padding:0 6px;border-radius:999px;background:${v.tile};color:${v.tileInk};box-shadow:${v.tileGlow};${v.tileBorder ? `border:${v.tileBorder};` : ""}${DISPLAY}font-size:12px;line-height:1;white-space:nowrap;${extra}">${id}</span>`;
};
function hiddenNote(s: LayoutState, id: string) {
  const d = desc(s, id);
  let t = d.length ? `${d.length} hidden` : "";
  const onStage = d.filter((x) => s.stg.includes(x));
  if (onStage.length) t += (t ? " · " : "") + onStage.join(", ") + " on stage";
  if (s.focus && d.includes(s.focus)) t += " · focus on stage";
  if (!s.focus && s.prev && d.includes(s.prev)) t += ` · focus was on ${s.prev}`;
  return t;
}
const muted = (t: string) => (t ? `<span style="font-size:11px;color:${C.muted};font-weight:400">${t}</span>` : "");

/** Card bodies longer than this fade out under a "Show the whole reply" toggle; shorter ones never do. */
const LONG_BODY = 900;
/** A body of rendered markdown, with the fade and toggle when it is long. */
function bodyHtml(html: string, long: boolean): string {
  if (!html) return "";
  const body = `<div class="cw-body${long ? " cw-trunc" : ""}" style="overflow-wrap:anywhere">${html}</div>`;
  return long ? `${body}<details class="cw-more"><summary><span class="cw-closed">Show the whole reply</span><span class="cw-open">Show less</span></summary></details>` : body;
}

// ---------------- sections: a hanging outline. Ids sit in a gutter, text in one column; ### hangs under its ## ----------------
function sec(s: LayoutState, full: string, o: SecSpec, P: Set<string>, top: boolean): string {
  const k = s.st[full] ?? "";
  if (k === "x") return "";
  const l = look(s, full, P);
  const lit = l !== "plain" && l !== "branch";
  const accent = l === "stay" ? C.stay : l === "staged" ? C.stage : C.focus;
  // the id gutter grows for long ids like n2.1.10, so they don't wrap
  const gutter = Math.max(46, Math.ceil(full.length * 6.5) + 8);
  const box = `position:relative;padding-left:${gutter}px;font-size:12.5px;${top ? `margin-top:10px;padding-top:8px;border-top:1px solid ${C.line};` : "margin-top:7px;"}${lit ? `background:${LOOK[l].bg};border-radius:6px;box-shadow:inset 2px 0 0 ${accent};padding-bottom:4px;padding-right:4px;` : ""}`;
  const sid = `<span style="position:absolute;left:${lit ? 6 : 0}px;width:${gutter - 6}px;white-space:nowrap;font-size:11px;line-height:1.6;color:${l === "plain" ? C.muted : accent};font-variant-numeric:tabular-nums;${l === "plain" ? "" : "font-weight:600;"}">${full}</span>`;
  const head = (mark: string, extra: string) => `<div style="display:flex;gap:6px;align-items:baseline;flex-wrap:wrap">${sid}<span style="${DISPLAY}font-weight:700;font-size:12.5px;line-height:1.25">${mark}${s.title[full] ?? ""}</span>${badges(s, full)}${extra}</div>`;
  if (k === "d") return `<div style="${box}color:${C.muted}">${head("✕ ", muted("dead end"))}</div>`;
  if (k === "c") {
    const n = allSecIds(s).filter((x) => x.startsWith(full + ".") && s.st[x] !== "x").length;
    return `<div style="${box}">${head("▸ ", muted(n ? `folded · ${n} hidden` : "folded"))}</div>`;
  }
  const inner = (o.s ?? []).map((c) => sec(s, `${full}.${c.id}`, c, P, false)).join("");
  return `<div style="${box}">${head("", "")}${bodyHtml(s.text[full] ?? "", false)}${inner}</div>`;
}

const capsule = `box-sizing:border-box;width:100%;margin:0 auto;color:${C.ink};${FONT}font-size:13px;line-height:1.4;`;
const ttl = (s: LayoutState, id: string) => `<div style="${DISPLAY}font-size:15px;line-height:1.2;overflow-wrap:anywhere">${s.title[id] ?? ""}</div>`;

/**
 * Escaped HTML as a plain-text attribute value: tags dropped, quotes escaped. A title can carry
 * markup (the `· rev 5` span), whose quotes would otherwise end the attribute and leak into the page.
 */
export const attrText = (html: string) => html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().replace(/"/g, "&quot;");

/** A node drawn small: dead, folded, staged below, or deleted. */
function compact(id: string, style: string, l: Look, inner: string, title = ""): string {
  return `<div style="${capsule}display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-radius:16px;padding:4px 12px 4px 4px;${style}"${title ? ` title="${attrText(title)}"` : ""}>${tile(id, l)}${inner}</div>`;
}

function card(s: LayoutState, id: string, P: Set<string>): string {
  const k = s.st[id] ?? "", l = look(s, id, P), v = LOOK[l];
  if (s.ghost.has(id)) return compact(id, `border:1.5px dashed ${C.stage};background:${C.stageTint};color:${C.stage}`, "plain", "deleted");
  if (s.stg.includes(id)) return compact(id, `border:2px dashed ${C.stage};background:${C.card}`, "staged", `<span>⤓</span>${s.focus === id ? pill("* focus", C.focus, C.onAccent) : ""}${muted("on stage, below")}`);
  if (k === "d") {
    const t = hiddenNote(s, id);
    return compact(id, `border:1.5px dashed ${C.line};background:${C.dead};color:${C.muted};flex-wrap:nowrap;overflow:hidden`, "plain", `<span style="white-space:nowrap;font-size:11px">✕ dead end</span>${t ? muted(t) : ""}`, `${id} · dead end`);
  }
  if (k === "c") {
    const t = hiddenNote(s, id);
    const style = `border:${v.border.replace("solid", "dashed")};background:${v.bg};box-shadow:${v.glow}`;
    // One line, cut short with an ellipsis; the tooltip has the whole title. Titles are already escaped.
    const name = s.title[id] ?? "";
    return compact(id, style, l, `<span style="${DISPLAY}flex:1 1 8em;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">▸ ${name}</span>${badges(s, id)}${t ? `<span style="flex-basis:100%;padding-left:28px">${muted(t)}</span>` : ""}`, `${id} · folded${name ? ` · ${name}` : ""}`);
  }
  return fullCard(s, id, l, P);
}

/** The whole reply: tile and title, state pills under the title, then the reply and its sections. */
function fullCard(s: LayoutState, id: string, l: Look, P: Set<string>): string {
  return cardBox(s, id, l, P, true);
}

/**
 * A full card. In the graph it carries a ⤢ button that opens the same card, untruncated, in a
 * popover over the page: `popovertarget` needs no script, and works in VS Code's markdown preview.
 */
function cardBox(s: LayoutState, id: string, l: Look, P: Set<string>, inGraph: boolean): string {
  const v = LOOK[l];
  const b = badges(s, id);
  const secs = (s.secs[id] ?? []).map((c) => sec(s, `${id}.${c.id}`, c, P, true)).join("");
  const text = s.text[id] ?? "";
  const pop = `cw-fs-${id}`;
  const fs = inGraph
    ? `<button class="cw-fsb" type="button" popovertarget="${pop}" aria-label="Show ${id} full screen" title="Full screen">⤢</button>`
      + `<div id="${pop}" class="cw-pop" popover><button class="cw-close" type="button" popovertarget="${pop}" popovertargetaction="hide">Close</button>${cardBox(s, id, l, P, false)}</div>`
    : "";
  return `<div style="${capsule}position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;align-items:start;border:${v.border};border-radius:16px;background:${v.bg};box-shadow:${v.glow};padding:12px 14px 12px 12px">`
    + `${fs}${tile(id, l, "grid-column:1;grid-row:1;align-self:center")}<div style="grid-column:2;grid-row:1;align-self:center;${inGraph ? "padding-right:26px" : ""}">${ttl(s, id)}</div>`
    + (b ? `<div style="grid-column:2;display:flex;gap:4px;flex-wrap:wrap;margin:5px 0 1px">${b}</div>` : "")
    + `<div style="grid-column:2;min-width:0">${bodyHtml(text, inGraph && (s.size[id] ?? 0) > LONG_BODY)}${secs}</div></div>`;
}

/** Styles for the markdown inside cards, and the long-body toggle (`:has()` lifts the fade while it is open: no script). */
const CARD_CSS = [
  `.cw-body>:first-child{margin-top:6px}.cw-body p,.cw-body ul,.cw-body ol{margin:6px 0 0}.cw-body ul,.cw-body ol{padding-left:18px}.cw-body li{margin-top:2px}.cw-body li::marker{color:${C.focus}}`,
  `.cw-body h1,.cw-body h2,.cw-body h3,.cw-body h4,.cw-body h5,.cw-body h6{${DISPLAY}font-weight:700;font-size:12.5px;line-height:1.25;margin:10px 0 0}`,
  `.cw-body pre{margin:6px 0 0;padding:6px 8px;border-radius:4px;background:${C.code};color:${C.codeInk};font:11.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}`,
  `.cw-body code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em}.cw-body :not(pre)>code{background:${C.code};color:${C.codeInk};padding:0 3px;border-radius:3px}`,
  `.cw-body table{border-collapse:collapse;width:100%;font-size:12px;margin-top:6px;display:block;overflow-x:auto}.cw-body th{text-align:left;font-weight:600;color:${C.muted};border-bottom:1px solid ${C.line};padding:3px 12px 3px 0}.cw-body td{border-bottom:1px solid ${C.line};padding:3px 12px 3px 0;vertical-align:top}.cw-body tr:last-child td{border-bottom:0}`,
  `.cw-body pre.mermaid{white-space:pre;overflow-x:auto;text-align:center}.cw-body pre.mermaid svg{max-height:480px}.cw-body details{margin-top:4px}.cw-body details>summary{cursor:pointer;font-size:11px;color:${C.muted}}.cw-body a{color:${C.focus}}.cw-body img{max-width:100%;height:auto;border-radius:4px}.cw-body blockquote{margin:6px 0 0;padding-left:10px;border-left:2px solid ${C.line};color:${C.muted}}`,
  `.cw-trunc{max-height:380px;overflow:hidden;-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}.cw-trunc:has(+ .cw-more[open]){max-height:none;-webkit-mask-image:none;mask-image:none}`,
  `.cw-fsb{position:absolute;top:8px;right:8px;display:inline-grid;place-items:center;width:26px;height:26px;padding:0;border:1px solid transparent;border-radius:50%;background:transparent;color:${C.muted};font:14px/1 system-ui,sans-serif;cursor:pointer}.cw-fsb:hover{color:${C.ink};border-color:${C.line}}.cw-fsb:focus-visible{outline:2px solid ${C.focus};outline-offset:1px}`,
  `.cw-pop{box-sizing:border-box;width:min(1100px,94vw);max-height:92vh;overflow:auto;margin:auto;padding:16px;border:1px solid ${C.line};border-radius:16px;background:${C.panel};color:${C.ink}}.cw-pop::backdrop{background:rgba(3,6,14,.72)}`,
  `.cw-close{float:right;margin:0 0 8px 8px;min-height:32px;padding:0 14px;border:1px solid ${C.line};border-radius:999px;background:${C.card};color:${C.ink};font:600 12px system-ui,sans-serif;cursor:pointer}.cw-close:hover{border-color:${C.focus}}`,
  `.cw-more{margin-top:4px}.cw-more>summary{display:inline-flex;align-items:center;min-height:28px;list-style:none;cursor:pointer;font-size:12px;font-weight:600;color:${C.focus}}.cw-more>summary::-webkit-details-marker{display:none}.cw-more>summary:hover{text-decoration:underline}.cw-more .cw-open,.cw-more[open] .cw-closed{display:none}.cw-more[open] .cw-open{display:inline}`,
].join("");

// ---------------- breakpoints ----------------
type Tri<T> = [T, T, T];
type B = 0 | 1 | 2;
const P3 = <T>(f: (b: B) => T): Tri<T> => [f(0), f(1), f(2)];
const same = (v: unknown[]) => v.every((x) => x === v[0]);
const PROP: Record<string, string> = { gc: "grid-column", gr: "grid-row", dp: "display", ml: "margin-left", w: "width", gt: "grid-template-columns", mw: "max-width", bl: "border-left", pl: "padding-left", pt: "padding-top", bt: "border-top", br: "border-right", pr: "padding-right", bg: "background" };
function R(o: Record<string, Tri<string>>): [string, string] {
  const c: string[] = [];
  let sty = "";
  for (const k in o) {
    const v = o[k]!;
    if (same(v)) sty += `${PROP[k]}:${v[0]};`;
    else {
      c.push("cg-" + k);
      sty += v.map((x, i) => `--${k}${i}:${x};`).join("");
    }
  }
  return [c.length ? ` class="${c.join(" ")}"` : "", sty];
}
const CSS = ["", `@media (min-width:${BPS[0]}px){`, `@media (min-width:${BPS[1]}px){`]
  .map((p, i) => p + Object.entries(PROP).map(([k, css]) => `.cg-${k}{${css}:var(--${k}${i})}`).join("") + (p ? "}" : ""))
  .join("");

// ---------------- layout ----------------
const vkids = (s: LayoutState, id: string) => (folded(s, id) || s.ghost.has(id) ? [] : kids(s, id));
/**
 * A node drawn as a one-line tab with nothing under it: folded, dead, deleted, or staged below.
 * A tab never gets a column of its own: tabs stack in rows above their living siblings, so
 * no column is left empty under them.
 */
export const isTab = (s: LayoutState, id: string) => (folded(s, id) || s.ghost.has(id) || s.stg.includes(id)) && !vkids(s, id).length;
const living = (s: LayoutState, list: string[]) => list.filter((k) => !isTab(s, k));
/** How much width a node's subtree wants, in leaves: tabs stack, so they count only when there is nothing else. */
function weight(s: LayoutState, id: string): number {
  const k = living(s, vkids(s, id));
  return k.length ? k.reduce((a, c) => a + weight(s, c), 0) : 1;
}
/** Split n columns among weights, at least m each (callers guarantee ws.length * m <= n). */
export function spansN(ws: number[], n: number, m = 1): number[] {
  const free = n - m * ws.length;
  const W = ws.reduce((a, b) => a + b, 0), raw = ws.map((w) => m + (free * w) / W);
  const sp = raw.map((r) => Math.max(m, Math.floor(r)));
  let left = n - sp.reduce((a, b) => a + b, 0);
  const ord = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (let j = 0; left > 0; j++, left--) sp[ord[j % ord.length]![1]]!++;
  while (left < 0) {
    const i = sp.indexOf(Math.max(...sp));
    sp[i]!--;
    left++;
  }
  return sp;
}
const starts = (sp: number[]) => {
  let x = 1;
  return sp.map((n) => {
    const v = x;
    x += n;
    return v;
  });
};
const G12 = "display:grid;grid-template-columns:repeat(12,minmax(0,1fr));";
const SUB = "display:grid;grid-template-columns:subgrid;";
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const fr = (f: number) => {
  f = r3(Math.min(0.999, Math.max(0.001, f)));
  return `${f}fr ${r3(1 - f)}fr`;
};
const LINE = `1.5px solid ${K.line}`, TEAL = `3px solid ${C.branchBorder}`;
const isDead = (s: LayoutState, k: string) => s.st[k] === "d" || s.ghost.has(k);
const tick = (edge: "l" | "r", i: number) => `linear-gradient(${K.line},${K.line}) no-repeat ${edge === "l" ? "0" : "100%"} ${i ? 30 : 22}px / 8px 1.5px`;

/** A node off the active branch, in a block W[b] columns wide. */
function offBlock(s: LayoutState, id: string, P: Set<string>, W: Tri<number>): string {
  const ks = vkids(s, id);
  const top = `<div style="grid-column:1/-1;grid-row:1;padding:0 3px">${card(s, id, P)}</div>`;
  if (!ks.length) return top;
  const tight = W.map((w) => w < 2), nd = desc(s, id).length;
  const [nc, ns] = R({ dp: P3((b) => (tight[b] ? "block" : "none")) });
  const note = `<div${nc} style="${ns}grid-column:1/-1;grid-row:2;padding:2px 6px 0;font-size:11px;line-height:1.25;color:${K.mut};${FONT}">· ${nd} below</div>`;
  // tabs first, stacked down the rail at the block's whole width; then the living children,
  // side by side when each can have a full card's minimum, otherwise further down the rail
  const tabs = ks.filter((k) => isTab(s, k)), live = living(s, ks), m = tabs.length;
  const side = W.map((w, b) => !m && live.length * CFG.sib[b]! <= w);
  const liveSide = W.map((w, b) => live.length > 0 && live.length * CFG.sib[b]! <= w);
  const sp = W.map((w, b) => (liveSide[b] ? spansN(live.map((k) => weight(s, k)), w, CFG.sib[b]!) : null));
  const st = sp.map((a) => a && starts(a));
  const [sc, ss] = R({ gt: P3((b) => (side[b] ? "1fr 1fr" : "10px 1fr")), dp: P3((b) => (tight[b] ? "none" : "grid")) });
  const stub = `<div${sc} style="${ss}grid-column:1/-1;grid-row:2;height:10px"><div style="border-right:${LINE}"></div><div></div></div>`;
  const railCell = (k: string, row: number, i: number, cw: Tri<number>) => {
    const [gc, gs] = R({ dp: P3((b) => (tight[b] ? "none" : "grid")) });
    return `<div${gc} style="${gs}grid-column:1/-1;grid-row:${row};grid-template-columns:subgrid;align-self:start;align-content:start;margin-left:10px;border-left:${LINE};padding-left:8px;padding-top:${i ? 8 : 0}px;background:${tick("l", i)}"><div style="grid-column:1/-1;${SUB}">${offBlock(s, k, P, cw)}</div></div>`;
  };
  const tabCells = tabs.map((k, i) => railCell(k, 3 + i, i, W)).join("");
  const cells = live.map((k, i) => {
    const cw = P3((b) => (liveSide[b] ? sp[b]![i]! : W[b]));
    const [gc, gs] = R({
      gc: P3((b) => (liveSide[b] ? `${st[b]![i]}/${st[b]![i]! + sp[b]![i]!}` : "1/-1")),
      gr: P3((b) => String(liveSide[b] ? 3 + m : 3 + m + i)),
      dp: P3((b) => (tight[b] ? "none" : "grid")),
      ml: P3((b) => (liveSide[b] ? "0" : "10px")),
      bl: P3((b) => (liveSide[b] ? "0" : LINE)),
      pl: P3((b) => (liveSide[b] ? "0" : "8px")),
      pt: P3((b) => (liveSide[b] || !(i + m) ? "0" : "8px")),
      bg: P3((b) => (liveSide[b] ? "none" : tick("l", i + m))),
    });
    const [dc, ds] = R({ dp: P3((b) => (liveSide[b] ? "grid" : "none")) });
    const drop = s.ghost.has(k) ? `1.5px dashed ${K.red}` : LINE;
    // after tabs, the rail turns along the top of the first child to its drop
    const lt = i > 0 || m > 0 ? LINE : "0";
    const conn = `<div${dc} style="${ds}grid-column:1/-1;grid-template-columns:1fr 1fr;height:12px"><div style="border-top:${lt};border-right:${drop};${!i && m ? "margin-left:10px" : ""}"></div><div style="border-top:${i < live.length - 1 ? LINE : "0"}"></div></div>`;
    return `<div${gc} style="${gs}grid-template-columns:subgrid;align-self:start;align-content:start">${conn}<div style="grid-column:1/-1;${SUB}">${offBlock(s, k, P, cw)}</div></div>`;
  }).join("");
  return top + note + stub + tabCells + cells;
}

/** Whether a lane's siblings sit side by side (each with a full card's minimum, and no tabs above them) rather than hang off a rail. */
const laneSide = (s: LayoutState, list: string[], W: Tri<number>) => W.map((w, b) => !list.some((k) => isTab(s, k)) && list.length * CFG.sib[b]! <= w);

/** Siblings in a lane W[b] columns wide: tabs stacked down a rail first, then the living ones side by side when each gets the minimum, otherwise further down the rail. */
function laneBlock(s: LayoutState, list: string[], P: Set<string>, W: Tri<number>, edge: "l" | "r", before: Tri<boolean>, after: Tri<boolean>): string {
  const tabs = list.filter((k) => isTab(s, k)), live = living(s, list), m = tabs.length;
  const side = W.map((w, b) => live.length > 0 && live.length * CFG.sib[b]! <= w);
  const sp = W.map((w, b) => (side[b] ? spansN(live.map((k) => weight(s, k)), w, CFG.sib[b]!) : null));
  const st = sp.map((a) => a && starts(a));
  const bd = edge === "l" ? "border-left" : "border-right", pd = edge === "l" ? "padding-left" : "padding-right";
  const tabCells = tabs.map((k, i) =>
    `<div style="grid-column:1/-1;grid-row:${1 + i};${SUB}align-self:start;align-content:start;${bd}:${LINE};${pd}:8px;padding-top:${i ? 8 : 0}px;background:${tick(edge, i)}"><div style="grid-column:1/-1;${SUB}">${offBlock(s, k, P, W)}</div></div>`).join("");
  // with tabs above, the lane's line comes down the rail, so the living row joins the rail, not the lanes beside it
  const bef = P3((b) => (m ? edge === "l" : before[b])), aft = P3((b) => (m ? edge === "r" : after[b]));
  const bdk = edge === "l" ? "bl" : "br", pdk = edge === "l" ? "pl" : "pr";
  const cells = live.map((k, i) => {
    const cw = P3((b) => (side[b] ? sp[b]![i]! : W[b]));
    const [gc, gs] = R({
      gc: P3((b) => (side[b] ? `${st[b]![i]}/${st[b]![i]! + sp[b]![i]!}` : "1/-1")),
      gr: P3((b) => String(side[b] ? 1 + m : 1 + m + i)),
      pt: P3((b) => (side[b] || !(i + m) ? "0" : "8px")),
      [bdk]: P3((b) => (side[b] ? "0" : LINE)),
      [pdk]: P3((b) => (side[b] ? "0" : "8px")),
      bg: P3((b) => (side[b] ? "none" : tick(edge, i + m))),
    });
    const [dc, ds] = R({ dp: P3((b) => (side[b] ? "grid" : "none")) });
    const [lc, ls] = R({ bt: P3((b) => (i > 0 || bef[b] ? LINE : "0")) }), [rc, rs] = R({ bt: P3((b) => (i < live.length - 1 || aft[b] ? LINE : "0")) });
    const conn = `<div${dc} style="${ds}grid-column:1/-1;grid-template-columns:1fr 1fr;height:12px"><div${lc} style="${ls}border-right:${s.ghost.has(k) ? `1.5px dashed ${K.red}` : LINE}"></div><div${rc} style="${rs}"></div></div>`;
    return `<div${gc} style="${gs}${SUB}align-self:start;align-content:start">${conn}<div style="grid-column:1/-1;${SUB}">${offBlock(s, k, P, cw)}</div></div>`;
  }).join("");
  return tabCells + cells;
}

function chip(s: LayoutState, k: string) {
  const d = isDead(s, k), n = desc(s, k).length;
  return `<span style="display:inline-block;border:1px ${d ? "dashed" : "solid"} ${K.line};border-radius:4px;padding:0 5px;background:${d ? K.dead : K.white};color:${d ? K.mut : K.ink};white-space:nowrap">${k}${d ? " ✕" : ""}${n ? ` · ${n} below` : ""}</span>`;
}

type Lv = { lk: string[]; rk: string[]; dk: string[] };
type Gap = { L: number; R: number; D: number; lane: boolean };

function tree(s: LayoutState, P: Set<string>): string {
  const chain = [s.root];
  for (;;) {
    const a = vkids(s, chain[chain.length - 1]!).find((k) => P.has(k));
    if (!a) break;
    chain.push(a);
  }
  const k = chain.length - 1;
  const lv: Lv[] = chain.slice(0, k).map((n, i) => {
    const ks = vkids(s, n), ai = ks.indexOf(chain[i + 1]!);
    // the spine always sits at the left: every sibling goes in the right lane, in order. Dead
    // ones draw as tabs, so they stack at the top of that lane instead of taking a lane of their own.
    return { lk: [], rk: ks.filter((_, j) => j !== ai), dk: [] };
  });
  // how far down the chain a level's lanes reach: a lane's siblings stack, each as deep as its visible subtree
  const deep = (id: string): number => 1 + Math.max(0, ...vkids(s, id).map(deep));
  const reach = (i: number) => i + Math.max(...[lv[i]!.lk, lv[i]!.rk, lv[i]!.dk].map((l) => l.reduce((a, x) => a + deep(x), 0)));
  // the chain splits into segments: one ends at the deepest node with a lane beside it, and below that the spine takes the whole width again
  const segs: [number, number][] = [];
  for (let a = 0; ;) {
    let e = -1;
    for (let i = a; i < k && (e < 0 || i < e); i++) {
      const l = lv[i]!;
      if (l.lk.length + l.rk.length + l.dk.length) e = Math.max(e, reach(i));
    }
    if (e < 0 || e >= k) {
      segs.push([a, k]);
      break;
    }
    segs.push([a, e]);
    a = e;
  }
  type Geo = { g: Gap[]; S: number; x: number; blk: { st: number; w: number }[] };
  // where the spine's line sits, as a fraction of the whole width
  const mid = (G: Tri<Geo>) => P3((b) => (G[b].x - 1 + G[b].S / 2) / 12);
  // a stub that carries the line from one segment's spine to the next one's: down, across, down
  const jog = (p: Tri<number>, n: Tri<number>) => {
    const lo = P3((b) => Math.min(p[b], n[b])), hi = P3((b) => Math.max(p[b], n[b]));
    const [gc, gs] = R({ gt: P3((b) => `minmax(0,${r3(lo[b])}fr) minmax(0,${r3(hi[b] - lo[b])}fr) minmax(0,${r3(1 - hi[b])}fr)`) });
    const c = (r: (b: B) => boolean, t: (b: B) => boolean) => {
      const [cl, st] = R({ br: P3((b) => (r(b) ? TEAL : "0")), bt: P3((b) => (t(b) ? TEAL : "0")) });
      return `<div${cl} style="${st}"></div>`;
    };
    const no = () => false;
    return `<div${gc} style="${gs}grid-column:1/-1;grid-row:2;display:grid;grid-template-rows:6px 6px;height:12px">`
      + c((b) => p[b] <= n[b], no) + c((b) => p[b] > n[b], no) + c(no, no)
      + c((b) => p[b] >= n[b], no) + c((b) => p[b] < n[b], (b) => p[b] !== n[b]) + c(no, no) + `</div>`;
  };
  let prev: Tri<number> | null = null;
  const seg = (a: number, e: number): string => {
    // cut: the chain goes on below this segment, so its spine cells stretch to carry the line down past the lanes
    const cut = e < k;
    const G = P3((b): Geo => {
      const act = Math.min(12, CFG.act[b]!);
      // a lane of tabs alone needs only a tab's width; one with a living sibling needs a full card's
      const need = (list: string[]) => (!list.length ? 0 : living(s, list).length ? CFG.sib[b]! : CFG.tab[b]!);
      const g: Gap[] = lv.map((l, i) =>
        i < a || i >= e ? { L: 0, R: 0, D: 0, lane: false } : { L: need(l.lk), R: need(l.rk), D: l.dk.length ? 1 : 0, lane: true });
      let used = act + g.reduce((a, x) => a + x.L + x.R + x.D, 0);
      // not enough columns: the shallowest levels give up their lanes first
      for (let i = 0; i < g.length && used > 12; i++) {
        const x = g[i]!, n = x.L + x.R + x.D;
        if (n) {
          x.lane = false;
          x.L = x.R = x.D = 0;
          used -= n;
        }
      }
      // spare columns widen the most crowded lane, up to one spine width per living leaf under it; the rest go
      // to the spine. Tabs never widen a lane: they need only the one line they have.
      let slack = 12 - used;
      while (slack > 0) {
        let best: [Gap, "L" | "R"] | null = null, bv = -1;
        g.forEach((x, i) => {
          if (!x.lane) return;
          const crowd = (list: string[]) => living(s, list).reduce((a, k) => a + weight(s, k), 0);
          ([["L", crowd(lv[i]!.lk)], ["R", crowd(lv[i]!.rk)]] as const).forEach(([sd, c]) => {
            if (!c || x[sd] >= c * act) return;
            const v = c / x[sd];
            if (v > bv) {
              bv = v;
              best = [x, sd];
            }
          });
        });
        if (!best) break;
        const [bx, bs] = best as [Gap, "L" | "R"];
        bx[bs]++;
        slack--;
      }
      const S = act + slack, x = 1 + g.reduce((a, v) => a + v.L, 0);
      const blk: { st: number; w: number }[] = [];
      let lb = 0, rb = 0;
      for (let i = e; i >= a; i--) {
        if (i < e) {
          lb += g[i]!.L;
          rb += g[i]!.R + g[i]!.D;
        }
        blk[i] = { st: x - lb, w: S + lb + rb };
      }
      return { g, S, x, blk };
    });
    const top = (i: number) => `<div style="grid-column:1/-1;grid-row:1;padding:0 3px">${card(s, chain[i]!, P)}</div>`;
    const level = (i: number): string => {
      if (i === e) {
        return cut
          // the last node beside the lanes: its line runs on down to the next segment
          ? top(i) + `<div style="grid-column:1/-1;grid-row:2;display:grid;grid-template-columns:1fr 1fr"><div style="border-right:${TEAL}"></div><div></div></div>`
          : offBlock(s, chain[k]!, P, P3((b) => G[b].S));
      }
      const l = lv[i]!, nb = i + 1;
      const loc = (b: B, col: number) => col - G[b]!.blk[i]!.st + 1;
      const spine = P3((b) => `${loc(b, G[b]!.x)}/${loc(b, G[b]!.x) + G[b]!.S}`);
      const [cc, cs] = R({ gc: spine });
      // the card takes its whole block: nothing else sits in row 1, so it spans the spine plus every lane below it.
      // A segment below the first starts under a card drawn in the segment above, so it has only the stub.
      const head = i === a && prev ? "" : top(i);
      const stub = i === a && prev
        ? jog(prev, mid(G))
        : `<div${cc} style="${cs}grid-row:2;display:grid;grid-template-columns:1fr 1fr;height:12px"><div style="border-right:${TEAL}"></div><div></div></div>`;
      // cells in order: left lane, active child, right lane, dead lane
      const geo = P3((b) => {
        const z = G[b]!, g = z.g[i]!, a = loc(b, z.blk[nb]!.st);
        return [{ st: 1, w: g.L }, { st: a, w: z.blk[nb]!.w }, { st: a + z.blk[nb]!.w, w: g.R }, { st: a + z.blk[nb]!.w + g.R, w: g.D }];
      });
      const vis = P3((b) => geo[b].map((c) => c.w > 0));
      const first = P3((b) => vis[b].indexOf(true)), last = P3((b) => vis[b].lastIndexOf(true));
      const cell = (j: number, html: string, f: Tri<number>, drop: string, own?: boolean[], fill?: boolean) => {
        const [c1, s1] = R({ gc: P3((b) => (vis[b][j] ? `${geo[b][j]!.st}/${geo[b][j]!.st + geo[b][j]!.w}` : "1/2")), dp: P3((b) => (vis[b][j] ? "grid" : "none")) });
        const [c2, s2] = R({ gt: P3((b) => fr(f[b])), dp: P3((b) => (own && own[b] ? "none" : "grid")) });
        const [c3, s3] = R({ bt: P3((b) => (j > first[b] ? LINE : "0")) }), [c4, s4] = R({ bt: P3((b) => (j < last[b] ? LINE : "0")) });
        return `<div${c1} style="${s1}grid-row:3;grid-template-columns:subgrid;${fill ? "grid-template-rows:auto auto 1fr" : "align-self:start;align-content:start"}"><div${c2} style="${s2}grid-column:1/-1;height:12px"><div${c3} style="${s3}border-right:${drop}"></div><div${c4} style="${s4}"></div></div>${html}</div>`;
      };
      const wrap = (h: string) => `<div style="grid-column:1/-1;${SUB}">${h}</div>`;
      // in a cut segment the active child's block fills its cell, and its last row takes the spare height
      const fillWrap = (h: string) => `<div style="grid-column:1/-1;grid-row:3;${SUB}grid-template-rows:${nb === e ? "auto 1fr" : "auto auto 1fr"}">${h}</div>`;
      // a lane's drop lands on its rail when its siblings are stacked, otherwise on its centre
      const laneF = (list: string[], W: Tri<number>, edge: "l" | "r") => P3((b) => (laneSide(s, list, W)[b] ? 0.5 : edge === "l" ? 0.001 : 0.999));
      const LW = (j: "L" | "R") => P3((b) => Math.max(1, j === "L" ? G[b]!.g[i]!.L : G[b]!.g[i]!.R));
      let out = head + stub;
      if (l.lk.length) out += cell(0, wrap(laneBlock(s, l.lk, P, LW("L"), "r", P3((b) => 0 > first[b]), P3((b) => 0 < last[b]))), laneF(l.lk, LW("L"), "r"), LINE, laneSide(s, l.lk, LW("L")));
      // the strip: shown only in bands where this level gave up its lanes
      const sib = [...l.lk, ...l.rk, ...l.dk];
      let strip = "";
      if (sib.length) {
        const sl = P3((b) => {
          const a = G[b]!.x - G[b]!.blk[nb]!.st + 1;
          return `${a}/${a + G[b]!.S}`;
        });
        const [c5, s5] = R({ gc: sl, dp: P3((b) => (G[b]!.g[i]!.lane ? "none" : "flex")) });
        strip = `<div${c5} style="${s5}flex-wrap:wrap;gap:4px;align-items:center;margin:0 3px 8px;padding:4px 6px;border:1px dashed ${K.line};border-radius:6px;background:${K.strip};font-size:11px;color:${K.mut};${FONT}">Also here: ${sib.map((x) => chip(s, x)).join("")}</div>`;
      }
      const f = P3((b) => (G[b]!.x + G[b]!.S / 2 - G[b]!.blk[nb]!.st) / G[b]!.blk[nb]!.w);
      out += cell(1, strip + (cut ? fillWrap : wrap)(level(nb)), f, TEAL, undefined, cut);
      if (l.rk.length) out += cell(2, wrap(laneBlock(s, l.rk, P, LW("R"), "l", P3((b) => 2 > first[b]), P3((b) => 2 < last[b]))), laneF(l.rk, LW("R"), "l"), LINE, laneSide(s, l.rk, LW("R")));
      if (l.dk.length) out += cell(3, wrap(laneBlock(s, l.dk, P, [1, 1, 1], "l", P3((b) => 3 > first[b]), P3((b) => 3 < last[b]))), laneF(l.dk, [1, 1, 1], "l"), LINE, laneSide(s, l.dk, [1, 1, 1]));
      return out;
    };
    const html = level(a);
    prev = mid(G);
    return html;
  };
  if (segs.length === 1) return `<div class="cg-g12" style="${G12}">${seg(0, k)}</div>`;
  return `<div class="cg-g12" style="${G12}">${segs.map(([a, e]) => `<div style="grid-column:1/-1;${SUB}">${seg(a, e)}</div>`).join("")}</div>`;
}

/** The tree alone, for tests. */
export const renderTree = (s: LayoutState) => tree(s, pathSet(s));

function stageCard(s: LayoutState, id: string, P: Set<string>): string {
  return fullCard(s, id, look(s, id, P), P);
}

/** The whole drawing: one line of HTML, no blank lines. */
export function renderLayout(s: LayoutState): string {
  const P = pathSet(s);
  const path = [...P].reverse();
  const head = s.focus
    ? `<div style="font-size:12px;color:${K.mut};margin:0 0 12px">Focus <b style="color:${K.teal}">${s.focus}</b> · branch ${path.join(" → ")}</div>`
    : `<div style="font-size:12px;color:${K.red};background:${K.redbg};border-radius:4px;padding:6px 10px;margin:0 0 12px">No focus${s.prev ? ` (it was on ${s.prev})` : ""}. A prompt will be refused until the focus is moved.</div>`;
  const treeHtml = `<div style="overflow-x:auto;padding-bottom:6px">${tree(s, P)}</div>`;
  const stg = s.stg.filter((x) => !s.ghost.has(x));
  const stage = stg.length
    ? `<div style="margin-top:22px;border-top:2px solid ${K.amb};padding-top:10px"><div style="font-size:12px;font-weight:600;color:${K.amb};margin-bottom:8px">On stage</div><div style="${G12}gap:12px">${stg.map((id) => `<div style="grid-column:span ${12 / stg.length}">${stageCard(s, id, P)}</div>`).join("")}</div></div>`
    : "";
  return `<style>${CSS}${CARD_CSS}</style><div style="background:${K.panel};color:${K.ink};border-radius:8px;padding:14px;${FONT}">${head}${treeHtml}${stage}</div>`;
}
