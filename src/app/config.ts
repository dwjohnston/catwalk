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

// The user's catwalk settings in code: `.catwalk/catwalk.config.ts`.
//
//   export default { snapshotDir: "debug/snapshots", preserveDir: "docs/conversations" };
//
// Paths are relative to the project root. A missing file means the defaults.
import { join } from "node:path";
import type { Deps } from "./deps.ts";
import { catwalkDir } from "./state.ts";

export type CatwalkConfig = {
  /** Where `:snapshot` writes, relative to the project root. Default `.catwalk/snapshots`. */
  snapshotDir?: string;
  /** Where `:preserve` writes, relative to the project root. Default `.catwalk/preserved`. */
  preserveDir?: string;
};

export const configPath = (root: string) => join(catwalkDir(root), "catwalk.config.ts");

export async function readConfig(d: Deps, root: string): Promise<CatwalkConfig> {
  const m = await d.modules.load(configPath(root));
  const c = m?.default;
  return typeof c === "object" && c ? (c as CatwalkConfig) : {};
}
