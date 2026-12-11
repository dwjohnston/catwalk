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

// catwalk's state: one directory per project, `.catwalk/`, committed like any other
// except `sessions/`, `state.json` and `conversations/`. A conversation worth keeping is
// committed through `:preserve`, into `preserved/`.
//
//   .catwalk/
//     .gitignore                 `sessions/`, `state.json`, `conversations/`: written once, the user's to edit
//     state.json                 { on, modes, conversation }
//     prompt.md                  catwalk mode's instructions to the agent: written with the built-in ones, the user's to edit
//     sessions/<id>.json         per session: what was injected, files edited this turn
//     conversations/<name>/
//       graph.json               the graph (written only by catwalk)
//       draft.md                 the one file the agent writes
//       conversation.md          the view
//       nodes/<id>.md            each reply, for the agent to re-read
//       events.jsonl             every operation, appended
//     snapshots/<name>/          `:snapshot` copies, for debugging the layout
//     preserved/<name>/          `:preserve` copies, kept on purpose
import { dirname, join, resolve } from "node:path";
import type { Deps } from "./deps.ts";
import { CATWALK_ON } from "./instructions.ts";

export const DIR = ".catwalk";
export const DEFAULT_CONVERSATION = "main";

export type State = {
  on: boolean;
  /** The value chosen for each mode in `MODES` (instructions.ts). A mode left out is off. */
  modes?: Record<string, string>;
  conversation: string;
  /** catwalk mode's instructions to the agent, from `.catwalk/prompt.md`. Not kept in state.json. */
  prompt?: string;
  /** Extra instructions for the current conversation, from `conversations/<name>/prompt.md`. Not kept in state.json. */
  conversationPrompt?: string;
};

export type Session = {
  /** Hash of the settings last injected into this session. */
  injected?: string;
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

const GITIGNORE = [
  "# Each agent session's own state, changed on every turn: not worth committing.",
  "sessions/",
  "# Which conversation is current, and whether catwalk mode is on: per person.",
  "state.json",
  "# Working conversations. Keep one with :preserve, which copies it to preserved/.",
  "conversations/",
  "",
].join("\n");
const OLD_GITIGNORE = "# catwalk's state: per person, never committed.\n*\n";

export async function ensureDir(d: Deps, root: string): Promise<void> {
  // Earlier versions ignored all of .catwalk/. Replace that file if it's still theirs.
  const gi = join(catwalkDir(root), ".gitignore");
  const now = await d.fs.read(gi);
  if (now === undefined || now === OLD_GITIGNORE) await d.fs.write(gi, GITIGNORE);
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
    ...(s.modes && Object.keys(s.modes).length ? { modes: s.modes } : {}),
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
  const s = await readJson<Session>(d, sessionPath(root, id), {});
  return s;
}

export const writeSession = (d: Deps, root: string, id: string, s: Session) => writeJson(d, sessionPath(root, id), s);
