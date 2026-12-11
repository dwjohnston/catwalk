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

// What the app depends on. Only src/cli.ts builds the real ones; tests pass fakes.
import type { Clock } from "../services/Clock/Clock.ts";
import type { FileSystem } from "../services/FileSystem/FileSystem.ts";
import type { Git } from "../services/Git/Git.ts";
import type { Random } from "../services/Random/Random.ts";
import type { Spawner } from "../services/Spawner/Spawner.ts";

export type Config = {
  /** The project to act on, when the host or the user names one (CATWALK_ROOT, CLAUDE_PROJECT_DIR). */
  projectDir?: string;
  /** The process's working directory. */
  cwd: string;
  /** How to run the catwalk CLI from a shell, e.g. `bun "/path/to/plugin/src/cli.ts"`. */
  cliCommand: string;
  /** In a background worker: the job it writes (CATWALK_JOB, CATWALK_CONVERSATION). */
  job?: { id: string; conversation: string };
  /** `--permission-mode` for every background worker (CATWALK_WORKER_PERMISSION_MODE). Unset: none. */
  workerPermissionMode?: string;
};

export type Deps = { fs: FileSystem; clock: Clock; git: Git; spawner: Spawner; random: Random; config: Config };

/** A short, stable hash of a JSON value. Deterministic, so not banned. */
export function hash(value: unknown): string {
  return Bun.hash(JSON.stringify(value) ?? "").toString(16).padStart(16, "0");
}
