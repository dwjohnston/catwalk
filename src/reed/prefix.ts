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

// Prompt prefixes for steering a reed conversation. Parsed with plain regexes
// at the start of the prompt; anything else is an ordinary prompt.
//
//   (none) …        new reply under the focus
//   = …             revise the focus in place
//   @n4 …           new reply under n4 (a reply or an option)
//   @B …            new reply under option B of the focus's reply
//   @n4= …          revise n4 in place
//   ^ …   ^^ …      new reply under the parent (grandparent) of the focus
//   @n4 / ^         alone: only move the focus (no model turn)
//   :dead [id]      mark a dead end (default: the focus) and move to its parent
//   :reopen <id>    clear a dead status
//   :delete [id]    delete a reply nothing is built on (default: the newest)
//   :splice <id>    remove a mid-chain reply; its one child moves up to its parent
//   :end            move the focus to the end of the active branch
//   :active [id]    make id (default: the focus) the end of the active branch
//   :stage <id> [id] [id]  put 1-3 nodes on stage, side by side; :stage alone clears it
//   :map            print the focus and the active branch
//   :new <name>     start a new conversation;  :conv <name>  switch to one
//
// Not built yet, with room left for them: open questions (`?? …`, `?= q3 …`,
// `:close`) and decisions (`:decide`).
export type Parsed =
  | { kind: "command"; name: string; args: string[]; rest: string }
  | { kind: "prompt"; op: "new" | "revise"; ref?: string; up: number; text: string };

export const COMMANDS = new Set(["dead", "reopen", "delete", "splice", "end", "active", "stage", "map", "new", "conv", "help"]);

export function parsePrefix(prompt: string): Parsed {
  const p = prompt.trim();

  const cmd = p.match(/^:([a-z]+)\b\s*(.*)$/s);
  if (cmd && COMMANDS.has(cmd[1]!)) {
    const rest = (cmd[2] ?? "").trim();
    return { kind: "command", name: cmd[1]!, args: rest ? rest.split(/\s+/) : [], rest };
  }

  const at = p.match(/^@([nN]\d+[a-zA-Z]?|[a-zA-Z])(=)?(?=\s|$)\s*(.*)$/s);
  if (at) return { kind: "prompt", op: at[2] ? "revise" : "new", ref: at[1], up: 0, text: (at[3] ?? "").trim() };

  const up = p.match(/^(\^+)(?=\s|$)\s*(.*)$/s);
  if (up) return { kind: "prompt", op: "new", up: up[1]!.length, text: (up[2] ?? "").trim() };

  const rev = p.match(/^=(?=\s|$)\s*(.*)$/s);
  if (rev) return { kind: "prompt", op: "revise", up: 0, text: (rev[1] ?? "").trim() };

  return { kind: "prompt", op: "new", up: 0, text: p };
}
