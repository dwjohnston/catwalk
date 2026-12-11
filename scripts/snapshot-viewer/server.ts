/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// A debugging viewer for `:snapshot` copies. It re-renders each snapshot's
// graph.json with the current layout code, so a layout change shows at once.
//
//   bun scripts/snapshot-viewer/server.ts [--dir <snapshots>] [--port <n>]
//
// GET /?s=<name>&vp=<w>x<h>&d=<depth>
//                     the viewer: a bar to pick the snapshot, screen size and
//                     scroll depth, over an iframe of that size showing /frame
// GET /frame?s=<name> the snapshot's graph alone: what screenshots capture
// GET /api/snapshots  the snapshot names, sorted, as JSON
//
// /frame sets body[data-ready="1"] once mermaid has drawn, for screenshots.
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { type Graph, newGraph } from "../../src/domain/graph/graph.ts";
import { esc, renderLayout } from "../../src/domain/layout/layout.ts";
import { layoutState } from "../../src/domain/view/view.ts";
import { DEPTHS, VIEWPORTS } from "./presets.ts";

const ROOT = resolve(import.meta.dir, "../..");
const MERMAID = join(ROOT, "node_modules/mermaid/dist/mermaid.min.js");

/** `snapshotDir` from `.catwalk/catwalk.config.ts`, else `.catwalk/snapshots`. */
export async function defaultDir(root = ROOT): Promise<string> {
  const config = join(root, ".catwalk/catwalk.config.ts");
  let dir: string | undefined;
  if (await Bun.file(config).exists()) {
    const m = (await import(config)) as { default?: { snapshotDir?: string } };
    dir = m.default?.snapshotDir;
  }
  return resolve(root, dir ?? ".catwalk/snapshots");
}

/** Subdirectories of `dir` that hold a graph.json, sorted. */
export async function listSnapshots(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const names: string[] = [];
  for (const e of entries) {
    if (e.isDirectory() && (await Bun.file(join(dir, e.name, "graph.json")).exists())) names.push(e.name);
  }
  return names.sort();
}

async function renderSnapshot(dir: string, name: string): Promise<string> {
  try {
    // As openConv loads it: fields a snapshot predates take their defaults.
    const g: Graph = { ...newGraph(name), ...((await Bun.file(join(dir, name, "graph.json")).json()) as Graph) };
    const s = layoutState(g);
    return s ? renderLayout(s) : `<p class="msg">No replies in this snapshot.</p>`;
  } catch (e) {
    return `<p class="msg err">Couldn't render ${esc(name)}: ${esc((e as Error).message)}</p>`;
  }
}

const html = (body: string) => new Response(body, { headers: { "content-type": "text/html; charset=utf-8" } });

