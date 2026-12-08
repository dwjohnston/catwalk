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

// Hook behaviour for the `commit` axis.
import { dirname, relative } from "node:path";
import type { Fs, Git } from "./services.ts";

/** git subcommands that create or publish history. */
const HISTORY_CMD =
  /(?:^|[\s;&|(`$])git(?:\s+(?:-[cC]\s+\S+|--?[\w-]+(?:=\S+)?))*\s+(commit|push|merge|rebase|cherry-pick|revert|am|tag)\b/;

/** commit = never: the reason to deny a shell command, or undefined to allow it. */
export function commitNeverDeny(command: string): string | undefined {
  const m = command.match(HISTORY_CMD);
  if (!m) return undefined;
  return `Mode commit = never: \`git ${m[1]}\` is blocked. Leave changes uncommitted for the user to review. Only the user can change this, with \`catwalk commit off\`.`;
}

/** Files edited this turn that are still uncommitted, grouped by repository. */
export async function uncommitted(fs: Fs, git: Git, files: string[]): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  for (const f of new Set(files)) {
    let dir = dirname(f);
    while (!(await fs.exists(dir)) && dir !== dirname(dir)) dir = dirname(dir);
    const top = await git.run(dir, ["rev-parse", "--show-toplevel"]);
    if (top.code !== 0) continue;
    const repo = top.stdout.trim();
    const status = await git.run(repo, ["status", "--porcelain", "--", f]);
    if (status.code === 0 && status.stdout.trim()) (out[repo] ??= []).push(relative(repo, f) || f);
  }
  return out;
}

/** commit = always: the reason to refuse a Stop, or undefined to let it stop. */
export async function commitAlwaysBlock(fs: Fs, git: Git, files: string[]): Promise<string | undefined> {
  const dirty = await uncommitted(fs, git, files);
  const repos = Object.keys(dirty);
  if (!repos.length) return undefined;
  const list = repos.map((r) => `${r}:\n${(dirty[r] ?? []).map((f) => `  - ${f}`).join("\n")}`).join("\n");
  return `Mode commit = always: you edited files this turn that are not committed. Commit them now (one logical change per commit; amend if you are refining your own unpushed commit from this session), then finish.\n${list}`;
}
