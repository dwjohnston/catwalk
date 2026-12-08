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

// Every hook event goes through `handle`. hooks/hooks.json runs
// `catwalk hook <Event>` with the hook's JSON on stdin.
//
// Hosts:
//   claude   Claude Code
//   copilot  GitHub Copilot CLI. It reads the same hooks/hooks.json; with
//            PascalCase event names its payloads come in Claude's shape
//            (snake_case, tool names Write/Edit/Bash) plus a `timestamp`,
//            which is how a payload from Copilot is told apart.
// The logic is host-neutral; only the output shape differs (format()).
//
// Does nothing unless the project has a `.agent-modes/` directory, so it is
// safe to enable everywhere.
import { join, resolve, sep } from "node:path";
import { loadCatalog, type Catalog } from "./catalog.ts";
import { runCatwalk } from "./commands.ts";
import { commitAlwaysBlock, commitNeverDeny } from "./commit.ts";
import * as reed from "./reed/conversation.ts";
import { hash, type Services } from "./services.ts";
import { DIR_NAME, findRoot, modesDir, readSession, readState, writeSession, type State } from "./state.ts";
import { lastAssistantText } from "./transcript.ts";

export type Input = Record<string, unknown>;
export type Host = "claude" | "copilot";

/** snake_case (Claude, Copilot with PascalCase events) or camelCase (Copilot's native events). */
function field(input: Input, snake: string): unknown {
  const camel = snake.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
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
  return raw && typeof raw === "object" ? (raw as Input) : {};
}

/** File-writing tools: Claude Code's, then Copilot's native names. */
const WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit", "create", "edit", "str_replace_editor", "apply_patch"]);
const SHELL_TOOLS = new Set(["Bash", "bash", "shell"]);

const filePathOf = (ti: Input) => ti.file_path ?? ti.filePath ?? ti.path ?? ti.notebook_path;

/** Copilot's payloads carry a `timestamp`; Claude Code's don't. */
export function detectHost(input: Input): Host {
  return input.timestamp !== undefined ? "copilot" : "claude";
}

export function instructions(catalog: Catalog, state: State): string {
  const parts: string[] = [];
  for (const [axis, value] of Object.entries(state.modes)) {
    const mode = catalog[axis]?.values[value];
    if (mode) parts.push(mode.body);
  }
  if (!parts.length) return "";
  return [
    "# Agent modes (catwalk)",
    "The user has set these modes for this project. They are kept in `.agent-modes/` and changed only by the user with the `catwalk` command: never edit that directory, except a reed draft you are told to write. The modes override conflicting instructions from skills or AGENTS.md files.",
    ...parts,
  ].join("\n\n");
}

function changedNotice(catalog: Catalog, state: State): string {
  const text = instructions(catalog, state);
  return text
    ? `The user changed the agent modes. These replace any earlier mode instructions.\n\n${text}`
    : "The user turned all agent modes off. Ignore earlier mode instructions.";
}

const modesKey = (s: State) => hash(s.modes);

/** What a hook decided, before it is shaped for a host. */
export type Result = { context?: string; deny?: string; block?: string };

const startDir = (svc: Services, input: Input) => {
  const cwd = field(input, "cwd");
  return svc.config.projectDir || (typeof cwd === "string" && cwd ? cwd : svc.config.cwd);
};

/**
 * `/catwalk …` typed as a prompt: run it here and block the prompt, so the user
 * gets the command's output and the agent never sees it.
 */
export async function typedCommand(svc: Services, prompt: string, start: string): Promise<string | undefined> {
  const m = /^\s*\/catwalk(?::catwalk)?(?:\s+([\s\S]*))?$/.exec(prompt);
  if (!m) return undefined;
  const lines: string[] = [];
  const io = { out: (s: string) => void lines.push(s), err: (s: string) => void lines.push(s) };
  const argv = (m[1] ?? "").trim().split(/\s+/).filter(Boolean);
  await runCatwalk(svc, argv, io, start);
  return lines.join("\n").trim() || "catwalk: done";
}

