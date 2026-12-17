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

// The filesystem port. Every path is absolute. The real adapter is built in src/cli.ts.
export interface FileSystem {
  /** The file's text, or undefined when it doesn't exist. */
  read(path: string): Promise<string | undefined>;
  /** Write the whole file, creating parent directories. A reader never sees half a file. */
  write(path: string, text: string): Promise<void>;
  /** Append to a file, creating it and its parent directories. */
  append(path: string, text: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  /** Remove a file. No error when it is missing. */
  remove(path: string): Promise<void>;
  /** The names of the files directly in a directory. Empty when it is missing. */
  list(dir: string): Promise<string[]>;
}
