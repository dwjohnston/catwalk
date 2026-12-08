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

// Enforcement for `/catwalk set commit never|always`.
import { dirname, relative } from "node:path";
import type { Deps } from "./deps.ts";

/** git subcommands that create or publish history. */
const HISTORY =
  /(?:^|[\s;&|(`$])git(?:\s+(?:-[cC]\s+\S+|--?[\w-]+(?:=\S+)?))*\s+(commit|push|merge|rebase|cherry-pick|revert|am|tag)\b/;

export function commitNeverDeny(command: string): string | undefined {
  const m = HISTORY.exec(command);
  if (!m) return undefined;
  return `catwalk commit = never: \`git ${m[1]}\` is blocked. Leave changes uncommitted for the user to review. Only the user can change this, with \`/catwalk set commit off\`.`;
}

/** Files edited this turn that are still uncommitted, by repository. */
async function uncommitted(d: Deps, files: string[]): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  for (const f of new Set(files)) {
    const top = await d.git.run(dirname(f), ["rev-parse", "--show-toplevel"]);
    if (top.code !== 0) continue;
    const repo = top.stdout.trim();
    const status = await d.git.run(repo, ["status", "--porcelain", "--", f]);
    if (status.code === 0 && status.stdout.trim()) (out[repo] ??= []).push(relative(repo, f) || f);
  }
  return out;
}

export async function commitAlwaysBlock(d: Deps, files: string[]): Promise<string | undefined> {
  const dirty = await uncommitted(d, files);
  const repos = Object.keys(dirty);
  if (!repos.length) return undefined;
  const list = repos.map((r) => `${r}:\n${dirty[r]!.map((f) => `  - ${f}`).join("\n")}`).join("\n");
  return `catwalk commit = always: you edited files this turn that aren't committed. Commit them now (one logical change per commit; amend if you're refining your own unpushed commit from this session), then finish.\n${list}`;
}
