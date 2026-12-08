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

import { graphColours } from "./palette.ts";

// The conversation graph as static HTML with inline styles, ported from the
// approved layout prototype ("Conversation graph layout, iteration 4"), in
// the Night Strut colours (palette.ts) in place of the prototype's.
//
// - One 12-column grid for the whole graph. Every block below the root is a
//   subgrid, so every node spans whole root columns, but each block keeps its own
//   rows and a tall card doesn't push its cousins down.
// - The active branch (root to focus) is a spine at the left edge: every node on
//   it spans the same columns, at least the active width for the band.
// - Each level's living siblings get a lane of whole columns to the spine's
//   right, in order; dead siblings get a one-column lane at the far right.
// - If the lanes don't all fit, the shallowest levels give theirs up first and
//   list their siblings in an "Also here" strip.
// - Spare columns widen the most crowded lane, up to one spine width per
//   sibling. Anything left over widens the spine.
// - Off the active branch, children sit side by side when each can have a
//   column, and otherwise stack down a rail. A node in a block under two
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
  /** The text inside each card or section box: already-escaped HTML. */
  text: Record<string, string>;
  /** Full HTML for a staged node, shown "On stage". */
  full: Record<string, string>;
};
export type SecSpec = { id: string; s?: SecSpec[] };

/** Columns of 12 the active branch takes, and the sibling lane minimum, per band. */
export const CFG = { act: [8, 6, 5], sib: [1, 1, 1] };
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

// ---------------- palette: the drawing sits on its own Night Strut panel (palette.ts) ----------------
// The keys keep the prototype's names, so this file still reads against it: `teal` is the focus colour, `amb` the stage colour, `white` a card.
const C = graphColours;
const K = { ink: C.ink, mut: C.muted, line: C.line, teal: C.focus, tint: C.focusTint, stay: C.stayTint, amb: C.stage, ambbg: C.stageTint, dead: C.dead, red: C.deleted, redbg: C.deletedTint, white: C.card, strip: C.strip, panel: C.panel };
const FONT = "font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Inter,system-ui,sans-serif;";
const pill = (t: string, bg: string, fg: string) => `<span style="display:inline-block;padding:0 6px;border-radius:9px;background:${bg};color:${fg};font-size:11px;font-weight:600;line-height:18px;white-space:nowrap">${t}</span>`;
const txt = (s: LayoutState, id: string) => (s.text[id] ? `<div style="font-weight:400;margin-top:4px;overflow-wrap:anywhere">${s.text[id]}</div>` : "");
const label = (id: string) => `<a href="#${id}" style="color:inherit;text-decoration:none">${id}</a>`;

function badges(s: LayoutState, id: string) {
  let b = "";
  if (s.focus === id) b += pill("* focus", K.teal, K.white);
  if (s.stay === id) b += pill("= stayed", K.teal, K.white);
  if (s.stg.includes(id)) b += pill("◆ staged", K.amb, K.white);
  if (s.prev === id && s.focus !== id) b += pill("was *", K.white, K.teal).replace(`background:${K.white}`, `background:${K.white};border:1px dashed ${K.teal}`);
  return b;
}
function hiddenNote(s: LayoutState, id: string) {
  const d = desc(s, id);
  let t = d.length ? `${d.length} hidden` : "";
  const onStage = d.filter((x) => s.stg.includes(x));
  if (onStage.length) t += (t ? " · " : "") + onStage.join(", ") + " on stage";
  if (s.focus && d.includes(s.focus)) t += " · focus on stage";
  if (!s.focus && s.prev && d.includes(s.prev)) t += ` · focus was on ${s.prev}`;
  return t;
}

