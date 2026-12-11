/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// catwalk's state: one directory per project, `.catwalk/`, which ignores itself in git.
//
//   .catwalk/
//     .gitignore                 `*`
//     state.json                 { on, commit, conversation }
//     prompt.md                  catwalk mode's instructions to the agent: written with the built-in ones, the user's to edit
//     sessions/<id>.json         per session: what was injected, files edited this turn
//     conversations/<name>/
//       graph.json               the graph (written only by catwalk)
//       draft.md                 the one file the agent writes
//       conversation.md          the view
//       nodes/<id>.md            each reply, for the agent to re-read
//       events.jsonl             every operation, appended
import { dirname, join, resolve } from "node:path";
import type { Deps } from "./deps.ts";
import { CATWALK_ON } from "./instructions.ts";

export const DIR = ".catwalk";
export const DEFAULT_CONVERSATION = "main";

export type CommitAxis = "never" | "always";
export type State = {
  on: boolean;
  commit?: CommitAxis;
  conversation: string;
  /** catwalk mode's instructions to the agent, from `.catwalk/prompt.md`. Not kept in state.json. */
  prompt?: string;
  /** Extra instructions for the current conversation, from `conversations/<name>/prompt.md`. Not kept in state.json. */
  conversationPrompt?: string;
};

export type Session = {
  /** Hash of the settings last injected into this session. */
  injected?: string;
  /** Files written this turn (reset on each prompt). */
  touched: string[];
  /** The commit=always check already refused a stop this turn. */
  commitNagged?: boolean;
  /**
   * The reason the Stop hook last gave for sending the agent back. Copilot CLI
   * passes it back in as the next prompt; that prompt continues the turn.
   */
  sentBack?: string;
};

/** Walks up from `start` to a directory holding `.catwalk/`. Without one, the root is `start`. */
export async function findRoot(d: Deps, start: string): Promise<string> {
  let dir = resolve(start);
  for (;;) {
    if (await d.fs.exists(join(dir, DIR))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return resolve(start);
    dir = parent;
  }
}

export const startDir = (d: Deps, cwd?: string) => d.config.projectDir || cwd || d.config.cwd;
export const catwalkDir = (root: string) => join(root, DIR);

async function readJson<T>(d: Deps, path: string, fallback: T): Promise<T> {
  const text = await d.fs.read(path);
  if (text === undefined) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export const writeJson = (d: Deps, path: string, value: unknown) => d.fs.write(path, `${JSON.stringify(value, null, 2)}\n`);

export async function ensureDir(d: Deps, root: string): Promise<void> {
  const gi = join(catwalkDir(root), ".gitignore");
  if (!(await d.fs.exists(gi))) await d.fs.write(gi, "# catwalk's state: per person, never committed.\n*\n");
  if (!(await d.fs.exists(promptPath(root)))) await writeBuiltInPrompt(d, root);
}

/** Write catwalk mode's built-in instructions to `.catwalk/prompt.md`, for the user to edit. */
export const writeBuiltInPrompt = (d: Deps, root: string) => d.fs.write(promptPath(root), `${CATWALK_ON}\n`);

export const promptPath = (root: string) => join(catwalkDir(root), "prompt.md");

export const conversationPromptPath = (root: string, name: string) => join(catwalkDir(root), "conversations", name, "prompt.md");

export async function readState(d: Deps, root: string): Promise<State> {
  const s = await readJson<Partial<State>>(d, join(catwalkDir(root), "state.json"), {});
  const conversation = s.conversation || DEFAULT_CONVERSATION;
  const prompt = (await d.fs.read(promptPath(root)))?.trim();
  const conversationPrompt = (await d.fs.read(conversationPromptPath(root, conversation)))?.trim();
  return {
    on: s.on === true,
    conversation,
    ...(s.commit ? { commit: s.commit } : {}),
    ...(prompt ? { prompt } : {}),
    ...(conversationPrompt ? { conversationPrompt } : {}),
  };
}

export async function writeState(d: Deps, root: string, s: State): Promise<void> {
  await ensureDir(d, root);
  const { prompt: _fromItsOwnFile, conversationPrompt: _fromTheConversationsFile, ...kept } = s;
  await writeJson(d, join(catwalkDir(root), "state.json"), kept);
}

const sessionPath = (root: string, id: string) => join(catwalkDir(root), "sessions", `${id.replace(/[^\w.-]/g, "_")}.json`);

export async function readSession(d: Deps, root: string, id: string): Promise<Session> {
  const s = await readJson<Session>(d, sessionPath(root, id), { touched: [] });
  s.touched ??= [];
  return s;
}

export const writeSession = (d: Deps, root: string, id: string, s: Session) => writeJson(d, sessionPath(root, id), s);
