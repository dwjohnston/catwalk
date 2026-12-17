/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The module-loading port: imports a TypeScript or JavaScript file, such as
// `.catwalk/catwalk.config.ts`. The real adapter is built in src/cli.ts.
export interface Modules {
  /** The module's exports, or undefined when the file doesn't exist. Throws when it fails to load. */
  load(path: string): Promise<Record<string, unknown> | undefined>;
}
