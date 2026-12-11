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

import type { Modules } from "./Modules.ts";

/** Modules held in memory, by absolute path. */
export class FakeModules implements Modules {
  readonly modules = new Map<string, Record<string, unknown>>();

  async load(path: string) {
    return this.modules.get(path);
  }
}
