/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLiJUc2spc56txWuXQs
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
//   ^ …        under the focus's parent ^^ …     under its grandparent
//   @n4, ^     alone: only move the focus

export type Parsed =
  | { kind: "command"; name: string; args: string[] }
  | { kind: "prompt"; op: "new" | "revise"; ref?: string; up: number; text: string };

export const COMMANDS = [
  "dead", "alive", "delete", "splice", "squash", "extract", "fold", "unfold",
  "stage", "stay", "unstay", "end", "active", "map", "help", "jobs", "kill", "retry",
] as const;

export function parsePrompt(prompt: string): Parsed {
  const p = prompt.trim();

  const cmd = /^:([a-z]+)(?=\s|$)\s*([\s\S]*)$/.exec(p);
  if (cmd && (COMMANDS as readonly string[]).includes(cmd[1]!)) {
    const rest = (cmd[2] ?? "").trim();
    return { kind: "command", name: cmd[1]!, args: rest ? rest.split(/\s+/) : [] };
  }

  const at = /^@([nN]\d+(?:\.\d+)*)(=)?(?=\s|$)\s*([\s\S]*)$/.exec(p);
  if (at) return { kind: "prompt", op: at[2] ? "revise" : "new", ref: at[1]!.toLowerCase(), up: 0, text: (at[3] ?? "").trim() };

  const up = /^(\^+)(?=\s|$)\s*([\s\S]*)$/.exec(p);
  if (up) return { kind: "prompt", op: "new", up: up[1]!.length, text: (up[2] ?? "").trim() };

  const rev = /^=(?=\s|$)\s*([\s\S]*)$/.exec(p);
  if (rev) return { kind: "prompt", op: "revise", up: 0, text: (rev[1] ?? "").trim() };

  return { kind: "prompt", op: "new", up: 0, text: p };
}
