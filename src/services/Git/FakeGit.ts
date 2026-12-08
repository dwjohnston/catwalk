/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import type { Git } from "./Git.ts";

/**
 * A git with one repository at `top`, whose dirty files are listed in `dirty`
 * (paths relative to `top`). With no `top`, it knows of no repository.
 */
export class FakeGit implements Git {
  readonly dirty = new Set<string>();
  constructor(readonly top?: string) {}

  async run(cwd: string, args: string[]) {
    if (!this.top || !(cwd === this.top || cwd.startsWith(`${this.top}/`))) return { code: 128, stdout: "" };
    if (args[0] === "rev-parse") return { code: 0, stdout: `${this.top}\n` };
    if (args[0] === "status") {
      const file = args[args.length - 1] ?? "";
      const rel = file.startsWith(`${this.top}/`) ? file.slice(this.top.length + 1) : file;
      return { code: 0, stdout: this.dirty.has(rel) ? ` M ${rel}\n` : "" };
    }
    return { code: 0, stdout: "" };
  }
}
