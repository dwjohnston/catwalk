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
// GET /?s=<name>      the page: a selector bar, then the snapshot's graph
// GET /api/snapshots  the snapshot names, sorted, as JSON
//
// The page sets body[data-ready="1"] once mermaid has drawn, for screenshots.
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { type Graph, newGraph } from "../../src/domain/graph/graph.ts";
import { esc, renderLayout } from "../../src/domain/layout/layout.ts";
import { layoutState } from "../../src/domain/view/view.ts";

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

function page(names: string[], current: string | undefined, body: string): string {
  const options = names.map((n) => `<option value="${esc(n)}"${n === current ? " selected" : ""}>${esc(n)}</option>`).join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${current ? `${esc(current)} · ` : ""}catwalk snapshots</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #f4f5f8; }
  .bar { position: sticky; top: 0; z-index: 10; display: flex; gap: 10px; align-items: center; padding: 8px 14px; background: #1b1f2a; color: #fff; font-size: 14px; }
  .bar select { font: inherit; padding: 3px 6px; min-width: 16em; max-width: 100%; }
  .bar .count { opacity: .7; font-size: 12px; }
  main { padding: 14px; }
  .msg { color: #555; } .err { color: #b00020; }
</style>
</head>
<body>
<nav class="bar">
  <label for="snap">Snapshot</label>
  <select id="snap" onchange="location.search = '?s=' + encodeURIComponent(this.value)">${options}</select>
  <span class="count">${names.length} saved</span>
</nav>
<main>${body}</main>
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
        const body = current
          ? await renderSnapshot(dir, current)
          : `<p class="msg">${asked ? `No snapshot "${esc(asked)}". ` : ""}No snapshots in ${esc(dir)}. Save one with <code>:snapshot</code>.</p>`;
        return new Response(page(names, current, body), { headers: { "content-type": "text/html; charset=utf-8" } });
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
