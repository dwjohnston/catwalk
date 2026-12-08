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

// The clock port. The real one is built in src/cli.ts.
export interface Clock {
  /** The current time as an ISO 8601 string. */
  nowIso(): string;
}
