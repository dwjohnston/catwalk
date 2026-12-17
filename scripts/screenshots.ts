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
 * Screenshots every snapshot in the snapshot viewer, at the sizes and scroll
 * depths snapshot-viewer/screenshots.json lists for it (see snapshot-viewer/shots.ts),
 * into screenshots/layout/<snapshot>/<shot>.png. The PNGs are
 * committed, so a PR that changes the layout shows GitHub's image diff for them.
 *
 *   bun run screenshots                 the snapshot folder (snapshotDir, else .catwalk/snapshots)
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
import { defaultDir, startViewer } from "./snapshot-viewer/server.ts";
import { readShots, shotName } from "./snapshot-viewer/shots.ts";

const ROOT = resolve(import.meta.dir, "..");

const opts = new Command()
  .option("--dir <dir>", "snapshot folder (default: snapshotDir, else .catwalk/snapshots)")
  .option("--out <dir>", "output folder", "screenshots/layout")
  .parse()
  .opts<{ dir?: string; out: string }>();

const dir = opts.dir ? resolve(ROOT, opts.dir) : await defaultDir();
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
    const shots = await readShots(name);
    for (const shot of shots) {
      const ctx = await browser.newContext({
        viewport: { width: shot.width, height: shot.height },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
        colorScheme: "light",
        locale: "en-US",
        timezoneId: "UTC",
      });
      const page = await ctx.newPage();
      await page.goto(new URL(`/frame?s=${encodeURIComponent(name)}`, viewer.url).href);
      await page.waitForSelector('body[data-ready="1"]', { timeout: 60_000 });
      await page.addStyleTag({ content: CALM });
      await page.evaluate("document.fonts.ready.then(() => undefined)");
      const max = (await page.evaluate("document.documentElement.scrollHeight - innerHeight")) as number;
      if (shot.scroll > max) console.warn(`${name}: ${shotName(shot)} scrolls past the end (${max}px); the browser stops at the end`);
      await page.evaluate(`scrollTo(0, ${shot.scroll})`);
      await page.evaluate("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
      const file = join(out, name, `${shotName(shot)}.png`);
      await mkdir(join(out, name), { recursive: true });
      await page.screenshot({ path: file, animations: "disabled", caret: "hide" });
      written.add(file);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  await viewer.stop();
}

// Remove PNGs for snapshots or shots that are no longer listed.
for (const f of await readdir(out, { recursive: true })) {
  const path = join(out, f);
  if (path.endsWith(".png") && !written.has(path)) await rm(path);
}
for (const f of await readdir(out)) {
  const sub = join(out, f);
  if ((await readdir(sub).catch(() => ["file"])).length === 0) await rm(sub, { recursive: true });
}
console.log(`${written.size} screenshots in ${relative(ROOT, out)}`);
