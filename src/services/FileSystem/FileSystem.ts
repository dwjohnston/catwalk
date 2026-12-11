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

// The filesystem port. Every path is absolute. The real adapter is built in src/cli.ts.
export interface FileSystem {
  /** The file's text, or undefined when it doesn't exist. */
  read(path: string): Promise<string | undefined>;
  /** Write the whole file, creating parent directories. A reader never sees half a file. */
  write(path: string, text: string): Promise<void>;
  /** Append to a file, creating it and its parent directories. */
  append(path: string, text: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  /**
   * Create a file only if it doesn't exist yet, atomically, creating parent directories.
   * Resolves false when it already exists: the building block for locks.
   */
  createExclusive(path: string, text: string): Promise<boolean>;
  /** Remove a file. No error when it is missing. */
  remove(path: string): Promise<void>;
}
