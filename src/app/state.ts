/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLmBgf5SUUj8Wem9yKS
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
//     state.json                 { commit }: the project's settings, for every session
//     prompt.md                  catwalk mode's instructions to the agent: written with the built-in ones, the user's to edit
//     sessions/<id>.json         per session: catwalk mode and its conversation, what was injected, files edited this turn
//
// catwalk mode is per session: each session starts off, and `/catwalk on` in a
// session binds that session to a conversation.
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
/** What a session sees: the project's settings, with catwalk mode and the conversation from its session. */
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
  /** catwalk mode is on in this session. Off until `/catwalk on`. */
  on?: boolean;
  /** The conversation this session is bound to. Kept while off, for the next `/catwalk on`. */
  conversation?: string;
  /** When this session last sent a prompt. */
  seen?: string;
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

/**
 * The settings as one session sees them. `binding` is the session's catwalk mode
 * and conversation; without one, catwalk mode is off. state.json's `on` and
 * `conversation`, from before catwalk mode was per session, are ignored.
 */
export async function readState(d: Deps, root: string, binding?: Pick<Session, "on" | "conversation">): Promise<State> {
  const s = await readJson<{ commit?: CommitAxis }>(d, join(catwalkDir(root), "state.json"), {});
  const conversation = binding?.conversation || DEFAULT_CONVERSATION;
  const prompt = (await d.fs.read(promptPath(root)))?.trim();
  const conversationPrompt = (await d.fs.read(conversationPromptPath(root, conversation)))?.trim();
  return {
    on: binding?.on === true,
    conversation,
    ...(s.commit ? { commit: s.commit } : {}),
    ...(prompt ? { prompt } : {}),
    ...(conversationPrompt ? { conversationPrompt } : {}),
  };
}

/** Write the project's settings. catwalk mode and the conversation are the session's: see writeSession. */
export async function writeState(d: Deps, root: string, s: Pick<State, "commit">): Promise<void> {
  await ensureDir(d, root);
  await writeJson(d, join(catwalkDir(root), "state.json"), s.commit ? { commit: s.commit } : {});
}

const sessionsDir = (root: string) => join(catwalkDir(root), "sessions");
const sessionFile = (id: string) => `${id.replace(/[^\w.-]/g, "_")}.json`;
const sessionPath = (root: string, id: string) => join(sessionsDir(root), sessionFile(id));

export async function readSession(d: Deps, root: string, id: string): Promise<Session> {
  const s = await readJson<Session>(d, sessionPath(root, id), { touched: [] });
  s.touched ??= [];
  return s;
}

export const writeSession = (d: Deps, root: string, id: string, s: Session) => writeJson(d, sessionPath(root, id), s);

/** Every session with catwalk mode on, by its file's name. */
export async function sessionsOn(d: Deps, root: string): Promise<{ id: string; session: Session }[]> {
  const out: { id: string; session: Session }[] = [];
  for (const file of await d.fs.list(sessionsDir(root))) {
    if (!file.endsWith(".json")) continue;
    const session = await readJson<Session>(d, join(sessionsDir(root), file), { touched: [] });
    if (session.on === true) out.push({ id: file.slice(0, -".json".length), session });
  }
  return out;
}

/** The file name a session id is kept under, to compare with sessionsOn's ids. */
export const sessionKey = (id: string) => sessionFile(id).slice(0, -".json".length);
