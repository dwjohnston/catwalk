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

// One entry point for every hook event, for both hosts:
//   claude   Claude Code (hooks/hooks.json)
//   copilot  GitHub Copilot CLI (hooks.json), registered with Claude Code's event
//            names, so its payloads come in Claude's shape (tool names too: Bash,
//            Edit, Write). It honours the same decisions: a blocked prompt is shown
//            to the user with no model turn, and a blocked Stop sends the agent
//            back. Only the output shape differs. Checked against Copilot CLI 1.0.123.
// Does nothing in a project until catwalk is turned on there, so it is safe to
// install everywhere. catwalk mode itself is per session: a session is off until
// `/catwalk on` is run in it.
import { resolve, sep } from "node:path";
import { colourMessage, injectedMessage } from "../domain/ansi.ts";
import { runCatwalk } from "./commands.ts";
import * as conv from "./conversation.ts";
import { type Deps, hash } from "./deps.ts";
import { instructions } from "./instructions.ts";
import { DIR, type Session, type State, catwalkDir, findRoot, readSession, readState, startDir, writeSession } from "./state.ts";
import { lastAssistantText } from "./transcript.ts";

export type Input = Record<string, unknown>;
export type Host = "claude" | "copilot";

/** snake_case (Claude, Copilot with PascalCase events) or camelCase (Copilot's own). */
function field(input: Input, snake: string): unknown {
  const camel = snake.replace(/_([a-z])/g, (_m, ch: string) => ch.toUpperCase());
  return input[snake] ?? input[camel];
}

/** Copilot may pass tool arguments as a JSON string. */
function toolInput(input: Input): Input {
  const raw = field(input, "tool_input") ?? input.toolArgs;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as Input;
    } catch {
      return {};
    }
  }
  return (raw as Input) ?? {};
}

const WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit", "create", "edit", "str_replace_editor", "apply_patch"]);
const SHELL_TOOLS = new Set(["Bash", "bash", "shell"]);
const filePathOf = (ti: Input) => ti.file_path ?? ti.filePath ?? ti.path ?? ti.notebook_path;

const settingsKey = (s: State) => hash({ on: s.on, modes: s.modes ?? null, conversation: s.conversation, prompt: s.prompt ?? null, conversationPrompt: s.conversationPrompt ?? null });

function changedNotice(s: State, cli: string): string {
  const text = instructions(s, cli);
  return text
    ? `The user changed the catwalk settings. These replace any earlier catwalk instructions.\n\n${text}`
    : "The user turned catwalk off. Ignore earlier catwalk instructions.";
}

/** Worth telling the agent: a session that was never told anything, and has nothing on, has nothing to turn off. */
const changed = (session: Session, s: State, cli: string) => session.injected !== undefined || instructions(s, cli) !== "";

/** What a hook decided, before it is shaped for a host. */
export type Result = { context?: string; deny?: string; block?: string; error?: boolean };

const CATWALK_CMD = /^\s*\/catwalk(?:\s+([\s\S]*))?$/;
// Copilot CLI expands a typed `/catwalk on` into the skill's text before the
// prompt hook runs, with the arguments on a last `ARGUMENTS:` line.
const CATWALK_SKILL = /^The user explicitly invoked the "\/catwalk" skill\.[\s\S]*<skill-context name="catwalk">[\s\S]*\nARGUMENTS:([^\n]*)\n?<\/skill-context>\s*$/;

/** The arguments of a `/catwalk …` the user typed, or undefined. */
export function typedCatwalk(prompt: string): string[] | undefined {
  const m = CATWALK_CMD.exec(prompt) ?? CATWALK_SKILL.exec(prompt);
  return m ? (m[1] ?? "").trim().split(/\s+/).filter(Boolean) : undefined;
}