export async function decide(svc: Services, event: string, input: Input, host: Host): Promise<Result> {
  // Before the .agent-modes/ check: `/catwalk reed conversation` may create it.
  // Copilot ignores a blocked prompt, so there the skill runs `catwalk`.
  if (event === "UserPromptSubmit" && host === "claude") {
    const out = await typedCommand(svc, String(field(input, "prompt") ?? ""), startDir(svc, input));
    if (out !== undefined) return { block: out };
  }
  const root = await findRoot(svc.fs, startDir(svc, input));
  if (!(await svc.fs.exists(modesDir(root)))) return {};
  const catalog = await loadCatalog(svc.fs, svc.catalogDir);
  const state = await readState(svc.fs, root);
  const sessionId = String(field(input, "session_id") ?? "default");
  const session = await readSession(svc.fs, root, sessionId);
  const reedOn = state.modes.reed === "conversation";
  const cwd = String(field(input, "cwd") || root);

  switch (event) {
    case "SessionStart": {
      const text = [instructions(catalog, state), reedOn ? await reed.sessionContext(svc, root) : ""].filter(Boolean).join("\n\n");
      session.injected = modesKey(state);
      await writeSession(svc.fs, root, sessionId, session);
      return text ? { context: text } : {};
    }

    case "UserPromptSubmit": {
      // Copilot drops this event's output, but runs it: the side effects (new
      // node, draft with its header) still happen.
      const parts: string[] = [];
      // Only Claude Code reads this output; Copilot hears of a change on its next tool call.
      if (host === "claude" && session.injected !== modesKey(state)) {
        parts.push(changedNotice(catalog, state));
        session.injected = modesKey(state);
      }
      session.touched = [];
      session.commitNagged = false;
      await writeSession(svc.fs, root, sessionId, session);
      if (reedOn) {
        const r = await reed.onPrompt(svc, root, String(field(input, "prompt") ?? ""));
        if (r.block) return { block: r.block };
        if (r.context) parts.push(r.context);
      }
      return parts.length ? { context: parts.join("\n\n") } : {};
    }

    case "PreToolUse": {
      const tool = String(field(input, "tool_name") ?? "");
      const ti = toolInput(input);
      const draft = reedOn ? await reed.draftPath(svc, root) : undefined;
      if (WRITE_TOOLS.has(tool)) {
        const fp = filePathOf(ti);
        if (fp) {
          const abs = resolve(cwd, String(fp));
          if (abs.split(sep).includes(DIR_NAME) && abs !== draft) {
            return {
              deny: draft
                ? `Reed conversation mode: write your reply only to ${draft}. The rest of ${DIR_NAME}/ is managed by scripts.`
                : `${DIR_NAME}/ holds the user's agent modes and is managed by the \`catwalk\` command. Don't edit it.`,
            };
          }
        }
      }
      if (SHELL_TOOLS.has(tool)) {
        const cmd = String(ti.command ?? "");
        const writes = /(>|\btee\b|\s-i\b|\brm\b|\bmv\b|\bcp\b|\btruncate\b)/.test(cmd);
        const draftOnly = draft && cmd.includes("draft.md") && !/\brm\b/.test(cmd);
        if (cmd.includes(`${DIR_NAME}/`) && writes && !draftOnly) {
          return { deny: `${DIR_NAME}/ is managed by scripts. ${draft ? `Write your reply with your file-writing tool to ${draft}.` : "Use the `catwalk` command."}` };
        }
        if (state.modes.commit === "never") {
          const reason = commitNeverDeny(cmd);
          if (reason) return { deny: reason };
        }
      }
      return {};
    }

    case "PostToolUse": {
      const tool = String(field(input, "tool_name") ?? "");
      const fp = filePathOf(toolInput(input));
      if (WRITE_TOOLS.has(tool) && fp) session.touched.push(resolve(cwd, String(fp)));
      // Mode changes reach Claude Code on the next prompt; Copilot can't take
      // context there, so it hears of them on the next tool call instead.
      let context: string | undefined;
      if (session.injected !== modesKey(state)) {
        context = changedNotice(catalog, state);
        session.injected = modesKey(state);
      }
      await writeSession(svc.fs, root, sessionId, session);
      return context ? { context } : {};
    }

    case "Stop": {
      const active = Boolean(field(input, "stop_hook_active"));
      const reasons: string[] = [];
      if (reedOn) {
        const said = String(field(input, "last_assistant_message") ?? "") || (await lastAssistantText(svc.fs, field(input, "transcript_path")));
        const r = await reed.onStop(svc, root, said, active);
        if (r.block) reasons.push(r.block);
      }
      // Once per turn (stop_hook_active would also be set by a reed block).
      if (state.modes.commit === "always" && !session.commitNagged) {
        const reason = await commitAlwaysBlock(svc.fs, svc.git, session.touched.filter((f) => !f.split(sep).includes(DIR_NAME)));
        if (reason) {
          reasons.push(reason);
          session.commitNagged = true;
          await writeSession(svc.fs, root, sessionId, session);
        }
      }
      return reasons.length ? { block: reasons.join("\n\n") } : {};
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
    // A blocked prompt in Claude Code shows the reason to the user; drop the "Original prompt" echo.
    return host === "claude" && event === "UserPromptSubmit"
      ? { decision: "block", reason: r.block, hookSpecificOutput: { hookEventName: event, suppressOriginalPrompt: true } }
      : { decision: "block", reason: r.block };
  }
  if (r.context) {
    return host === "claude"
      ? { hookSpecificOutput: { hookEventName: event, additionalContext: r.context } }
      : { additionalContext: r.context };
  }
  return undefined;
}

/** If `.agent-modes/debug.jsonl` exists, log every payload and output to it (create it to turn logging on). */
async function debugLog(svc: Services, event: string, host: Host, input: Input, out: Output): Promise<void> {
  const root = await findRoot(svc.fs, startDir(svc, input));
  const log = join(modesDir(root), "debug.jsonl");
  if (await svc.fs.exists(log)) await svc.fs.append(log, JSON.stringify({ at: svc.clock.nowIso(), event, host, input, out }) + "\n");
}

export async function handle(svc: Services, event: string, input: Input, host: Host = detectHost(input)): Promise<Output> {
  const ev = event || String(field(input, "hook_event_name") ?? "");
  const out = format(ev, await decide(svc, ev, input, host), host);
  await debugLog(svc, ev, host, input, out);
  return out;
}
