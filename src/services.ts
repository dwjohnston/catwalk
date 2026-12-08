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

// The ports catwalk's logic depends on. Only src/cli.ts builds the real ones;
// tests pass fakes (test/fakes.ts). See HUMANS.md: no ambient non-determinism.

/** The filesystem. Every path is absolute. */
export interface Fs {
  /** The file's text, or undefined when it doesn't exist. */
  read(path: string): Promise<string | undefined>;
  /** Write the whole file, creating parent directories. A reader never sees half a file. */
  write(path: string, text: string): Promise<void>;
  /** Append to the file, creating it and its parent directories. */
  append(path: string, text: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  mkdirp(path: string): Promise<void>;
  /** Remove a file; no error when it is missing. */
  remove(path: string): Promise<void>;
  /** Names in a directory, sorted; empty when it doesn't exist. */
  list(path: string): Promise<string[]>;
  /** Size in bytes, or undefined when the file doesn't exist. */
  size(path: string): Promise<number | undefined>;
}

export interface Clock {
  /** The current time as an ISO 8601 string. */
  nowIso(): string;
}

/** Runs git. Resolves with the exit code and stdout; never rejects on a non-zero exit. */
export interface Git {
  run(cwd: string, args: string[]): Promise<{ code: number; stdout: string }>;
}

export type Services = {
  fs: Fs;
  clock: Clock;
  git: Git;
  /** Where catalog/<axis>/<value>.md lives (in the plugin). */
  catalogDir: string;
  config: Config;
};

export type Config = {
  /** The project to act on, when the host or the user names one (CATWALK_ROOT, CLAUDE_PROJECT_DIR). */
  projectDir?: string;
  /** The process's working directory. */
  cwd: string;
};

/** Where printed output goes. The hook passes its own to capture it. */
export type IO = { out: (s: string) => void; err: (s: string) => void };

/** A short, stable hash of a JSON value. Deterministic, so not banned. */
export function hash(value: unknown): string {
  return Bun.hash(JSON.stringify(value) ?? "").toString(16).padStart(16, "0");
}