export async function decide(d: Deps, event: string, input: Input): Promise<Result> {
  const cwd = String(field(input, "cwd") ?? "") || undefined;
  const start = startDir(d, cwd);
  const sid = String(field(input, "session_id") ?? "default");

  // `/catwalk …` typed as a prompt runs here, before the .catwalk/ check, since
  // `/catwalk on` may create it.
  if (event === "UserPromptSubmit") {
    const args = typedCatwalk(String(field(input, "prompt") ?? ""));
    if (args) {
      const r = await runCatwalk(d, args, start, sid);
      return { block: r.out, error: !r.ok };
    }
  }

  const root = await findRoot(d, start);
  if (!(await d.fs.exists(catwalkDir(root)))) return {};
  const session = await readSession(d, root, sid);
  const state = await readState(d, root, session);
  const cli = d.config.cliCommand;
  const here = cwd ?? root;

  switch (event) {
    case "SessionStart": {
      const text = [instructions(state, cli), state.on ? await conv.sessionContext(d, root, state.conversation) : ""].filter(Boolean).join("\n\n");
      session.injected = settingsKey(state);
      // The SessionStart context carries the focused branch.
      session.history = state.on ? state.conversation : undefined;
      session.sent = state.on ? await conv.focusedBranch(d, root, state.conversation) : undefined;
      await writeSession(d, root, sid, session);
      return text ? { context: text } : {};
    }

    case "UserPromptSubmit": {
      const prompt = String(field(input, "prompt") ?? "");
      // Copilot CLI passes a Stop hook's reason back in as a prompt. That isn't
      // the user: the turn goes on, with its node, draft and edited files.
      if (session.sentBack !== undefined) {
        const resumed = prompt.trim() === session.sentBack.trim();
        session.sentBack = undefined;
        await writeSession(d, root, sid, session);
        if (resumed) return {};
      }
      const parts: string[] = [];
      if (session.injected !== settingsKey(state)) {
        if (changed(session, state, cli)) parts.push(changedNotice(state, cli));
        session.injected = settingsKey(state);
      }
      session.seen = d.clock.nowIso();
      await writeSession(d, root, sid, session);
      if (state.on) {
        const r = await conv.onPrompt(d, root, state.conversation, prompt);
        if (r.block) return { block: r.block };
        // Catch the session up on any replies above this one it hasn't seen:
        // all of them on its first turn here, or those on a branch it moved to.
        if (r.context && state.injectHistory) {
          const sent = session.history === state.conversation ? (session.sent ?? []) : [];
          const history = await conv.pendingHistory(d, root, state.conversation, sent);
          if (history.text) parts.push(history.text);
          session.history = state.conversation;
          session.sent = history.seen;
          await writeSession(d, root, sid, session);
        }
        if (r.context) parts.push(r.context);
      }
      return parts.length ? { context: parts.join("\n\n") } : {};
    }

    case "PreToolUse": {
      const tool = String(field(input, "tool_name") ?? "");
      const ti = toolInput(input);
      const draft = state.on ? conv.paths(root, state.conversation).draft : undefined;
      if (WRITE_TOOLS.has(tool)) {
        const fp = filePathOf(ti);
        if (fp) {
          const abs = resolve(here, String(fp));
          if (abs.split(sep).includes(DIR) && abs !== draft) {
            return {
              deny: draft
                ? `catwalk mode: write your reply only to ${draft}. The rest of ${DIR}/ is managed by catwalk.`
                : `${DIR}/ holds the user's catwalk settings and is changed only with /catwalk. Don't edit it.`,
            };
          }
        }
      }
      if (SHELL_TOOLS.has(tool)) {
        const cmd = String(ti.command ?? "");
        const writes = /(>|\btee\b|\s-i\b|\brm\b|\bmv\b|\bcp\b|\btruncate\b)/.test(cmd);
        if (cmd.includes(`${DIR}/`) && writes && !(draft && cmd.includes("draft.md") && !/\brm\b/.test(cmd))) {
          return { deny: `${DIR}/ is managed by catwalk. ${draft ? `Write your reply with your file-writing tool to ${draft}.` : "Use /catwalk."}` };
        }
      }
      return {};
    }

    case "PostToolUse": {
      // A change usually arrives with the next prompt. One made from a shell
      // mid-turn (the skill runs the command for a plain-words request) arrives
      // with the next tool call.
      let context: string | undefined;
      if (session.injected !== settingsKey(state)) {
        if (changed(session, state, cli)) context = changedNotice(state, cli);
        session.injected = settingsKey(state);
      }
      await writeSession(d, root, sid, session);
      return context ? { context } : {};
    }

    case "Stop": {
      const active = Boolean(field(input, "stop_hook_active"));
      const reasons: string[] = [];
      if (state.on) {
        const said = String(field(input, "last_assistant_message") ?? "") || (await lastAssistantText(d.fs, field(input, "transcript_path")));
        const r = await conv.onStop(d, root, state.conversation, said, active);
        if (r.block) reasons.push(r.block);
      }
      const block = reasons.join("\n\n");
      session.sentBack = block || undefined;
      await writeSession(d, root, sid, session);
      return block ? { block } : {};
    }
  }
  return {};
}

export type Output = Record<string, unknown> | undefined;

/** Shape a Result for the host. */
export function format(event: string, r: Result, host: Host): Output {
  if (r.deny) {
    return host === "claude"
      ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: r.deny } }
      : { permissionDecision: "deny", permissionDecisionReason: r.deny };
  }
  if (r.block) {
    // A blocked prompt in Claude Code: show the reason, coloured and after a blank
    // line, without echoing the prompt back.
    return event === "UserPromptSubmit" && host === "claude"
      ? { decision: "block", reason: `\n${colourMessage(r.block, { error: r.error })}`, suppressOriginalPrompt: true }
      : { decision: "block", reason: r.block };
  }
  if (r.context) {
    return host === "claude"
      ? {
          // Show the user what the model is told, too.
          systemMessage: injectedMessage(event, r.context),
          hookSpecificOutput: { hookEventName: event, additionalContext: r.context },
        }
      : { additionalContext: r.context };
  }
  return undefined;
}

/**
 * Copilot may also run the Claude registration (hooks/hooks.json). Its payloads
 * carry `timestamp`, Claude Code's don't: the Claude registration stands aside,
 * and Copilot's own (hooks.json) handles the event.
 */
export const wrongHost = (input: Input, host: Host) => host === "claude" && input.timestamp !== undefined;

export async function handle(d: Deps, event: string, input: Input, host: Host): Promise<Output> {
  if (wrongHost(input, host)) return undefined;
  const name = event || String(field(input, "hook_event_name") ?? "");
  return format(name, await decide(d, name, input), host);
}
