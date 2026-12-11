/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLiJUc2spc56txWuXQs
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
  async createExclusive(path: string, text: string) {
    if (this.files.has(path)) return false;
    this.files.set(path, text);
    return true;
  }
  async remove(path: string) {
    this.files.delete(path);
  }
}
