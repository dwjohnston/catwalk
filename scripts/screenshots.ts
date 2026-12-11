#!/usr/bin/env bun
/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Supervising engineer: David Johnston
 *
 *
 * Humans: add your notes here
 *
 *
 */
/**
 * Screenshots every snapshot in the snapshot viewer, at each viewport and scroll
 * depth, into screenshots/layout/<snapshot>/<w>x<h>-<depth>.png. The PNGs are
 * committed, so a PR that changes the layout shows GitHub's image diff for them.
 *
 *   bun run screenshots                 the fixtures in scripts/snapshot-viewer/fixtures
 *   bun run screenshots --dir <dir>     another snapshot folder
 *   bun run screenshots --out <dir>     another output folder
 *
 * CI checks them in the pinned Playwright image (see .github/workflows/screenshots.yml),
 * because fonts differ between machines. `bun run screenshots:docker` runs the same.
 */
import { mkdir, readdir, rm } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { Command } from "commander";
import { chromium } from "playwright";
import { startViewer } from "./snapshot-viewer/server.ts";

const ROOT = resolve(import.meta.dir, "..");

/** One viewport per layout band: layout.ts switches at 900px and 1200px. */
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
] as const;

/** Where to scroll to, as a fraction of how far the page can scroll. */
const DEPTHS = [
  { name: "top", at: 0 },
  { name: "mid", at: 0.5 },
  { name: "end", at: 1 },
] as const;

const opts = new Command()
  .option("--dir <dir>", "snapshot folder", "scripts/snapshot-viewer/fixtures")
  .option("--out <dir>", "output folder", "screenshots/layout")
  .parse()
  .opts<{ dir: string; out: string }>();

const dir = resolve(ROOT, opts.dir);
const out = resolve(ROOT, opts.out);

const CALM = `*, *::before, *::after {
  animation: none !important; transition: none !important;
  caret-color: transparent !important; scroll-behavior: auto !important;
}`;

const viewer = await startViewer({ dir });
const browser = await chromium.launch();
const written = new Set<string>();
try {
  const names = (await (await fetch(new URL("/api/snapshots", viewer.url))).json()) as string[];
  for (const name of names) {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: vp,
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
        colorScheme: "light",
        locale: "en-US",
        timezoneId: "UTC",
      });
      const page = await ctx.newPage();
      await page.goto(new URL(`/?s=${encodeURIComponent(name)}`, viewer.url).href);
      await page.waitForSelector('body[data-ready="1"]', { timeout: 60_000 });
      await page.addStyleTag({ content: CALM });
      await page.evaluate("document.fonts.ready.then(() => undefined)");
      const max = (await page.evaluate("document.documentElement.scrollHeight - innerHeight")) as number;
      const seen = new Set<number>();
      for (const d of DEPTHS) {
        const y = Math.max(0, Math.round(max * d.at));
        if (seen.has(y)) continue;
        seen.add(y);
        await page.evaluate(`scrollTo(0, ${y})`);
        await page.evaluate("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
        const file = join(out, name, `${vp.width}x${vp.height}-${d.name}.png`);
        await mkdir(join(out, name), { recursive: true });
        await page.screenshot({ path: file, animations: "disabled", caret: "hide" });
        written.add(file);
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  await viewer.stop();
}

// Remove PNGs for snapshots, viewports or depths that are no longer taken.
for (const f of await readdir(out, { recursive: true })) {
  const path = join(out, f);
  if (path.endsWith(".png") && !written.has(path)) await rm(path);
}
for (const f of await readdir(out)) {
  const sub = join(out, f);
  if ((await readdir(sub).catch(() => ["file"])).length === 0) await rm(sub, { recursive: true });
}
console.log(`${written.size} screenshots in ${relative(ROOT, out)}`);
