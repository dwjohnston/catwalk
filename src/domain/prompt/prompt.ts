/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// A prompt in catwalk mode: either a navigation command (`:dead n4`) or a prompt
// with an optional prefix that says where the reply goes.
//
//   (none) …   under the focus          = …      revise the focus
//   @n4 …      under n4                 @n4= …   revise n4 (@n4.2= … revises a section)
//   @n4        alone: only move the focus
//
// `:stay` and `:instruct` (and their undos) take the same targets as a prompt:
// bare means the next new reply, `=:stay` / `=:instruct …` means the focus.

export type Parsed =
  | { kind: "command"; name: string; args: string[]; focus?: boolean }
  | { kind: "prompt"; op: "new" | "revise"; ref?: string; text: string };

export const COMMANDS = [
  "dead", "alive", "delete", "splice", "squash", "extract", "fold", "unfold",
  "stage", "stay", "unstay", "instruct", "uninstruct", "end", "active", "map", "snapshot", "preserve", "help",
] as const;

/** The commands that set up the next turn, so they read like prompts: `=` aims them at the focus. */
export const NEXT_TURN_COMMANDS = ["stay", "unstay", "instruct", "uninstruct"] as const;

export function parsePrompt(prompt: string): Parsed {
  const p = prompt.trim();

  const cmd = /^(=)?:([a-z]+)(?=\s|$)\s*([\s\S]*)$/.exec(p);
  const name = cmd?.[2] ?? "";
  if (cmd && ((cmd[1] ? NEXT_TURN_COMMANDS : COMMANDS) as readonly string[]).includes(name)) {
    const rest = (cmd[3] ?? "").trim();
    return { kind: "command", name, args: rest ? rest.split(/\s+/) : [], ...(cmd[1] ? { focus: true } : {}) };
  }

  const at = /^@([nN]\d+(?:\.\d+)*)(=)?(?=\s|$)\s*([\s\S]*)$/.exec(p);
  if (at) return { kind: "prompt", op: at[2] ? "revise" : "new", ref: at[1]!.toLowerCase(), text: (at[3] ?? "").trim() };

  const rev = /^=(?=\s|$)\s*([\s\S]*)$/.exec(p);
  if (rev) return { kind: "prompt", op: "revise", text: (rev[1] ?? "").trim() };

  return { kind: "prompt", op: "new", text: p };
}