// ---------------- sections ----------------
function secBox(s: LayoutState, full: string, o: SecSpec, P: Set<string>): string {
  const k = s.st[full] ?? "", f = s.focus === full, on = P.has(full), stg = s.stg.includes(full), stay = s.stay === full;
  const head = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600;font-size:12px">`;
  if (k === "x") return `<div style="margin-top:6px;border:1px dashed ${K.red};border-radius:4px;padding:3px 8px;color:${K.red};background:${K.redbg};font-size:12px">− ${full} · deleted</div>`;
  if (k === "d") return `<div style="margin-top:6px;border:1px dashed ${K.line};border-radius:4px;padding:3px 8px;color:${K.mut};background:${K.dead};font-size:12px">✕ ${full} · dead end</div>`;
  const border = f || stay ? `3px solid ${K.teal}` : stg ? `2px solid ${K.amb}` : on ? `1.5px solid ${K.teal}` : `1px solid ${K.line}`;
  const bg = stay ? K.stay : f ? K.tint : stg ? K.ambbg : K.white;
  if (k === "c") {
    const n = allSecIds(s).filter((x) => x.startsWith(full + ".")).length;
    return `<div style="margin-top:6px;border:${border};border-style:${f ? "solid" : "dashed"};border-radius:4px;padding:3px 8px;background:${bg};font-size:12px">${head}<span>▸ ${full}</span>${badges(s, full)}<span style="font-weight:400;color:${K.mut}">${n ? `${n} hidden` : "folded"}</span></div>${txt(s, full)}</div>`;
  }
  const inner = (o.s ?? []).map((c) => secBox(s, `${full}.${c.id}`, c, P)).join("");
  return `<div style="margin-top:6px;border:${border};border-radius:4px;padding:4px 8px 6px;background:${bg}">${head}<span>${full}</span>${badges(s, full)}</div>${txt(s, full)}${inner}</div>`;
}

// ---------------- cards ----------------
function card(s: LayoutState, id: string, P: Set<string>): string {
  const k = s.st[id] ?? "", f = s.focus === id, on = P.has(id), stg = s.stg.includes(id), stay = s.stay === id, prev = s.prev === id && !f;
  const base = `box-sizing:border-box;width:100%;margin:0 auto;border-radius:6px;color:${K.ink};${FONT}font-size:13px;line-height:1.35;`;
  const head = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600">`;
  if (s.ghost.has(id)) return `<div style="${base}border:1.5px dashed ${K.red};background:${K.redbg};color:${K.red};padding:3px 8px">− ${id} · deleted</div>`;
  if (stg) return `<div style="${base}border:2px dashed ${K.amb};background:${K.ambbg};padding:3px 8px">${head}<span>⤓ ${label(id)}</span>${f ? pill("* focus", K.teal, K.white) : ""}<span style="font-weight:400;color:${K.mut}">on stage, below</span></div></div>`;
  if (k === "d") {
    const t = hiddenNote(s, id);
    return `<div style="${base}border:1.5px dashed ${K.line};background:${K.dead};color:${K.mut};padding:3px 5px;white-space:nowrap;overflow:hidden;text-overflow:clip" title="${id} · dead end">${label(id)}&nbsp;✕ <span style="font-size:11px">dead end</span>${t ? `<div style="font-size:11px;white-space:normal">${t}</div>` : ""}</div>`;
  }
  if (k === "c") {
    const t = hiddenNote(s, id);
    const border = f || stay ? `3px solid ${K.teal}` : prev ? `2px dashed ${K.teal}` : on ? `1.5px dashed ${K.teal}` : `1.5px dashed ${K.ink}`;
    return `<div style="${base}border:${border};background:${stay ? K.stay : on ? K.tint : K.white};padding:4px 8px">${head}<span>▸ ${label(id)}</span>${badges(s, id)}</div>${t ? `<div style="font-size:11px;color:${K.mut}">${t}</div>` : ""}${txt(s, id)}</div>`;
  }
  const border = f || stay ? `3px solid ${K.teal}` : prev ? `2px dashed ${K.teal}` : on ? `1.5px solid ${K.teal}` : `1.5px solid ${K.ink}`;
  const bg = stay ? K.stay : on ? K.tint : K.white;
  const secs = s.secs[id];
  const body = txt(s, id) + (secs ? secs.map((c) => secBox(s, `${id}.${c.id}`, c, P)).join("") : "");
  return `<div style="${base}border:${border};background:${bg};padding:6px 8px 8px">${head}<span>${label(id)}</span>${badges(s, id)}</div>${body}</div>`;
}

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
function weight(s: LayoutState, id: string): number {
  if (s.ghost.has(id) || s.st[id] === "d") return 0.6;
  const k = vkids(s, id);
  return k.length ? k.reduce((a, c) => a + weight(s, c), 0) : 1;
}
/** Split n columns among weights, at least 1 each (callers guarantee ws.length <= n). */
function spansN(ws: number[], n: number): number[] {
  const W = ws.reduce((a, b) => a + b, 0), raw = ws.map((w) => (n * w) / W);
  const sp = raw.map((r) => Math.max(1, Math.floor(r)));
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
const LINE = `1.5px solid ${K.line}`, TEAL = `3px solid ${K.teal}`;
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
  const side = W.map((w) => ks.length <= w);
  const sp = W.map((w, b) => (side[b] ? spansN(ks.map((k) => weight(s, k)), w) : null));
  const st = sp.map((a) => a && starts(a));
  const [sc, ss] = R({ gt: P3((b) => (side[b] ? "1fr 1fr" : "10px 1fr")), dp: P3((b) => (tight[b] ? "none" : "grid")) });
  const stub = `<div${sc} style="${ss}grid-column:1/-1;grid-row:2;height:10px"><div style="border-right:${LINE}"></div><div></div></div>`;
  const cells = ks.map((k, i) => {
    const cw = P3((b) => (side[b] ? sp[b]![i]! : W[b]));
    const [gc, gs] = R({
      gc: P3((b) => (side[b] ? `${st[b]![i]}/${st[b]![i]! + sp[b]![i]!}` : "1/-1")),
      gr: P3((b) => String(side[b] ? 3 : 3 + i)),
      dp: P3((b) => (tight[b] ? "none" : "grid")),
      ml: P3((b) => (side[b] ? "0" : "10px")),
      bl: P3((b) => (side[b] ? "0" : LINE)),
      pl: P3((b) => (side[b] ? "0" : "8px")),
      pt: P3((b) => (side[b] || !i ? "0" : "8px")),
      bg: P3((b) => (side[b] ? "none" : tick("l", i))),
    });
    const [dc, ds] = R({ dp: P3((b) => (side[b] ? "grid" : "none")) });
    const drop = s.ghost.has(k) ? `1.5px dashed ${K.red}` : LINE;
    const conn = `<div${dc} style="${ds}grid-column:1/-1;grid-template-columns:1fr 1fr;height:12px"><div style="border-top:${i > 0 ? LINE : "0"};border-right:${drop}"></div><div style="border-top:${i < ks.length - 1 ? LINE : "0"}"></div></div>`;
    return `<div${gc} style="${gs}grid-template-columns:subgrid;align-self:start;align-content:start">${conn}<div style="grid-column:1/-1;${SUB}">${offBlock(s, k, P, cw)}</div></div>`;
  }).join("");
  return top + note + stub + cells;
}

