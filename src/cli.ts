#!/usr/bin/env bun
/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLiJUc2spc56txWuXQs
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
import { appendFile, mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { runCatwalk } from "./app/commands.ts";
import type { Config, Deps } from "./app/deps.ts";
import { type Host, type Input, handle } from "./app/hooks.ts";
import type { Clock } from "./services/Clock/Clock.ts";
import type { FileSystem } from "./services/FileSystem/FileSystem.ts";
import type { Git } from "./services/Git/Git.ts";
import type { Random } from "./services/Random/Random.ts";
import type { Spawner } from "./services/Spawner/Spawner.ts";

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
  async createExclusive(path, text) {
    await mkdir(dirname(path), { recursive: true });
    try {
      await writeFile(path, text, { flag: "wx" });
      return true;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw e;
    }
  },
  async remove(path) {
    await rm(path, { force: true });
  },
};

export const realClock: Clock = { nowIso: () => new Date().toISOString(), sleep: (ms) => Bun.sleep(ms) };

export const realRandom: Random = { uuid: () => crypto.randomUUID() };

export const realSpawner: Spawner = {
  async spawn(r) {
    await mkdir(dirname(r.log), { recursive: true });
    const log = await open(r.log, "a");
    try {
      // Detached: its own session and process group (setsid), so it outlives the hook.
      const p = Bun.spawn(r.argv, { cwd: r.cwd, env: { ...process.env, ...r.env }, stdin: "ignore", stdout: log.fd, stderr: log.fd, detached: true });
      p.unref();
      return { pid: p.pid };
    } finally {
      await log.close();
    }
  },
  async alive(pid) {
    try {
      process.kill(pid, 0);
      return true;
    } catch (e) {
      return (e as NodeJS.ErrnoException).code === "EPERM";
    }
  },
  async kill(pid) {
    // The worker leads its own process group: stop it and what it started.
    for (const target of [-pid, pid]) {
      try {
        process.kill(target, "SIGTERM");
        return;
      } catch {
        /* already gone, or not a group leader */
      }
    }
  },
};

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
    cliCommand: `bun "${join(import.meta.dir, "cli.ts")}"`,
    ...(process.env.CATWALK_JOB ? { job: { id: process.env.CATWALK_JOB, conversation: process.env.CATWALK_CONVERSATION || "main" } } : {}),
    ...(process.env.CATWALK_WORKER_PERMISSION_MODE ? { workerPermissionMode: process.env.CATWALK_WORKER_PERMISSION_MODE } : {}),
  };
}

export const realDeps = (): Deps => ({ fs: realFs, clock: realClock, git: realGit, spawner: realSpawner, random: realRandom, config: envConfig() });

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
