/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmBgf5SUUj8Wem9yKS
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
import type { Modules } from "../services/Modules/Modules.ts";

export type Config = {
  /** The project to act on, when the host or the user names one (CATWALK_ROOT, CLAUDE_PROJECT_DIR). */
  projectDir?: string;
  /** The process's working directory. */
  cwd: string;
  /** The host session a shell command runs in, when the host says (CATWALK_SESSION, CLAUDE_CODE_SESSION_ID). */
  sessionId?: string;
  /** How to run the catwalk CLI from a shell, e.g. `bun "/path/to/plugin/src/cli.ts"`. */
  cliCommand: string;
};

export type Deps = { fs: FileSystem; clock: Clock; modules: Modules; config: Config };

/** A short, stable hash of a JSON value. Deterministic, so not banned. */
export function hash(value: unknown): string {
  return Bun.hash(JSON.stringify(value) ?? "").toString(16).padStart(16, "0");
}