const laneSide = (list: string[], W: Tri<number>) => W.map((w, b) => list.length * CFG.sib[b]! <= w);

/** Siblings in a lane W[b] columns wide: side by side when each gets the minimum, otherwise stacked down a rail. */
function laneBlock(s: LayoutState, list: string[], P: Set<string>, W: Tri<number>, edge: "l" | "r", before: Tri<boolean>, after: Tri<boolean>): string {
  const side = laneSide(list, W);
  const sp = W.map((w, b) => (side[b] ? spansN(list.map((k) => weight(s, k)), w) : null));
  const st = sp.map((a) => a && starts(a));
  const bd = edge === "l" ? "bl" : "br", pd = edge === "l" ? "pl" : "pr";
  return list.map((k, i) => {
    const cw = P3((b) => (side[b] ? sp[b]![i]! : W[b]));
    const [gc, gs] = R({
      gc: P3((b) => (side[b] ? `${st[b]![i]}/${st[b]![i]! + sp[b]![i]!}` : "1/-1")),
      gr: P3((b) => String(side[b] ? 1 : 1 + i)),
      pt: P3((b) => (side[b] || !i ? "0" : "8px")),
      [bd]: P3((b) => (side[b] ? "0" : LINE)),
      [pd]: P3((b) => (side[b] ? "0" : "8px")),
      bg: P3((b) => (side[b] ? "none" : tick(edge, i))),
    });
    const [dc, ds] = R({ dp: P3((b) => (side[b] ? "grid" : "none")) });
    const [lc, ls] = R({ bt: P3((b) => (i > 0 || before[b] ? LINE : "0")) }), [rc, rs] = R({ bt: P3((b) => (i < list.length - 1 || after[b] ? LINE : "0")) });
    const conn = `<div${dc} style="${ds}grid-column:1/-1;grid-template-columns:1fr 1fr;height:12px"><div${lc} style="${ls}border-right:${s.ghost.has(k) ? `1.5px dashed ${K.red}` : LINE}"></div><div${rc} style="${rs}"></div></div>`;
    return `<div${gc} style="${gs}${SUB}align-self:start;align-content:start">${conn}<div style="grid-column:1/-1;${SUB}">${offBlock(s, k, P, cw)}</div></div>`;
  }).join("");
}

