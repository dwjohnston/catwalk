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

// The process port: start a detached background worker, check on it, stop it.
// The real one is built in src/cli.ts.
export type SpawnRequest = {
  /** The program and its arguments, e.g. ["claude", "-p", …]. */
  argv: string[];
  cwd: string;
  /** Added to the environment the worker inherits. */
  env: Record<string, string>;
  /** stdout and stderr are appended to this file. */
  log: string;
};

export interface Spawner {
  /** Start the worker detached, so it outlives the hook. Resolves with its pid. */
  spawn(r: SpawnRequest): Promise<{ pid: number }>;
  /** Whether a process with this pid is still running. */
  alive(pid: number): Promise<boolean>;
  /** Stop the worker and anything it started. No error when it is already gone. */
  kill(pid: number): Promise<void>;
}
