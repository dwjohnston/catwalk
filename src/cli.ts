#!/usr/bin/env bun
/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmBgf5SUUj8Wem9yKS
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The composition root: the only file in src/ allowed to touch ambient APIs
// (time, env, the filesystem, processes). It builds the real services and
// passes them in. See .oxlintrc.json and HUMANS.md.
//
//   catwalk …                        the /catwalk command (src/app/commands.ts)
//   catwalk hook <Event> <host>      a hook: its JSON on stdin, one JSON object on stdout
import { appendFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { runCatwalk } from "./app/commands.ts";
import type { Config, Deps } from "./app/deps.ts";
import { type Host, type Input, handle } from "./app/hooks.ts";
import type { Clock } from "./services/Clock/Clock.ts";
import type { FileSystem } from "./services/FileSystem/FileSystem.ts";
import type { Git } from "./services/Git/Git.ts";

let tmpSeq = 0;

export const realFs: FileSystem = {
  async read(path) {
    try {
      return await readFile(path, "utf8");
    } catch {
      return undefined;
    }
  },
  async write(path, text) {
    await mkdir(dirname(path), { recursive: true });
    const tmp = `${path}.${process.pid}.${++tmpSeq}.tmp`;
    await writeFile(tmp, text);
    await rename(tmp, path);
  },
  async append(path, text) {
    await mkdir(dirname(path), { recursive: true });
    await appendFile(path, text);
  },
  async exists(path) {
    try {
      await stat(path);
      return true;
    } catch {
      return false;
    }
  },
  async remove(path) {
    await rm(path, { force: true });
  },
  async list(dir) {
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      return entries.filter((e) => e.isFile()).map((e) => e.name).sort();
    } catch {
      return [];
    }
  },
};

export const realClock: Clock = { nowIso: () => new Date().toISOString() };

export const realGit: Git = {
  async run(cwd, args) {
    try {
      const p = Bun.spawn(["git", ...args], { cwd, stdout: "pipe", stderr: "ignore" });
      const [stdout, code] = await Promise.all([new Response(p.stdout).text(), p.exited]);
      return { code, stdout };
    } catch {
      return { code: 127, stdout: "" };
    }
  },
};

function envConfig(): Config {
  return {
    projectDir: process.env.CATWALK_ROOT || process.env.CLAUDE_PROJECT_DIR || undefined,
    cwd: process.cwd(),
    // Claude Code gives its shell commands the session's id, so a /catwalk the
    // skill runs from a shell acts on the session it was asked in.
    sessionId: process.env.CATWALK_SESSION || process.env.CLAUDE_CODE_SESSION_ID || undefined,
    cliCommand: `bun "${join(import.meta.dir, "cli.ts")}"`,
  };
}

export const realDeps = (): Deps => ({ fs: realFs, clock: realClock, git: realGit, config: envConfig() });

/** Run a hook. Never fails: a catwalk bug must not break the user's session. */
export async function runHook(d: Deps, event: string, host: Host, stdin: string): Promise<string> {
  let input: Input;
  try {
    input = stdin.trim() ? (JSON.parse(stdin) as Input) : {};
  } catch {
    return "";
  }
  try {
    const out = await handle(d, event, input, host);
    // Exactly one JSON object on stdout: Copilot rejects anything else.
    return out ? JSON.stringify(out) : "";
  } catch (e) {
    process.stderr.write(`catwalk: ${event} hook failed: ${(e as Error).stack ?? String(e)}\n`);
    return "";
  }
}

export async function main(argv: string[]): Promise<number> {
  const d = realDeps();
  if (argv[0] === "hook") {
    const host: Host = argv[2] === "copilot" ? "copilot" : "claude";
    const out = await runHook(d, argv[1] ?? "", host, await Bun.stdin.text());
    if (out) process.stdout.write(out);
    // Exit 0 even on errors: on Copilot a failing preToolUse hook denies the tool.
    return 0;
  }
  const r = await runCatwalk(d, argv, d.config.projectDir || d.config.cwd);
  (r.ok ? process.stdout : process.stderr).write(`${r.out}\n`);
  return r.ok ? 0 : 2;
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));