function chip(s: LayoutState, k: string) {
  const d = isDead(s, k), n = desc(s, k).length;
  return `<span style="display:inline-block;border:1px ${d ? "dashed" : "solid"} ${K.line};border-radius:4px;padding:0 5px;background:${d ? K.dead : K.white};color:${d ? K.mut : K.ink};white-space:nowrap">${k}${d ? " ✕" : ""}${n ? ` · ${n} below` : ""}</span>`;
}

type Lv = { lk: string[]; rk: string[]; dk: string[] };
type Gap = { L: number; R: number; D: number; lane: boolean };

function tree(s: LayoutState, P: Set<string>): string {
  // the active chain: root down to the deepest visible node on the focus's branch
  const chain = [s.root];
  for (;;) {
    const a = vkids(s, chain[chain.length - 1]!).find((k) => P.has(k));
    if (!a) break;
    chain.push(a);
  }
  const k = chain.length - 1;
  const lv: Lv[] = chain.slice(0, k).map((n, i) => {
    const ks = vkids(s, n), ai = ks.indexOf(chain[i + 1]!);
    // the spine always sits at the left: every living sibling goes in the right lane, in order
    return { lk: [], rk: ks.filter((x, j) => j !== ai && !isDead(s, x)), dk: ks.filter((x, j) => j !== ai && isDead(s, x)) };
  });
  const G = P3((b) => {
    const act = Math.min(12, CFG.act[b]!), mn = CFG.sib[b]!;
    const g: Gap[] = lv.map((l) => ({ L: l.lk.length ? mn : 0, R: l.rk.length ? mn : 0, D: l.dk.length ? 1 : 0, lane: true }));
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
    // spare columns widen the most crowded lane, up to one spine width per sibling; the rest go to the spine
    let slack = 12 - used;
    while (slack > 0) {
      let best: [Gap, "L" | "R"] | null = null, bv = -1;
      g.forEach((x, i) => {
        if (!x.lane) return;
        ([["L", lv[i]!.lk.length], ["R", lv[i]!.rk.length]] as const).forEach(([sd, c]) => {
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
    for (let i = k; i >= 0; i--) {
      if (i < k) {
        lb += g[i]!.L;
        rb += g[i]!.R + g[i]!.D;
      }
      blk[i] = { st: x - lb, w: S + lb + rb };
    }
    return { g, S, x, blk };
  });
  const level = (i: number): string => {
    if (i === k) return offBlock(s, chain[k]!, P, P3((b) => G[b].S));
    const l = lv[i]!, nb = i + 1;
    const loc = (b: B, col: number) => col - G[b]!.blk[i]!.st + 1;
    const spine = P3((b) => `${loc(b, G[b]!.x)}/${loc(b, G[b]!.x) + G[b]!.S}`);
    const [cc, cs] = R({ gc: spine });
    const top = `<div${cc} style="${cs}grid-row:1;padding:0 3px">${card(s, chain[i]!, P)}</div>`;
    const stub = `<div${cc} style="${cs}grid-row:2;display:grid;grid-template-columns:1fr 1fr;height:12px"><div style="border-right:${TEAL}"></div><div></div></div>`;
    // cells in order: left lane, active child, right lane, dead lane
    const geo = P3((b) => {
      const z = G[b]!, g = z.g[i]!, a = loc(b, z.blk[nb]!.st);
      return [{ st: 1, w: g.L }, { st: a, w: z.blk[nb]!.w }, { st: a + z.blk[nb]!.w, w: g.R }, { st: a + z.blk[nb]!.w + g.R, w: g.D }];
    });
    const vis = P3((b) => geo[b].map((c) => c.w > 0));
    const first = P3((b) => vis[b].indexOf(true)), last = P3((b) => vis[b].lastIndexOf(true));
    const cell = (j: number, html: string, f: Tri<number>, drop: string, own?: boolean[]) => {
      const [c1, s1] = R({ gc: P3((b) => (vis[b][j] ? `${geo[b][j]!.st}/${geo[b][j]!.st + geo[b][j]!.w}` : "1/2")), dp: P3((b) => (vis[b][j] ? "grid" : "none")) });
      const [c2, s2] = R({ gt: P3((b) => fr(f[b])), dp: P3((b) => (own && own[b] ? "none" : "grid")) });
      const [c3, s3] = R({ bt: P3((b) => (j > first[b] ? LINE : "0")) }), [c4, s4] = R({ bt: P3((b) => (j < last[b] ? LINE : "0")) });
      return `<div${c1} style="${s1}grid-row:3;grid-template-columns:subgrid;align-self:start;align-content:start"><div${c2} style="${s2}grid-column:1/-1;height:12px"><div${c3} style="${s3}border-right:${drop}"></div><div${c4} style="${s4}"></div></div>${html}</div>`;
    };
    const wrap = (h: string) => `<div style="grid-column:1/-1;${SUB}">${h}</div>`;
    // a lane's drop lands on its rail when its siblings are stacked, otherwise on its centre
    const laneF = (list: string[], W: Tri<number>, edge: "l" | "r") => P3((b) => (laneSide(list, W)[b] ? 0.5 : edge === "l" ? 0.001 : 0.999));
    const LW = (j: "L" | "R") => P3((b) => Math.max(1, j === "L" ? G[b]!.g[i]!.L : G[b]!.g[i]!.R));
    let out = top + stub;
    if (l.lk.length) out += cell(0, wrap(laneBlock(s, l.lk, P, LW("L"), "r", P3((b) => 0 > first[b]), P3((b) => 0 < last[b]))), laneF(l.lk, LW("L"), "r"), LINE, laneSide(l.lk, LW("L")));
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
    out += cell(1, strip + wrap(level(nb)), f, TEAL);
    if (l.rk.length) out += cell(2, wrap(laneBlock(s, l.rk, P, LW("R"), "l", P3((b) => 2 > first[b]), P3((b) => 2 < last[b]))), laneF(l.rk, LW("R"), "l"), LINE, laneSide(l.rk, LW("R")));
    if (l.dk.length) out += cell(3, wrap(laneBlock(s, l.dk, P, [1, 1, 1], "l", P3((b) => 3 > first[b]), P3((b) => 3 < last[b]))), laneF(l.dk, [1, 1, 1], "l"), LINE, laneSide(l.dk, [1, 1, 1]));
    return out;
  };
  return `<div class="cg-g12" style="${G12}">${level(0)}</div>`;
}

/** The tree alone, for comparing with the prototype in tests. */
export const renderTree = (s: LayoutState) => tree(s, pathSet(s));

function stageCard(s: LayoutState, id: string): string {
  const f = s.focus === id;
  const ring = f ? `box-shadow:0 0 0 3px ${K.teal};` : "";
  const head = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600">`;
  return `<div style="box-sizing:border-box;border:3px solid ${K.amb};border-radius:6px;background:${K.white};padding:8px 10px;color:${K.ink};${FONT}font-size:13px;${ring}">${head}<span>${label(id)}</span>${badges(s, id)}</div><div style="overflow-wrap:anywhere">${s.full[id] ?? ""}</div></div>`;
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
    ? `<div style="margin-top:22px;border-top:2px solid ${K.amb};padding-top:10px"><div style="font-size:12px;font-weight:600;color:${K.amb};margin-bottom:8px">On stage</div><div style="${G12}gap:12px">${stg.map((id) => `<div style="grid-column:span ${12 / stg.length}">${stageCard(s, id)}</div>`).join("")}</div></div>`
    : "";
  return `<style>${CSS}</style><div style="background:${K.panel};color:${K.ink};border-radius:8px;padding:14px;${FONT}">${head}${treeHtml}${stage}</div>`;
}