/** The graph alone, as it is screenshotted. */
function frame(body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { margin: 0; padding: 14px; font-family: system-ui, sans-serif; background: #f4f5f8; }
  .msg { color: #555; } .err { color: #b00020; }
</style>
</head>
<body>
${body}
<script src="/mermaid.js"></script>
<script>
  mermaid.initialize({ startOnLoad: false });
  mermaid.run({ querySelector: ".mermaid" }).catch(console.error).finally(async () => {
    await document.fonts.ready;
    document.body.dataset.ready = "1";
  });
</script>
</body>
</html>`;
}

/** The bar and the sized iframe. Its state lives in the URL, so a view can be linked. */
function viewer(names: string[], current: string | undefined): string {
  const options = names.map((n) => `<option value="${esc(n)}"${n === current ? " selected" : ""}>${esc(n)}</option>`).join("");
  const sizes = [...VIEWPORTS.map((v) => `${v.width}x${v.height}`), "fit"];
  const sizeButtons = sizes.map((v) => `<button data-vp="${v}">${v === "fit" ? "Fit window" : v.replace("x", "×")}</button>`).join("");
  const depthButtons = DEPTHS.map((d) => `<button data-d="${d.name}" data-at="${d.at}">${d.name}</button>`).join("");
  const src = current ? `/frame?s=${encodeURIComponent(current)}` : "about:blank";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${current ? `${esc(current)} · ` : ""}catwalk snapshots</title>
<style>
  html, body { margin: 0; height: 100%; }
  body { display: flex; flex-direction: column; font-family: system-ui, sans-serif; background: #565b66; }
  .bar { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; padding: 8px 14px; background: #1b1f2a; color: #fff; font-size: 13px; }
  .group { display: flex; gap: 4px; align-items: center; }
  .group > span { opacity: .7; margin-right: 4px; }
  select, button { font: inherit; padding: 3px 8px; border-radius: 4px; border: 1px solid #555; background: #2c3242; color: #fff; cursor: pointer; }
  button[aria-pressed="true"] { background: #2f7cf6; border-color: #2f7cf6; }
  .info { opacity: .7; font-size: 12px; margin-left: auto; font-variant-numeric: tabular-nums; }
  .stage { flex: 1; overflow: auto; padding: 16px; }
  iframe { display: block; margin: 0 auto; border: 0; background: #f4f5f8; box-shadow: 0 2px 12px #0006; }
  body.fit .stage { padding: 0; } body.fit iframe { width: 100%; height: 100%; box-shadow: none; }
</style>
</head>
<body>
<nav class="bar">
  <div class="group"><span>Snapshot</span><select id="snap">${options}</select></div>
  <div class="group" id="vps"><span>Screen</span>${sizeButtons}</div>
  <div class="group" id="depths"><span>Scroll</span>${depthButtons}</div>
  <span class="info" id="info"></span>
</nav>
<div class="stage"><iframe id="frame" src="${src}" title="snapshot"></iframe></div>
<script>
  const q = new URLSearchParams(location.search);
  const frame = document.getElementById("frame");
  const info = document.getElementById("info");
  let vp = q.get("vp") || ${JSON.stringify(sizes[0])};
  let d = q.get("d") || "top";

  const save = () => {
    q.set("vp", vp); q.set("d", d);
    history.replaceState(null, "", "?" + q);
  };
  const press = (group, attr, value) => {
    for (const b of document.querySelectorAll("#" + group + " button")) b.setAttribute("aria-pressed", String(b.dataset[attr] === value));
  };
  const win = () => frame.contentWindow;
  const ready = () => new Promise((resolve) => {
    const check = () => win()?.document?.body?.dataset.ready === "1" ? resolve() : requestAnimationFrame(check);
    check();
  });
  const showInfo = () => {
    const w = win(); if (!w?.document?.documentElement) return;
    const max = Math.max(0, w.document.documentElement.scrollHeight - w.innerHeight);
    info.textContent = w.innerWidth + "×" + w.innerHeight + " · scrolled " + Math.round(w.scrollY) + " of " + max + "px";
  };
  // As screenshots.ts does it: a fraction of how far the page can scroll.
  const scroll = async () => {
    await ready();
    const w = win();
    const at = Number(document.querySelector('#depths [data-d="' + d + '"]')?.dataset.at ?? 0);
    w.scrollTo(0, Math.round(Math.max(0, w.document.documentElement.scrollHeight - w.innerHeight) * at));
    showInfo();
  };
  const size = () => {
    document.body.classList.toggle("fit", vp === "fit");
    if (vp === "fit") { frame.style.width = frame.style.height = ""; }
    else { const [w, h] = vp.split("x"); frame.style.width = w + "px"; frame.style.height = h + "px"; }
    press("vps", "vp", vp);
  };

  document.getElementById("snap").onchange = (e) => { q.set("s", e.target.value); location.search = q; };
  document.getElementById("vps").onclick = (e) => { const v = e.target.dataset?.vp; if (v) { vp = v; save(); size(); requestAnimationFrame(scroll); } };
  document.getElementById("depths").onclick = (e) => { const v = e.target.dataset?.d; if (v) { d = v; save(); press("depths", "d", d); scroll(); } };
  frame.addEventListener("load", () => { win().addEventListener("scroll", showInfo); win().addEventListener("resize", showInfo); scroll(); });
  size(); press("depths", "d", d); save();
</script>
</body>
</html>`;
}

export async function startViewer(opts: { dir: string; port?: number }): Promise<{ url: string; stop(): Promise<void> }> {
  const dir = resolve(opts.dir);
  const server = Bun.serve({
    port: opts.port ?? 0,
    routes: {
      "/mermaid.js": () => new Response(Bun.file(MERMAID)),
      "/api/snapshots": async () => Response.json(await listSnapshots(dir)),
      "/": async (req) => {
        const names = await listSnapshots(dir);
        const asked = new URL(req.url).searchParams.get("s") ?? undefined;
        return html(viewer(names, asked && names.includes(asked) ? asked : names.at(-1)));
      },
      "/frame": async (req) => {
        const names = await listSnapshots(dir);
        const asked = new URL(req.url).searchParams.get("s") ?? "";
        const body = names.includes(asked)
          ? await renderSnapshot(dir, asked)
          : `<p class="msg">No snapshot "${esc(asked)}" in ${esc(dir)}. Save one with <code>:snapshot</code>.</p>`;
        return html(frame(body));
      },
    },
    fetch: () => new Response("Not found", { status: 404 }),
  });
  return { url: server.url.href, stop: () => server.stop(true) };
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);
  const opt = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const dir = opt("--dir") ?? (await defaultDir());
  const { url } = await startViewer({ dir, port: Number(opt("--port") ?? 3737) });
  console.log(`catwalk snapshot viewer: ${url} (snapshots in ${dir})`);
}
