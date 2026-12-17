/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmBgf5SUUj8Wem9yKS
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import type { FileSystem } from "./FileSystem.ts";

/** An in-memory filesystem. A directory exists when a file is under it. */
export class FakeFileSystem implements FileSystem {
  readonly files = new Map<string, string>();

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
    if (this.files.has(path)) return true;
    const dir = path.endsWith("/") ? path : `${path}/`;
    for (const k of this.files.keys()) if (k.startsWith(dir)) return true;
    return false;
  }
  async remove(path: string) {
    this.files.delete(path);
  }
  async list(dir: string) {
    const prefix = dir.endsWith("/") ? dir : `${dir}/`;
    const names: string[] = [];
    for (const k of this.files.keys()) {
      const rest = k.startsWith(prefix) ? k.slice(prefix.length) : "";
      if (rest && !rest.includes("/")) names.push(rest);
    }
    return names.sort();
  }
}
