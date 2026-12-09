/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLiJUc2spc56txWuXQs
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

import type { Random } from "./Random.ts";

/** UUIDs counting up from 00000000-0000-4000-8000-000000000001. */
export class FakeRandom implements Random {
  private n = 0;
  uuid() {
    return `00000000-0000-4000-8000-${String(++this.n).padStart(12, "0")}`;
  }
}
