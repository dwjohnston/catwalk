#!/usr/bin/env bun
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

// The composition root: the only file in src/ allowed to touch ambient APIs
// (time, env, the filesystem, processes). It builds the real services and
// passes them in. See .oxlintrc.json and HUMANS.md.
//
//   catwalk …                 the user's command (src/commands.ts)
//   catwalk hook <Event>      a hook: the hook's JSON on stdin, one JSON object on stdout
import { appendFile, mkdir, readdir, rename, rm, stat, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { runCatwalk } from "./commands.ts";
import { handle, type Host, type Input } from "./hooks.ts";
import type { Clock, Config, Fs, Git, IO, Services } from "./services.ts";

let tmpSeq = 0;

export const nodeFs: Fs = {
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
  async mkdirp(path) {
    await mkdir(path, { recursive: true });
  },
  async remove(path) {
    await rm(path, { force: true });
  },
  async list(path) {
    try {
      return (await readdir(path)).sort();
    } catch {
      return [];
    }
  },
  async size(path) {
    try {
      return (await stat(path)).size;
    } catch {
      return undefined;
    }
  },
};

export const systemClock: Clock = { nowIso: () => new Date().toISOString() };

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

/** The catalog ships with the plugin, next to src/. */
export const CATALOG_DIR = join(import.meta.dir, "..", "catalog");

export function realServices(config: Config): Services {
  return { fs: nodeFs, clock: systemClock, git: realGit, catalogDir: CATALOG_DIR, config };
}

function envConfig(): Config {
  return { projectDir: process.env.CATWALK_ROOT || process.env.CLAUDE_PROJECT_DIR || undefined, cwd: process.cwd() };
}

const consoleIO: IO = { out: (s) => console.log(s), err: (s) => console.error(s) };

/** Run a hook. Never fails: a catwalk bug must not break the user's session. */
export async function runHook(svc: Services, event: string, host: Host | undefined, stdin: string): Promise<string> {
  let input: Input = {};
  try {
    input = stdin.trim() ? (JSON.parse(stdin) as Input) : {};
  } catch {
    return "";
  }
  try {
    const out = await handle(svc, event, input, host);
    // Exactly one JSON object on stdout (Copilot rejects anything else).
    return out ? JSON.stringify(out) : "";
  } catch (e) {
    process.stderr.write(`catwalk: ${event} hook failed: ${(e as Error).stack ?? String(e)}\n`);
    return "";
  }
}

export async function main(argv: string[]): Promise<number> {
  if (argv[0] === "hook") {
    const host = argv[2] === "copilot" || argv[2] === "claude" ? argv[2] : undefined;
    const out = await runHook(realServices(envConfig()), argv[1] ?? "", host, await Bun.stdin.text());
    if (out) process.stdout.write(out);
    // Exit 0 even on errors: on Copilot a failing preToolUse hook denies the tool.
    return 0;
  }
  // In a terminal, the project is where you are (CATWALK_ROOT overrides it).
  const config: Config = { projectDir: process.env.CATWALK_ROOT || undefined, cwd: process.cwd() };
  return runCatwalk(realServices(config), argv, consoleIO, config.projectDir ?? config.cwd);
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));
