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

// The git port. Resolves with the exit code and stdout, and never rejects on a non-zero exit.
export interface Git {
  run(cwd: string, args: string[]): Promise<{ code: number; stdout: string }>;
}
