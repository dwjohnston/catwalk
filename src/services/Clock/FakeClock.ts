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

import type { Clock } from "./Clock.ts";

/** A clock that starts at a fixed time and moves one second each time it is read. */
export class FakeClock implements Clock {
  constructor(private t = Date.parse("2026-12-08T00:00:00Z")) {}
  nowIso() {
    const s = new Date(this.t).toISOString();
    this.t += 1000;
    return s;
  }
  /** Doesn't wait: moves the clock on instead. */
  async sleep(ms: number) {
    this.t += ms;
  }
}
