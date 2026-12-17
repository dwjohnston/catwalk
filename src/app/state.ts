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

// catwalk's state: one directory per project, `.catwalk/`, committed like any other
// except `sessions/`, `state.json` and `conversations/`. A conversation worth keeping is
// committed through `:preserve`, into `preserved/`.
//
//   .catwalk/
//     .gitignore                 `sessions/`, `state.json`, `conversations/`: written once, the user's to edit
//     state.json                 { modes, injectHistory }: the project's settings, for every session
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
//     snapshots/<name>/          `:snapshot` copies, for debugging the layout
//     preserved/<name>/          `:preserve` copies, kept on purpose
import { dirname, join, resolve } from "node:path";
import type { Deps } from "./deps.ts";
import { CATWALK_ON } from "./instructions.ts";

export const DIR = ".catwalk";
export const DEFAULT_CONVERSATION = "main";

/** What a session sees: the project's settings, with catwalk mode and the conversation from its session. */
export type State = {
  on: boolean;
  /** The value chosen for each mode in `MODES` (instructions.ts). A mode left out is off. */
  modes?: Record<string, string>;
  /** Give a session the branch's earlier replies on its first prompt in a conversation. */
  injectHistory?: boolean;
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
  /** The conversation whose replies this session has already been given. Cleared when a session starts. */
  history?: string;
  /** The replies in `history` this session has seen: sent to it, or written by it. */
  sent?: string[];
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

/**
 * The settings as one session sees them. `binding` is the session's catwalk mode
 * and conversation; without one, catwalk mode is off. state.json's `on` and
 * `conversation`, from before catwalk mode was per session, are ignored.
 */
export async function readState(d: Deps, root: string, binding?: Pick<Session, "on" | "conversation">): Promise<State> {
  const s = await readSettings(d, root);
  const conversation = binding?.conversation || DEFAULT_CONVERSATION;
  const prompt = (await d.fs.read(promptPath(root)))?.trim();
  const conversationPrompt = (await d.fs.read(conversationPromptPath(root, conversation)))?.trim();
  return {
    on: binding?.on === true,
    conversation,
    ...(s.modes && Object.keys(s.modes).length ? { modes: s.modes } : {}),
    ...(s.injectHistory ? { injectHistory: true } : {}),
    ...(prompt ? { prompt } : {}),
    ...(conversationPrompt ? { conversationPrompt } : {}),
  };
}

type Settings = Pick<State, "modes" | "injectHistory">;
const settingsPath = (root: string) => join(catwalkDir(root), "state.json");
const readSettings = (d: Deps, root: string) => readJson<Settings>(d, settingsPath(root), {});

/** Change some of the project's settings and keep the rest. catwalk mode and the conversation are the session's: see writeSession. */
export async function writeState(d: Deps, root: string, change: { [K in keyof Settings]: Settings[K] | undefined }): Promise<void> {
  await ensureDir(d, root);
  const s: Settings = { ...(await readSettings(d, root)), ...change };
  await writeJson(d, settingsPath(root), { ...(s.modes && Object.keys(s.modes).length ? { modes: s.modes } : {}), ...(s.injectHistory ? { injectHistory: true } : {}) });
}

const sessionsDir = (root: string) => join(catwalkDir(root), "sessions");
const sessionFile = (id: string) => `${id.replace(/[^\w.-]/g, "_")}.json`;
const sessionPath = (root: string, id: string) => join(sessionsDir(root), sessionFile(id));

export async function readSession(d: Deps, root: string, id: string): Promise<Session> {
  const s = await readJson<Session>(d, sessionPath(root, id), {});
  return s;
}

export const writeSession = (d: Deps, root: string, id: string, s: Session) => writeJson(d, sessionPath(root, id), s);

/** Every session with catwalk mode on, by its file's name. */
export async function sessionsOn(d: Deps, root: string): Promise<{ id: string; session: Session }[]> {
  const out: { id: string; session: Session }[] = [];
  for (const file of await d.fs.list(sessionsDir(root))) {
    if (!file.endsWith(".json")) continue;
    const session = await readJson<Session>(d, join(sessionsDir(root), file), {});
    if (session.on === true) out.push({ id: file.slice(0, -".json".length), session });
  }
  return out;
}

/** The file name a session id is kept under, to compare with sessionsOn's ids. */
export const sessionKey = (id: string) => sessionFile(id).slice(0, -".json".length);
