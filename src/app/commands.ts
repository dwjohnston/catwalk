/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The `/catwalk` command. Typed in Claude Code it runs from the prompt hook with
// no model turn; in a terminal it is `catwalk …`.
import { relative } from "node:path";
import * as conv from "./conversation.ts";
import type { Deps } from "./deps.ts";
import { CATWALK_ON } from "./instructions.ts";
import { type CommitAxis, ensureDir, findRoot, promptPath, readState, writeState } from "./state.ts";

export const USAGE = `/catwalk                         help and info
/catwalk on                      turn catwalk mode on: replies go into a conversation graph
/catwalk off                     turn catwalk mode off
/catwalk set commit never        deny git commit, push, merge, rebase, cherry-pick, revert, am, tag
/catwalk set commit always       don't end a turn while a file edited this turn is uncommitted
/catwalk set commit off          neither
/catwalk new <conversation>      start a new conversation
/catwalk switch <conversation>   switch to another conversation
/catwalk prompt                  edit catwalk mode's instructions to the agent: .catwalk/prompt.md
/catwalk prompt reset            go back to the built-in instructions`;

const NAME = /^[\w.-]{1,64}$/;

async function info(d: Deps, root: string): Promise<string> {
  const s = await readState(d, root);
  const lines = [`catwalk · ${root}`, `  catwalk mode  ${s.on ? "on" : "off"}`, `  commit        ${s.commit ?? "off"}`, `  prompt        ${s.prompt ? relative(root, promptPath(root)) : "built-in"}`];
  if (s.on) lines.push(...(await conv.status(d, root)));
  return [...lines, "", USAGE, "", conv.HELP].join("\n");
}

/** Run the command. Returns what to print; `ok` is false for a usage error. */
export async function runCatwalk(d: Deps, argv: string[], start: string): Promise<{ ok: boolean; out: string }> {
  const root = await findRoot(d, start);
  const [cmd, a, b, ...more] = argv;
  const done = (out: string) => ({ ok: true, out });
  const fail = (out: string) => ({ ok: false, out: `catwalk: ${out}` });

  if (!cmd || cmd === "help" || cmd === "-h" || cmd === "--help") return done(await info(d, root));

  // Navigation commands also work from a terminal, e.g. `catwalk :dead n4`.
  if (cmd.startsWith(":") || cmd.startsWith("@") || cmd.startsWith("^")) {
    if (!(await readState(d, root)).on) return fail("catwalk mode is off. Turn it on with /catwalk on.");
    return done(await conv.runNavigation(d, root, argv.join(" ")));
  }

  const s = await readState(d, root);
  const view = async () => {
    const c = await conv.openConv(d, root);
    await conv.saveConv(d, root, c);
    return `conversation "${c.g.name}": ${relative(root, c.p.view)} (open it in the markdown preview)`;
  };

  switch (cmd) {
    case "on":
      if (a) break;
      await writeState(d, root, { ...s, on: true });
      return done(`catwalk mode on.\n${await view()}`);
    case "off":
      if (a) break;
      await writeState(d, root, { ...s, on: false });
      return done("catwalk mode off.");
    case "set": {
      if (a !== "commit" || !b || more.length) return fail(`usage: /catwalk set commit never|always|off`);
      if (b !== "never" && b !== "always" && b !== "off") return fail(`commit has no value "${b}": use never, always or off`);
      const next = { ...s };
      if (b === "off") delete next.commit;
      else next.commit = b as CommitAxis;
      await writeState(d, root, next);
      return done(`commit → ${b}`);
    }
    case "prompt": {
      const file = promptPath(root);
      const shown = relative(root, file);
      if (a === "reset" && !b) {
        await d.fs.remove(file);
        return done(`catwalk mode's instructions are the built-in ones again (${shown} removed).`);
      }
      if (a) return fail("usage: /catwalk prompt [reset]");
      if (!(await d.fs.exists(file))) {
        await ensureDir(d, root);
        await d.fs.write(file, `${CATWALK_ON}\n`);
      }
      return done(`Edit ${shown}: it replaces catwalk mode's built-in instructions to the agent, from the next prompt. It started as a copy of them. /catwalk prompt reset goes back to the built-in ones.`);
    }
    case "new":
    case "switch": {
      if (!a || b) return fail(`usage: /catwalk ${cmd} <conversation-name>`);
      if (!NAME.test(a)) return fail(`"${a}" can't be a conversation name: use letters, digits, ".", "-" and "_"`);
      const exists = await d.fs.exists(conv.paths(root, a).graph);
      if (cmd === "new" && exists) return fail(`there's already a conversation "${a}". Use /catwalk switch ${a}.`);
      if (cmd === "switch" && !exists) return fail(`there's no conversation "${a}". Start one with /catwalk new ${a}.`);
      await writeState(d, root, { ...s, conversation: a });
      return done(`${cmd === "new" ? "started" : "switched to"} ${await view()}${s.on ? "" : "\ncatwalk mode is off: turn it on with /catwalk on."}`);
    }
  }
  return fail(`unknown command "${argv.join(" ")}"\n\n${USAGE}`);
}
