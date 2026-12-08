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

// Mode state: one directory per project, `.agent-modes/`, that ignores itself.
//
//   .agent-modes/
//     .gitignore          `*`, so the directory is never committed, in any repo
//     state.json          which value each axis is set to
//     sessions/<id>.json  per-session bookkeeping (what was injected, files touched)
//     reed/<name>/        reed conversations (see reed/graph.ts)
import { dirname, join, resolve } from "node:path";
import type { Fs } from "./services.ts";

export const DIR_NAME = ".agent-modes";

export type State = {
  /** axis -> value, e.g. { commit: "always", reed: "conversation" } */
  modes: Record<string, string>;
  /** Name of the current reed conversation, under .agent-modes/reed/<name>/ */
  conversation?: string;
};

/**
 * The project root the modes apply to: the nearest directory, from `start` up,
 * that has `.agent-modes/`. Without one, `start` itself.
 */
export async function findRoot(fs: Fs, start: string): Promise<string> {
  let dir = resolve(start);
  for (;;) {
    if (await fs.exists(join(dir, DIR_NAME))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return resolve(start);
    dir = parent;
  }
}

export const modesDir = (root: string) => join(root, DIR_NAME);

export async function ensureModesDir(fs: Fs, root: string): Promise<string> {
  const dir = modesDir(root);
  await fs.mkdirp(dir);
  const gi = join(dir, ".gitignore");
  if (!(await fs.exists(gi))) await fs.write(gi, "# catwalk mode state: per person, never committed.\n*\n");
  return dir;
}

export async function readJson<T>(fs: Fs, path: string, fallback: T): Promise<T> {
  const text = await fs.read(path);
  if (text === undefined) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson(fs: Fs, path: string, value: unknown): Promise<void> {
  await fs.write(path, JSON.stringify(value, null, 2) + "\n");
}

export async function readState(fs: Fs, root: string): Promise<State> {
  const s = await readJson<State>(fs, join(modesDir(root), "state.json"), { modes: {} });
  s.modes ??= {};
  return s;
}

export async function writeState(fs: Fs, root: string, state: State): Promise<void> {
  await ensureModesDir(fs, root);
  await writeJson(fs, join(modesDir(root), "state.json"), state);
}

// ---------------------------------------------------------------------------
// Per-session bookkeeping
// ---------------------------------------------------------------------------

export type Session = {
  /** Hash of the modes last injected into this session. */
  injected?: string;
  /** Files written with a file-writing tool this turn (reset on each prompt). */
  touched: string[];
  /** The commit=always Stop check already blocked once this turn. */
  commitNagged?: boolean;
};

const sessionPath = (root: string, id: string) =>
  join(modesDir(root), "sessions", `${id.replace(/[^\w.-]/g, "_")}.json`);

export async function readSession(fs: Fs, root: string, id: string): Promise<Session> {
  const s = await readJson<Session>(fs, sessionPath(root, id), { touched: [] });
  s.touched ??= [];
  return s;
}

export async function writeSession(fs: Fs, root: string, id: string, s: Session): Promise<void> {
  await writeJson(fs, sessionPath(root, id), s);
}
