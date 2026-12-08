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

// Hand-rolled fakes for the services in src/services.ts.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Clock, Fs, Git, IO, Services } from "../src/services.ts";

/** An in-memory filesystem. Directories exist when created or when a file is under them. */
export class MemFs implements Fs {
  readonly files = new Map<string, string>();
  readonly dirs = new Set<string>();

  async read(path: string) {
    return this.files.get(path);
  }
  async write(path: string, text: string) {
    this.files.set(path, text);
  }
  async append(path: string, text: string) {
    this.files.set(path, (this.files.get(path) ?? "") + text);
  }
  async exists(path: string) {
    if (this.files.has(path) || this.dirs.has(path)) return true;
    const pre = path.endsWith("/") ? path : path + "/";
    for (const k of this.files.keys()) if (k.startsWith(pre)) return true;
    for (const d of this.dirs) if (d.startsWith(pre)) return true;
    return false;
  }
  async mkdirp(path: string) {
    this.dirs.add(path);
  }
  async remove(path: string) {
    this.files.delete(path);
  }
  async list(path: string) {
    const pre = path.endsWith("/") ? path : path + "/";
    const names = new Set<string>();
    for (const k of [...this.files.keys(), ...this.dirs]) if (k.startsWith(pre)) names.add(k.slice(pre.length).split("/")[0]!);
    names.delete("");
    return [...names].sort();
  }
  async size(path: string) {
    const t = this.files.get(path);
    return t === undefined ? undefined : Buffer.byteLength(t);
  }
  /** Copy a real directory tree in, e.g. the catalog. */
  async seed(from: string, to: string): Promise<void> {
    for (const e of await readdir(from, { withFileTypes: true })) {
      if (e.isDirectory()) await this.seed(join(from, e.name), join(to, e.name));
      else this.files.set(join(to, e.name), await readFile(join(from, e.name), "utf8"));
    }
  }
}

/** A clock that ticks one second each time it is read. */
export class FakeClock implements Clock {
  t = Date.parse("2026-12-08T00:00:00Z");
  nowIso() {
    const s = new Date(this.t).toISOString();
    this.t += 1000;
    return s;
  }
}

/** git that knows of no repository. */
export const noGit: Git = { run: async () => ({ code: 128, stdout: "" }) };

export const CATALOG = "/plugin/catalog";

export async function fakeServices(root: string): Promise<Services & { fs: MemFs }> {
  const fs = new MemFs();
  await fs.seed(join(import.meta.dir, "..", "catalog"), CATALOG);
  return { fs, clock: new FakeClock(), git: noGit, catalogDir: CATALOG, config: { projectDir: root, cwd: root } };
}

export function captureIO(): IO & { lines: string[] } {
  const lines: string[] = [];
  return { lines, out: (s) => void lines.push(s), err: (s) => void lines.push(s) };
}
