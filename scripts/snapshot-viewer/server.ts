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
// GET /?s=<name>&shot=<w>x<h>-y<scroll>
//                     the viewer: a bar to pick the snapshot and one of its
//                     screenshots (from screenshots.json), over an iframe
//                     of that size scrolled to that depth, showing /frame
// GET /frame?s=<name> the snapshot's graph alone: what screenshots capture
// GET /api/snapshots  the snapshot names, sorted, as JSON
//
// /frame sets body[data-ready="1"] once mermaid has drawn, for screenshots.
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { type Graph, newGraph } from "../../src/domain/graph/graph.ts";
import { esc, renderLayout } from "../../src/domain/layout/layout.ts";
import { layoutState } from "../../src/domain/view/view.ts";
import { type Shot, readShots, shotName } from "./shots.ts";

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
function viewer(names: string[], current: string | undefined, shots: Shot[], shotsError?: string): string {
  const options = names.map((n) => `<option value="${esc(n)}"${n === current ? " selected" : ""}>${esc(n)}</option>`).join("");
  const label = (s: Shot) => `${s.fit ? "Fit window" : `${s.width}×${s.height}`} ↓${s.scroll}`;
  const shotButtons = shots
    .map((s) => `<button data-shot="${shotName(s)}" data-w="${s.width}" data-h="${s.height}" data-y="${s.scroll}"${s.fit ? " data-fit" : ""}>${label(s)}</button>`)
    .join("");
  const none = shotsError ? `<em class="err">${esc(shotsError)}</em>` : "";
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
  .bar em { opacity: .7; } .bar .err { color: #ff8a8a; opacity: 1; }
  .info { opacity: .7; font-size: 12px; margin-left: auto; font-variant-numeric: tabular-nums; }
  .stage { flex: 1; overflow: auto; padding: 16px; }
  iframe { display: block; margin: 0 auto; border: 0; background: #f4f5f8; box-shadow: 0 2px 12px #0006; }
  body.fit .stage { padding: 0; } body.fit iframe { width: 100%; height: 100%; box-shadow: none; }
</style>
</head>
<body>
<nav class="bar">
  <div class="group"><span>Snapshot</span><select id="snap">${options}</select></div>
  <div class="group" id="shots"><span>Screenshot</span>${shotButtons}${none}</div>
  <span class="info" id="info"></span>
  <button id="copy" title="Copy the frame's current size and scroll as a screenshots.json entry">Copy entry</button>
</nav>
<div class="stage"><iframe id="frame" src="${src}" title="snapshot"></iframe></div>
<script>
  const q = new URLSearchParams(location.search);
  const frame = document.getElementById("frame");
  const info = document.getElementById("info");
  const buttons = [...document.querySelectorAll("#shots button")];
  let shot = buttons.find((b) => b.dataset.shot === q.get("shot")) ?? buttons[0];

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
  const apply = async () => {
    if (!shot) return;
    const fit = "fit" in shot.dataset;
    document.body.classList.toggle("fit", fit);
    frame.style.width = fit ? "" : shot.dataset.w + "px";
    frame.style.height = fit ? "" : shot.dataset.h + "px";
    for (const b of buttons) b.setAttribute("aria-pressed", String(b === shot));
    q.set("shot", shot.dataset.shot);
    history.replaceState(null, "", "?" + q);
    await new Promise(requestAnimationFrame);
    await ready();
    win().scrollTo(0, Number(shot.dataset.y));
    showInfo();
  };

  // The frame as it is now, scrolled by hand or not, as a line for screenshots.json.
  const copy = document.getElementById("copy");
  copy.onclick = async () => {
    const w = win();
    const entry = '{ "width": ' + w.innerWidth + ', "height": ' + w.innerHeight + ', "scroll": ' + Math.round(w.scrollY) + " },";
    await navigator.clipboard.writeText(entry).then(() => (copy.textContent = "Copied"), () => prompt("Copy this entry:", entry));
    setTimeout(() => (copy.textContent = "Copy entry"), 1200);
  };
  document.getElementById("snap").onchange = (e) => { const p = new URLSearchParams({ s: e.target.value }); location.search = p; };
  document.getElementById("shots").onclick = (e) => { const b = e.target.closest("button"); if (b) { shot = b; apply(); } };
  frame.addEventListener("load", () => { win().addEventListener("scroll", showInfo); win().addEventListener("resize", showInfo); apply(); });
  apply();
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
        const current = asked && names.includes(asked) ? asked : names.at(-1);
        let shots: Shot[] = [];
        let error: string | undefined;
        if (current) {
          try {
            shots = await readShots(current);
          } catch (e) {
            error = (e as Error).message;
          }
        }
        return html(viewer(names, current, shots, error));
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
